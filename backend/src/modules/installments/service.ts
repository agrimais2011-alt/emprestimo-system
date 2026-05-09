import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';
import { calculatePenalty } from '../../services/installment-penalty.service.js';
import { processPayment } from '../../services/amortization.service.js';
import { updateLoanStatus } from '../loans/service.js';

interface ListFilters {
  status?: string;
  clientId?: number;
}

export async function listInstallments(filters: ListFilters = {}) {
  let query = `
    SELECT i.*, l.client_id, c.name as client_name
    FROM installments i
    INNER JOIN loans l ON i.loan_id = l.id
    INNER JOIN clients c ON l.client_id = c.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (filters.status) {
    query += ' AND i.status = ?';
    params.push(filters.status);
  }

  if (filters.clientId) {
    query += ' AND l.client_id = ?';
    params.push(filters.clientId);
  }

  query += ' ORDER BY i.due_date ASC';

  return queryAll(query, params);
}

export async function getInstallment(id: number) {
  const installment = queryOne(`
    SELECT i.*, l.client_id, c.name as client_name
    FROM installments i
    INNER JOIN loans l ON i.loan_id = l.id
    INNER JOIN clients c ON l.client_id = c.id
    WHERE i.id = ?
  `, [id]);
  
  if (!installment) {
    const error = new Error('Parcela não encontrada') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  return installment;
}

export async function payInstallment(id: number, paymentDate: string, paidAmount?: number) {
  const installment = await getInstallment(id) as any;
  
  if (installment.status === 'paid') {
    const error = new Error('Parcela já foi paga') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  // Se paidAmount foi informado, usa o serviço de amortização (que inclui penalidades)
  if (paidAmount !== undefined) {
    return processPayment(id, paidAmount, paymentDate);
  }

  // Comportamento original: paga o valor esperado + penalidades
  const penalty = calculatePenalty(
    installment.expected_amount,
    installment.due_date,
    paymentDate
  );

  db.run(`
    UPDATE installments
    SET 
      status = 'paid',
      payment_date = ?,
      paid_amount = ?,
      late_fee_amount = ?,
      late_interest_amount = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [
    paymentDate,
    penalty.total_amount,
    penalty.late_fee_amount,
    penalty.late_interest_amount,
    id,
  ]);

  await updateLoanStatus(installment.loan_id);

  return getInstallment(id);
}

export async function updateInstallment(id: number, data: {
  due_date?: string;
  principal_amount?: number;
  interest_amount?: number;
  expected_amount?: number;
  paid_amount?: number;
  payment_date?: string | null;
  status?: string;
  late_fee_amount?: number;
  late_interest_amount?: number;
}) {
  const installment = await getInstallment(id) as any;

  const fields: string[] = [];
  const params: any[] = [];

  if (data.due_date !== undefined) { fields.push('due_date = ?'); params.push(data.due_date); }
  if (data.principal_amount !== undefined) { fields.push('principal_amount = ?'); params.push(data.principal_amount); }
  if (data.interest_amount !== undefined) { fields.push('interest_amount = ?'); params.push(data.interest_amount); }
  if (data.expected_amount !== undefined) { fields.push('expected_amount = ?'); params.push(data.expected_amount); }
  if (data.paid_amount !== undefined) { fields.push('paid_amount = ?'); params.push(data.paid_amount); }
  if (data.payment_date !== undefined) { fields.push('payment_date = ?'); params.push(data.payment_date); }
  if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }
  if (data.late_fee_amount !== undefined) { fields.push('late_fee_amount = ?'); params.push(data.late_fee_amount); }
  if (data.late_interest_amount !== undefined) { fields.push('late_interest_amount = ?'); params.push(data.late_interest_amount); }

  if (fields.length === 0) return getInstallment(id);

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  db.run(`UPDATE installments SET ${fields.join(', ')} WHERE id = ?`, params);
  await updateLoanStatus(installment.loan_id);
  return getInstallment(id);
}

export async function deleteInstallment(id: number) {
  const installment = await getInstallment(id) as any;
  db.run('DELETE FROM installments WHERE id = ?', [id]);
  await updateLoanStatus(installment.loan_id);
  return { success: true };
}

export async function updateInstallmentStatuses() {
  const today = new Date().toISOString().split('T')[0];
  
  const result = db.run(`
    UPDATE installments
    SET status = 'overdue', updated_at = CURRENT_TIMESTAMP
    WHERE status = 'pending' AND due_date < ?
  `, [today]);

  const overdueInstallments = queryAll<{ loan_id: number }>(`
    SELECT DISTINCT loan_id FROM installments WHERE status = 'overdue'
  `);

  for (const { loan_id } of overdueInstallments) {
    await updateLoanStatus(loan_id);
  }

  return {
    updated: result.changes,
    message: `${result.changes} parcela(s) marcada(s) como vencida(s)`,
  };
}
