import { db, queryAll, queryOne } from '../../db/database.js';
import { ApiError } from '../../app.js';
import { generateLoanSchedule } from '../../services/loan-schedule.service.js';

interface LoanData {
  client_id: number;
  principal_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
}

interface ListOptions {
  clientId?: number;
  role?: string;
}

export async function listLoans(options: ListOptions = {}) {
  // Se é client sem clientId vinculado, não retorna nada
  if (options.role === 'client' && !options.clientId) {
    return [];
  }

  let query = `
    SELECT l.*, c.name as client_name
    FROM loans l
    INNER JOIN clients c ON l.client_id = c.id
  `;
  const params: any[] = [];

  if (options.role === 'client' && options.clientId) {
    query += ' WHERE l.client_id = ?';
    params.push(options.clientId);
  } else if (options.clientId) {
    query += ' WHERE l.client_id = ?';
    params.push(options.clientId);
  }

  query += ' ORDER BY l.created_at DESC';

  return queryAll(query, params);
}

export async function getLoan(id: number) {
  const loan = queryOne(`
    SELECT l.*, c.name as client_name
    FROM loans l
    INNER JOIN clients c ON l.client_id = c.id
    WHERE l.id = ?
  `, [id]);
  
  if (!loan) {
    const error = new Error('Empréstimo não encontrado') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  return loan;
}

export async function getLoanDetails(id: number, options: { role?: string; clientId?: number } = {}) {
  const loan = await getLoan(id) as any;

  // Controle de acesso por role
  if (options.role === 'client' && options.clientId && loan.client_id !== options.clientId) {
    const error = new Error('Acesso negado') as ApiError;
    error.statusCode = 403;
    throw error;
  }

  const installments = queryAll(`
    SELECT * FROM installments WHERE loan_id = ? ORDER BY sequence ASC
  `, [id]) as any[];

  const paidInstallments = installments.filter((i: any) => i.status === 'paid');
  const totalInterest = installments.reduce((sum: number, i: any) => sum + (Number(i.interest_amount) || 0), 0);
  const totalPaid = paidInstallments.reduce((sum: number, i: any) => sum + (Number(i.paid_amount) || 0), 0);
  const amortizedAmount = Number(loan.principal_amount) - Number(loan.current_balance ?? loan.principal_amount);
  const endDate = installments.length > 0 ? installments[installments.length - 1].due_date : null;

  return {
    ...loan,
    total_interest: parseFloat(totalInterest.toFixed(2)),
    total_paid: parseFloat(totalPaid.toFixed(2)),
    amortized_amount: parseFloat(amortizedAmount.toFixed(2)),
    current_balance: parseFloat(Number(loan.current_balance ?? loan.principal_amount).toFixed(2)),
    end_date: endDate,
    installments,
  };
}

export async function createLoan(data: LoanData) {
  const client = queryOne<{ id: number }>('SELECT id FROM clients WHERE id = ?', [data.client_id]);
  
  if (!client) {
    const error = new Error('Cliente não encontrado') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  const schedule = generateLoanSchedule(data);
  let loanId = 0;

  db.exec('BEGIN TRANSACTION');

  try {
    const result = db.run(`
      INSERT INTO loans (
        client_id, principal_amount, monthly_interest_rate, 
        installments_count, start_date, total_expected_amount, status, current_balance
      )
      VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
    `, [
      data.client_id,
      data.principal_amount,
      data.monthly_interest_rate,
      data.installments_count,
      data.start_date,
      schedule.total_expected_amount,
      data.principal_amount,
    ], false);

    loanId = result.lastInsertRowid as number;

    for (const installment of schedule.installments) {
      db.run(`
        INSERT INTO installments (
          loan_id, sequence, due_date, principal_amount, 
          interest_amount, expected_amount, status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
      `, [
        loanId,
        installment.sequence,
        installment.due_date,
        installment.principal_amount,
        installment.interest_amount,
        installment.expected_amount,
      ], false);
    }

    db.exec('COMMIT', true);
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return getLoan(loanId);
}

export async function getLoanInstallments(loanId: number) {
  await getLoan(loanId);

  return queryAll(`
    SELECT * FROM installments
    WHERE loan_id = ?
    ORDER BY sequence ASC
  `, [loanId]);
}

export async function updateLoan(id: number, data: {
  principal_amount?: number;
  monthly_interest_rate?: number;
  installments_count?: number;
  start_date?: string;
  status?: string;
  total_expected_amount?: number;
  current_balance?: number;
}) {
  await getLoan(id);

  const fields: string[] = [];
  const params: any[] = [];

  if (data.principal_amount !== undefined) { fields.push('principal_amount = ?'); params.push(data.principal_amount); }
  if (data.monthly_interest_rate !== undefined) { fields.push('monthly_interest_rate = ?'); params.push(data.monthly_interest_rate); }
  if (data.installments_count !== undefined) { fields.push('installments_count = ?'); params.push(data.installments_count); }
  if (data.start_date !== undefined) { fields.push('start_date = ?'); params.push(data.start_date); }
  if (data.status !== undefined) { fields.push('status = ?'); params.push(data.status); }
  if (data.total_expected_amount !== undefined) { fields.push('total_expected_amount = ?'); params.push(data.total_expected_amount); }
  if (data.current_balance !== undefined) { fields.push('current_balance = ?'); params.push(data.current_balance); }

  if (fields.length === 0) return getLoan(id);

  fields.push('updated_at = CURRENT_TIMESTAMP');
  params.push(id);

  db.run(`UPDATE loans SET ${fields.join(', ')} WHERE id = ?`, params);
  return getLoan(id);
}

export async function deleteLoan(id: number) {
  await getLoan(id);
  db.run('DELETE FROM loans WHERE id = ?', [id]);
  return { success: true };
}

export async function addInstallmentToLoan(loanId: number, data: {
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  expected_amount: number;
  sequence?: number;
}) {
  await getLoan(loanId);

  const maxSeq = queryOne<{ max_seq: number }>(
    'SELECT MAX(sequence) as max_seq FROM installments WHERE loan_id = ?',
    [loanId]
  );
  const sequence = data.sequence ?? ((maxSeq?.max_seq ?? 0) + 1);

  const result = db.run(`
    INSERT INTO installments (loan_id, sequence, due_date, principal_amount, interest_amount, expected_amount, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `, [loanId, sequence, data.due_date, data.principal_amount, data.interest_amount, data.expected_amount]);

  return queryOne('SELECT * FROM installments WHERE id = ?', [result.lastInsertRowid]);
}

export async function updateLoanStatus(loanId: number) {
  const installments = await getLoanInstallments(loanId);
  
  const allPaid = installments.every((inst: any) => inst.status === 'paid');
  const hasOverdue = installments.some((inst: any) => inst.status === 'overdue');
  
  let status = 'active';
  if (allPaid) {
    status = 'paid';
  } else if (hasOverdue) {
    status = 'overdue';
  }

  db.run(
    'UPDATE loans SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [status, loanId]
  );
}
