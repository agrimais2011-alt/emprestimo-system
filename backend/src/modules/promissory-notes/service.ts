import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';

interface CreatePromissoryData {
  loan_id: number;
  client_user_id: number;
  client_name: string;
  client_cpf: string;
  principal_amount: number;
  total_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
}

export function createPromissoryNote(data: CreatePromissoryData) {
  const existing = queryOne('SELECT id FROM promissory_notes WHERE loan_id = ?', [data.loan_id]);
  if (existing) {
    return existing;
  }

  const result = db.run(
    `INSERT INTO promissory_notes (
      loan_id, client_user_id, client_name, client_cpf,
      principal_amount, total_amount, monthly_interest_rate,
      installments_count, start_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.loan_id, data.client_user_id, data.client_name, data.client_cpf,
      data.principal_amount, data.total_amount, data.monthly_interest_rate,
      data.installments_count, data.start_date,
    ]
  );

  return queryOne('SELECT * FROM promissory_notes WHERE id = ?', [result.lastInsertRowid]);
}

export function getPromissoryByLoan(loanId: number) {
  return queryOne('SELECT * FROM promissory_notes WHERE loan_id = ?', [loanId]);
}

export function getPromissoryById(id: number) {
  const note = queryOne('SELECT * FROM promissory_notes WHERE id = ?', [id]);
  if (!note) {
    const error = new Error('Nota promissória não encontrada') as ApiError;
    error.statusCode = 404;
    throw error;
  }
  return note;
}

export function listPromissoryNotes(clientUserId?: number) {
  if (clientUserId) {
    return queryAll(
      'SELECT * FROM promissory_notes WHERE client_user_id = ? ORDER BY created_at DESC',
      [clientUserId]
    );
  }
  return queryAll('SELECT * FROM promissory_notes ORDER BY created_at DESC');
}

export function signByClient(id: number, signature: string, userId: number) {
  const note = getPromissoryById(id) as any;

  if (note.client_user_id !== userId) {
    const error = new Error('Acesso negado') as ApiError;
    error.statusCode = 403;
    throw error;
  }

  if (note.client_signature) {
    const error = new Error('Nota já assinada pelo cliente') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  const newStatus = note.admin_signature ? 'fully_signed' : 'pending_admin_signature';

  db.run(
    `UPDATE promissory_notes 
     SET client_signature = ?, signed_by_client_at = CURRENT_TIMESTAMP, status = ?
     WHERE id = ?`,
    [signature, newStatus, id]
  );

  return queryOne('SELECT * FROM promissory_notes WHERE id = ?', [id]);
}

export function signByAdmin(id: number, signature: string) {
  const note = getPromissoryById(id) as any;

  if (note.admin_signature) {
    const error = new Error('Nota já assinada pelo admin') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  const newStatus = note.client_signature ? 'fully_signed' : 'pending_client_signature';

  db.run(
    `UPDATE promissory_notes 
     SET admin_signature = ?, signed_by_admin_at = CURRENT_TIMESTAMP, status = ?
     WHERE id = ?`,
    [signature, newStatus, id]
  );

  return queryOne('SELECT * FROM promissory_notes WHERE id = ?', [id]);
}
