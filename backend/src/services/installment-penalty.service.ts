import { differenceInDays } from 'date-fns';
import { config } from '../lib/config.js';

interface PenaltyCalculation {
  late_fee_amount: number;
  late_interest_amount: number;
  total_amount: number;
}

export function calculatePenalty(
  expectedAmount: number,
  dueDate: string,
  paymentDate: string = new Date().toISOString().split('T')[0]
): PenaltyCalculation {
  const due = new Date(dueDate);
  const payment = new Date(paymentDate);
  
  const daysLate = differenceInDays(payment, due);
  
  if (daysLate <= 0) {
    return {
      late_fee_amount: 0,
      late_interest_amount: 0,
      total_amount: expectedAmount,
    };
  }

  const lateFee = expectedAmount * (config.penalties.lateFeePercent / 100);
  const dailyInterest = expectedAmount * (config.penalties.dailyLateInterestPercent / 100);
  const lateInterest = dailyInterest * daysLate;
  
  return {
    late_fee_amount: parseFloat(lateFee.toFixed(2)),
    late_interest_amount: parseFloat(lateInterest.toFixed(2)),
    total_amount: parseFloat((expectedAmount + lateFee + lateInterest).toFixed(2)),
  };
}
