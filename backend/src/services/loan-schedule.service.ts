import { addMonths } from 'date-fns';

interface LoanSchedule {
  principal_amount: number;
  monthly_interest_rate: number;
  installments_count: number;
  start_date: string;
}

interface Installment {
  sequence: number;
  due_date: string;
  principal_amount: number;
  interest_amount: number;
  expected_amount: number;
}

export function generateLoanSchedule(data: LoanSchedule): {
  installments: Installment[];
  total_expected_amount: number;
} {
  const { principal_amount, monthly_interest_rate, installments_count, start_date } = data;
  
  const totalInterest = principal_amount * (monthly_interest_rate / 100) * installments_count;
  const totalAmount = principal_amount + totalInterest;
  const installmentAmount = totalAmount / installments_count;
  
  const principalPerInstallment = principal_amount / installments_count;
  const interestPerInstallment = totalInterest / installments_count;
  
  const installments: Installment[] = [];
  const baseDate = new Date(start_date);
  
  for (let i = 0; i < installments_count; i++) {
    const dueDate = addMonths(baseDate, i + 1);
    
    installments.push({
      sequence: i + 1,
      due_date: dueDate.toISOString().split('T')[0],
      principal_amount: parseFloat(principalPerInstallment.toFixed(2)),
      interest_amount: parseFloat(interestPerInstallment.toFixed(2)),
      expected_amount: parseFloat(installmentAmount.toFixed(2)),
    });
  }
  
  return {
    installments,
    total_expected_amount: parseFloat(totalAmount.toFixed(2)),
  };
}
