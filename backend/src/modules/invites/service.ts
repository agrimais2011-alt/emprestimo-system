import { randomUUID } from 'crypto';
import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';

export function generateInvite(createdBy: number, expiresInHours = 72) {
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();

  db.run(
    `INSERT INTO invite_links (token, created_by, expires_at) VALUES (?, ?, ?)`,
    [token, createdBy, expiresAt]
  );

  return { token, expires_at: expiresAt };
}

export function validateInvite(token: string) {
  const now = new Date().toISOString();
  const invite = queryOne<{
    id: number;
    token: string;
    used_by: number | null;
    expires_at: string | null;
    created_at: string;
  }>('SELECT * FROM invite_links WHERE token = ?', [token]);

  if (!invite) {
    const error = new Error('Link de convite inválido') as ApiError;
    error.statusCode = 404;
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

  return invite;
}

export function listInvites(createdBy: number) {
  return queryAll(
    'SELECT * FROM invite_links WHERE created_by = ? ORDER BY created_at DESC',
    [createdBy]
  );
}
