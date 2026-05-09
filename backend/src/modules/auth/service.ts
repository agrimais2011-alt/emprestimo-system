import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, queryOne } from '../../db/database.js';
import { config } from '../../lib/config.js';
import { ApiError } from '../../app.js';

interface RegisterData {
  name: string;
  email: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface RegisterViaInviteData {
  token: string;
  name: string;
  cpf: string;
  phone: string;
  email: string;
  password: string;
}

function makeToken(userId: number) {
  return jwt.sign({ userId }, config.jwt.secret, { expiresIn: config.jwt.expiresIn } as jwt.SignOptions);
}

export async function register(data: RegisterData) {
  const existingUser = queryOne<{ id: number }>(
    'SELECT id FROM users WHERE email = ?',
    [data.email]
  );
  
  if (existingUser) {
    const error = new Error('Email já cadastrado') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  
  const result = db.run(
    `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`,
    [data.name, data.email, passwordHash]
  );

  const userId = result.lastInsertRowid as number;

  return {
    user: {
      id: userId,
      name: data.name,
      email: data.email,
      role: 'admin',
    },
    token: makeToken(userId),
  };
}

export async function login(data: LoginData) {
  const user = queryOne<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
    role: string;
  }>('SELECT * FROM users WHERE email = ?', [data.email]);
  
  if (!user) {
    const error = new Error('Credenciais inválidas') as ApiError;
    error.statusCode = 401;
    throw error;
  }

  const isValidPassword = await bcrypt.compare(data.password, user.password_hash);
  
  if (!isValidPassword) {
    const error = new Error('Credenciais inválidas') as ApiError;
    error.statusCode = 401;
    throw error;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token: makeToken(user.id),
  };
}

export async function registerViaInvite(data: RegisterViaInviteData) {
  // Valida token
  const now = new Date().toISOString();
  const invite = queryOne<{
    id: number;
    token: string;
    used_by: number | null;
    expires_at: string | null;
  }>('SELECT * FROM invite_links WHERE token = ?', [data.token]);

  if (!invite) {
    const error = new Error('Link de convite inválido') as ApiError;
    error.statusCode = 400;
    throw error;
  }
  if (invite.used_by) {
    const error = new Error('Link de convite já utilizado') as ApiError;
    error.statusCode = 400;
    throw error;
  }
  if (invite.expires_at && invite.expires_at < now) {
    const error = new Error('Link de convite expirado') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  // Verifica duplicados
  const existingUser = queryOne<{ id: number }>('SELECT id FROM users WHERE email = ?', [data.email]);
  if (existingUser) {
    const error = new Error('Email já cadastrado') as ApiError;
    error.statusCode = 400;
    throw error;
  }
  const existingClient = queryOne<{ id: number }>('SELECT id FROM clients WHERE cpf = ?', [data.cpf]);
  if (existingClient) {
    const error = new Error('CPF já cadastrado') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  db.exec('BEGIN TRANSACTION');
  let userId = 0;
  try {
    const userResult = db.run(
      `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'client')`,
      [data.name, data.email, passwordHash],
      false
    );
    userId = userResult.lastInsertRowid as number;

    db.run(
      `INSERT INTO clients (name, phone, cpf, user_id) VALUES (?, ?, ?, ?)`,
      [data.name, data.phone, data.cpf, userId],
      false
    );

    db.run(
      `UPDATE invite_links SET used_by = ?, used_at = CURRENT_TIMESTAMP WHERE token = ?`,
      [userId, data.token],
      false
    );

    db.exec('COMMIT', true);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    user: {
      id: userId,
      name: data.name,
      email: data.email,
      role: 'client',
    },
    token: makeToken(userId),
  };
}
