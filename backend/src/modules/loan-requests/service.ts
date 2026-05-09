import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';
import { createLoan } from '../loans/service.js';
import { createPromissoryNote } from '../promissory-notes/service.js';

export async function createLoanRequest(clientUserId: number, amount: number, reason: string) {
  const result = db.run(
    `INSERT INTO loan_requests (client_user_id, amount_requested, reason) VALUES (?, ?, ?)`,
    [clientUserId, amount, reason || null]
  );
  return queryOne('SELECT * FROM loan_requests WHERE id = ?', [result.lastInsertRowid]);
}

export async function listLoanRequests() {
  return queryAll(`
    SELECT lr.*, u.name as client_name, u.email as client_email
    FROM loan_requests lr
    INNER JOIN users u ON lr.client_user_id = u.id
    ORDER BY lr.created_at DESC
  `);
}

export async function getMyLoanRequests(clientUserId: number) {
  return queryAll(
    `SELECT * FROM loan_requests WHERE client_user_id = ? ORDER BY created_at DESC`,
    [clientUserId]
  );
}

export async function approveLoanRequest(
  id: number,
  params: {
    monthly_interest_rate: number;
    installments_count: number;
    start_date: string;
    admin_notes?: string;
  }
) {
  const req = queryOne<{ id: number; client_user_id: number; status: string; amount_requested: number }>(
    'SELECT * FROM loan_requests WHERE id = ?',
    [id]
  );

  if (!req) {
    const error = new Error('Solicitação não encontrada') as ApiError;
    error.statusCode = 404;
    throw error;
  }
  if (req.status !== 'pending') {
    const error = new Error('Solicitação já foi processada') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  // Busca o client_id na tabela clients
  const client = queryOne<{ id: number }>('SELECT id FROM clients WHERE user_id = ?', [req.client_user_id]);
  if (!client) {
    const error = new Error('Cliente não encontrado para este usuário') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  // Cria o empréstimo
  const loan = await createLoan({
    client_id: client.id,
    principal_amount: req.amount_requested,
    monthly_interest_rate: params.monthly_interest_rate,
    installments_count: params.installments_count,
    start_date: params.start_date,
  });

  db.run(
    `UPDATE loan_requests SET status = 'approved', admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [params.admin_notes || null, id]
  );

  // Cria nota promissória automaticamente
  const clientData = queryOne<{ name: string; cpf: string }>('SELECT name, cpf FROM clients WHERE id = ?', [client.id]) as any;
  const loanData = loan as any;
  createPromissoryNote({
    loan_id: loanData.id,
    client_user_id: req.client_user_id,
    client_name: clientData.name,
    client_cpf: clientData.cpf,
    principal_amount: loanData.principal_amount,
    total_amount: loanData.total_expected_amount,
    monthly_interest_rate: params.monthly_interest_rate,
    installments_count: params.installments_count,
    start_date: params.start_date,
  });

  return { loan_request: queryOne('SELECT * FROM loan_requests WHERE id = ?', [id]), loan };
}

export async function rejectLoanRequest(id: number, admin_notes?: string) {
  const req = queryOne<{ id: number; status: string }>('SELECT * FROM loan_requests WHERE id = ?', [id]);

  if (!req) {
    const error = new Error('Solicitação não encontrada') as ApiError;
    error.statusCode = 404;
    throw error;
  }
  if (req.status !== 'pending') {
    const error = new Error('Solicitação já foi processada') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  db.run(
    `UPDATE loan_requests SET status = 'rejected', admin_notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [admin_notes || null, id]
  );

  return queryOne('SELECT * FROM loan_requests WHERE id = ?', [id]);
}
