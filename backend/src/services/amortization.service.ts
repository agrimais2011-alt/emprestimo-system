import { db, queryAll, queryOne } from '../db/database.js';
import { ApiError } from '../app.js';
import { calculatePenalty } from './installment-penalty.service.js';
import { updateLoanStatus } from '../modules/loans/service.js';

type Installment = Record<string, unknown> & {
  id: number;
  loan_id: number;
  sequence: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  expected_amount: number;
  status: string;
};

type Loan = Record<string, unknown> & {
  id: number;
  principal_amount: number;
  monthly_interest_rate: number;
  current_balance: number;
  installments_count: number;
};

function recalculateFutureInstallments(loanId: number, rate: number, currentBalance: number, afterSequence: number) {
  const futureInstallments = queryAll<Installment>(
    `SELECT * FROM installments 
     WHERE loan_id = ? AND status != 'paid' AND sequence > ?
     ORDER BY sequence ASC`,
    [loanId, afterSequence]
  );

  let runningBalance = currentBalance;

  for (const inst of futureInstallments) {
    const newInterest = parseFloat((runningBalance * (rate / 100)).toFixed(2));
    const newExpected = parseFloat((Number(inst.principal_amount) + newInterest).toFixed(2));

    db.run(
      `UPDATE installments 
       SET interest_amount = ?, expected_amount = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [newInterest, newExpected, inst.id],
      false
    );

    runningBalance -= Number(inst.principal_amount);
    if (runningBalance < 0) runningBalance = 0;
  }

  db.persist();
}

export async function processPayment(installmentId: number, paidAmount: number, paymentDate: string) {
  const installment = queryOne<Installment>(
    `SELECT i.*, l.monthly_interest_rate, l.current_balance, l.principal_amount as loan_principal
     FROM installments i
     INNER JOIN loans l ON i.loan_id = l.id
     WHERE i.id = ?`,
    [installmentId]
  ) as any;

  if (!installment) {
    const error = new Error('Parcela não encontrada') as ApiError;
    error.statusCode = 404;
    throw error;
  }

  if (installment.status === 'paid') {
    const error = new Error('Parcela já foi paga') as ApiError;
    error.statusCode = 400;
    throw error;
  }

  // Calcula penalidade (multa/juros de atraso)
  const penalty = calculatePenalty(
    Number(installment.expected_amount),
    installment.due_date,
    paymentDate
  );

  const lateFees = penalty.late_fee_amount + penalty.late_interest_amount;
  const interestDue = Number(installment.interest_amount) + lateFees;

  // Quanto dos juros este pagamento cobre
  const interestPaid = Math.min(paidAmount, interestDue);

  // Quanto amortiza o principal
  const amortizationAmount = Math.max(0, paidAmount - interestPaid);

  // Atualiza a parcela
  db.run(
    `UPDATE installments
     SET status = 'paid',
         payment_date = ?,
         paid_amount = ?,
         interest_paid_amount = ?,
         amortization_amount = ?,
         late_fee_amount = ?,
         late_interest_amount = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      paymentDate,
      parseFloat(paidAmount.toFixed(2)),
      parseFloat(interestPaid.toFixed(2)),
      parseFloat(amortizationAmount.toFixed(2)),
      penalty.late_fee_amount,
      penalty.late_interest_amount,
      installmentId,
    ]
  );

  // Atualiza saldo devedor do empréstimo se houve amortização extra
  const loan = queryOne<Loan>('SELECT * FROM loans WHERE id = ?', [installment.loan_id]) as any;
  const oldBalance = Number(loan.current_balance ?? loan.principal_amount);
  const newBalance = Math.max(0, oldBalance - amortizationAmount);

  db.run(
    'UPDATE loans SET current_balance = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [parseFloat(newBalance.toFixed(2)), installment.loan_id]
  );

  // Se houve amortização além do principal da parcela, recalcula parcelas futuras
  const scheduledPrincipal = Number(installment.principal_amount);
  if (amortizationAmount > scheduledPrincipal) {
    recalculateFutureInstallments(
      installment.loan_id,
      Number(installment.monthly_interest_rate),
      newBalance,
      Number(installment.sequence)
    );
  }

  await updateLoanStatus(installment.loan_id);

  return queryOne('SELECT * FROM installments WHERE id = ?', [installmentId]);
}
