import { queryAll, queryOne } from '../../db/database.js';
import { startOfMonth, subMonths, format } from 'date-fns';

export async function getDashboard(role?: string, clientId?: number) {
  // Client vê apenas seus dados
  const clientFilter = (role === 'client' && clientId) ? true : false;

  const totalLent = queryOne<{ total: number }>(
    clientFilter
      ? `SELECT COALESCE(SUM(principal_amount), 0) as total FROM loans WHERE client_id = ?`
      : `SELECT COALESCE(SUM(principal_amount), 0) as total FROM loans`,
    clientFilter ? [clientId] : []
  );

  const totalToReceive = queryOne<{ total: number }>(
    clientFilter
      ? `SELECT COALESCE(SUM(i.expected_amount), 0) as total FROM installments i INNER JOIN loans l ON i.loan_id = l.id WHERE i.status = 'pending' AND l.client_id = ?`
      : `SELECT COALESCE(SUM(expected_amount), 0) as total FROM installments WHERE status = 'pending'`,
    clientFilter ? [clientId] : []
  );

  const totalOverdue = queryOne<{ total: number }>(
    clientFilter
      ? `SELECT COALESCE(SUM(i.expected_amount), 0) as total FROM installments i INNER JOIN loans l ON i.loan_id = l.id WHERE i.status = 'overdue' AND l.client_id = ?`
      : `SELECT COALESCE(SUM(expected_amount), 0) as total FROM installments WHERE status = 'overdue'`,
    clientFilter ? [clientId] : []
  );

  const upcomingInstallments = queryAll(
    clientFilter
      ? `SELECT i.*, c.name as client_name FROM installments i INNER JOIN loans l ON i.loan_id = l.id INNER JOIN clients c ON l.client_id = c.id WHERE i.status = 'pending' AND l.client_id = ? ORDER BY i.due_date ASC LIMIT 10`
      : `SELECT i.*, c.name as client_name FROM installments i INNER JOIN loans l ON i.loan_id = l.id INNER JOIN clients c ON l.client_id = c.id WHERE i.status = 'pending' ORDER BY i.due_date ASC LIMIT 10`,
    clientFilter ? [clientId] : []
  );

  const activeLoansCount = queryOne<{ count: number }>(
    clientFilter
      ? `SELECT COUNT(*) as count FROM loans WHERE status = 'active' AND client_id = ?`
      : `SELECT COUNT(*) as count FROM loans WHERE status = 'active'`,
    clientFilter ? [clientId] : []
  );

  const activeClientsCount = queryOne<{ count: number }>(
    `SELECT COUNT(DISTINCT client_id) as count FROM loans WHERE status IN ('active', 'overdue')`
  );

  return {
    total_lent: totalLent?.total ?? 0,
    total_to_receive: totalToReceive?.total ?? 0,
    total_overdue: totalOverdue?.total ?? 0,
    active_loans: activeLoansCount?.count ?? 0,
    active_clients: activeClientsCount?.count ?? 0,
    upcoming_installments: upcomingInstallments,
  };
}

export async function getOverdueReport() {
  const overdueInstallments = queryAll(`
    SELECT 
      i.*,
      c.name as client_name,
      c.phone as client_phone,
      l.principal_amount as loan_principal,
      (julianday('now') - julianday(i.due_date)) as days_overdue
    FROM installments i
    INNER JOIN loans l ON i.loan_id = l.id
    INNER JOIN clients c ON l.client_id = c.id
    WHERE i.status = 'overdue'
    ORDER BY i.due_date ASC
  `);

  const summary = queryOne(`
    SELECT 
      COUNT(*) as count,
      COALESCE(SUM(expected_amount), 0) as total_amount
    FROM installments
    WHERE status = 'overdue'
  `);

  return {
    summary,
    installments: overdueInstallments,
  };
}

export async function getClientHistory(clientId: number) {
  const client = queryOne('SELECT * FROM clients WHERE id = ?', [clientId]);
  
  if (!client) {
    const error = new Error('Cliente não encontrado') as any;
    error.statusCode = 404;
    throw error;
  }

  const loans = queryAll(`
    SELECT * FROM loans WHERE client_id = ? ORDER BY created_at DESC
  `, [clientId]);

  const totalBorrowed = queryOne<{ total: number }>(`
    SELECT COALESCE(SUM(principal_amount), 0) as total
    FROM loans
    WHERE client_id = ?
  `, [clientId]);

  const totalPaid = queryOne<{ total: number }>(`
    SELECT COALESCE(SUM(paid_amount), 0) as total
    FROM installments i
    INNER JOIN loans l ON i.loan_id = l.id
    WHERE l.client_id = ? AND i.status = 'paid'
  `, [clientId]);

  const totalPending = queryOne<{ total: number }>(`
    SELECT COALESCE(SUM(expected_amount), 0) as total
    FROM installments i
    INNER JOIN loans l ON i.loan_id = l.id
    WHERE l.client_id = ? AND i.status IN ('pending', 'overdue')
  `, [clientId]);

  return {
    client,
    summary: {
      total_borrowed: totalBorrowed?.total ?? 0,
      total_paid: totalPaid?.total ?? 0,
      total_pending: totalPending?.total ?? 0,
    },
    loans,
  };
}

export async function getExportData() {
  const loans = queryAll(`
    SELECT l.*, c.name as client_name, c.phone as client_phone, c.cpf as client_cpf
    FROM loans l
    INNER JOIN clients c ON l.client_id = c.id
    ORDER BY l.created_at DESC
  `);

  const result = loans.map((loan: any) => {
    const installments = queryAll(`
      SELECT * FROM installments WHERE loan_id = ? ORDER BY sequence ASC
    `, [loan.id]);

    const totalPaid = installments
      .filter((i: any) => i.status === 'paid')
      .reduce((sum: number, i: any) => sum + Number(i.paid_amount || 0), 0);

    const totalPending = installments
      .filter((i: any) => i.status !== 'paid')
      .reduce((sum: number, i: any) => sum + Number(i.expected_amount || 0), 0);

    const totalInterest = installments
      .reduce((sum: number, i: any) => sum + Number(i.interest_amount || 0), 0);

    return {
      ...loan,
      total_interest: parseFloat(totalInterest.toFixed(2)),
      total_paid: parseFloat(totalPaid.toFixed(2)),
      total_pending: parseFloat(totalPending.toFixed(2)),
      installments_paid: installments.filter((i: any) => i.status === 'paid').length,
      installments_pending: installments.filter((i: any) => i.status !== 'paid').length,
      installments,
    };
  });

  return result;
}

export async function getMonthlySummary(months: number = 12) {
  const monthlyData = [];
  
  for (let i = 0; i < months; i++) {
    const monthStart = startOfMonth(subMonths(new Date(), i));
    const monthEnd = startOfMonth(subMonths(new Date(), i - 1));
    
    const monthStartStr = format(monthStart, 'yyyy-MM-dd');
    const monthEndStr = format(monthEnd, 'yyyy-MM-dd');
    
    const loaned = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(principal_amount), 0) as total
      FROM loans
      WHERE created_at >= ? AND created_at < ?
    `, [monthStartStr, monthEndStr]);

    const received = queryOne<{ total: number }>(`
      SELECT COALESCE(SUM(paid_amount), 0) as total
      FROM installments
      WHERE payment_date >= ? AND payment_date < ?
    `, [monthStartStr, monthEndStr]);

    monthlyData.push({
      month: format(monthStart, 'yyyy-MM'),
      loaned: loaned?.total ?? 0,
      received: received?.total ?? 0,
    });
  }

  return monthlyData.reverse();
}
