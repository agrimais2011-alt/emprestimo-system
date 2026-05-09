import initSqlJs, { type Database, type SqlJsStatic, type Statement } from 'sql.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { config } from '../lib/config.js';

type SqlParam = string | number | Uint8Array | null | undefined;
type SqlParams = SqlParam[];
type SqlRow = Record<string, unknown>;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const databasePath = resolve(config.databasePath);
const dbDir = dirname(databasePath);

if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

let SQL: SqlJsStatic | null = null;
let database: Database | null = null;

function getDatabase() {
  if (!database) {
    throw new Error('Database not initialized');
  }

  return database;
}

function normalizeParams(params: SqlParams = []) {
  return params.map((param) => (param === undefined ? null : param));
}

function finalize(statement: Statement) {
  statement.free();
}

function persistDatabase() {
  const data = getDatabase().export();
  writeFileSync(databasePath, Buffer.from(data));
}

function getLastInsertRowId() {
  const statement = getDatabase().prepare('SELECT last_insert_rowid() AS id');

  try {
    if (!statement.step()) {
      return 0;
    }

    const row = statement.getAsObject() as { id?: number };
    return Number(row.id ?? 0);
  } finally {
    finalize(statement);
  }
}

export const db = {
  exec(sql: string, persist = false) {
    getDatabase().exec(sql);

    if (persist) {
      persistDatabase();
    }
  },
  run(sql: string, params: SqlParams = [], persist = true) {
    const instance = getDatabase();
    instance.run(sql, normalizeParams(params));

    const changes = instance.getRowsModified();
    const lastInsertRowid = changes > 0 ? getLastInsertRowId() : 0;

    if (persist) {
      persistDatabase();
    }

    return {
      changes,
      lastInsertRowid,
    };
  },
  prepare(sql: string) {
    return getDatabase().prepare(sql);
  },
  persist() {
    persistDatabase();
  },
  getRowsModified() {
    return getDatabase().getRowsModified();
  },
};

export function queryOne<T extends SqlRow = SqlRow>(sql: string, params: SqlParams = []) {
  const statement = db.prepare(sql);

  try {
    statement.bind(normalizeParams(params));

    if (!statement.step()) {
      return null;
    }

    return statement.getAsObject() as T;
  } finally {
    finalize(statement);
  }
}

export function queryAll<T extends SqlRow = SqlRow>(sql: string, params: SqlParams = []) {
  const statement = db.prepare(sql);
  const rows: T[] = [];

  try {
    statement.bind(normalizeParams(params));

    while (statement.step()) {
      rows.push(statement.getAsObject() as T);
    }

    return rows;
  } finally {
    finalize(statement);
  }
}

export async function initDatabase() {
  if (!SQL) {
    const wasmPath = resolve(__dirname, '../../node_modules/sql.js/dist');
    SQL = await initSqlJs({
      locateFile: (file: string) => join(wasmPath, file),
    });
  }

  const existingDatabase = existsSync(databasePath) ? readFileSync(databasePath) : undefined;
  database = existingDatabase ? new SQL.Database(existingDatabase) : new SQL.Database();

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      cpf TEXT NOT NULL UNIQUE,
      address TEXT,
      notes TEXT,
      user_id INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      principal_amount REAL NOT NULL,
      monthly_interest_rate REAL NOT NULL,
      installments_count INTEGER NOT NULL,
      start_date DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      total_expected_amount REAL NOT NULL,
      current_balance REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS installments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id INTEGER NOT NULL,
      sequence INTEGER NOT NULL,
      due_date DATE NOT NULL,
      principal_amount REAL NOT NULL,
      interest_amount REAL NOT NULL,
      expected_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      payment_date DATE,
      late_fee_amount REAL DEFAULT 0,
      late_interest_amount REAL DEFAULT 0,
      interest_paid_amount REAL DEFAULT 0,
      amortization_amount REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS invite_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token TEXT NOT NULL UNIQUE,
      created_by INTEGER NOT NULL REFERENCES users(id),
      used_by INTEGER REFERENCES users(id),
      used_at DATETIME,
      expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS loan_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_user_id INTEGER NOT NULL REFERENCES users(id),
      amount_requested REAL NOT NULL,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_clients_cpf ON clients(cpf);
    CREATE INDEX IF NOT EXISTS idx_loans_client_id ON loans(client_id);
    CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
    CREATE INDEX IF NOT EXISTS idx_installments_loan_id ON installments(loan_id);
    CREATE INDEX IF NOT EXISTS idx_installments_due_date ON installments(due_date);
    CREATE INDEX IF NOT EXISTS idx_installments_status ON installments(status);
    CREATE TABLE IF NOT EXISTS promissory_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loan_id INTEGER NOT NULL REFERENCES loans(id),
      client_user_id INTEGER NOT NULL REFERENCES users(id),
      client_name TEXT NOT NULL,
      client_cpf TEXT NOT NULL,
      principal_amount REAL NOT NULL,
      total_amount REAL NOT NULL,
      monthly_interest_rate REAL NOT NULL,
      installments_count INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      client_signature TEXT,
      admin_signature TEXT,
      status TEXT NOT NULL DEFAULT 'pending_client_signature',
      signed_by_client_at DATETIME,
      signed_by_admin_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_invite_links_token ON invite_links(token);
    CREATE INDEX IF NOT EXISTS idx_loan_requests_status ON loan_requests(status);
    CREATE INDEX IF NOT EXISTS idx_promissory_notes_loan_id ON promissory_notes(loan_id);
  `, true);

  // Migrations para banco existente (ALTER TABLE seguro com try/catch)
  const migrations = [
    "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'",
    "ALTER TABLE clients ADD COLUMN user_id INTEGER REFERENCES users(id)",
    "ALTER TABLE loans ADD COLUMN current_balance REAL",
    "ALTER TABLE installments ADD COLUMN interest_paid_amount REAL DEFAULT 0",
    "ALTER TABLE installments ADD COLUMN amortization_amount REAL DEFAULT 0",
  ];

  for (const migration of migrations) {
    try {
      db.exec(migration);
    } catch {
      // Coluna já existe — ignorar
    }
  }

  // Inicializa current_balance para empréstimos existentes
  db.exec(`
    UPDATE loans SET current_balance = principal_amount WHERE current_balance IS NULL;
  `, true);

  console.log('✓ Database initialized');
}