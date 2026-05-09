import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

const loanSchema = z.object({
  client_id: z.number().int().positive('ID do cliente inválido'),
  principal_amount: z.number().positive('Valor principal deve ser positivo'),
  monthly_interest_rate: z.number().min(0, 'Taxa de juros não pode ser negativa'),
  installments_count: z.number().int().min(1, 'Número de parcelas deve ser ao menos 1'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
});

const updateLoanSchema = z.object({
  principal_amount: z.number().positive().optional(),
  monthly_interest_rate: z.number().min(0).optional(),
  installments_count: z.number().int().min(1).optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(['active', 'paid', 'overdue']).optional(),
  total_expected_amount: z.number().positive().optional(),
  current_balance: z.number().min(0).optional(),
});

const addInstallmentSchema = z.object({
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  principal_amount: z.number().min(0),
  interest_amount: z.number().min(0),
  expected_amount: z.number().positive(),
  sequence: z.number().int().positive().optional(),
});

export async function listLoans(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const clientId = req.query.client_id ? parseInt(req.query.client_id as string) : req.clientId;
    const loans = await service.listLoans({ clientId, role: req.userRole });
    res.json(loans);
  } catch (error) {
    next(error);
  }
}

export async function getLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const loan = await service.getLoan(id);
    res.json(loan);
  } catch (error) {
    next(error);
  }
}

export async function getLoanDetails(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const details = await service.getLoanDetails(id, { role: req.userRole, clientId: req.clientId });
    res.json(details);
  } catch (error) {
    next(error);
  }
}

export async function createLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = loanSchema.parse(req.body);
    const loan = await service.createLoan(data);
    res.status(201).json(loan);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function updateLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = updateLoanSchema.parse(req.body);
    const loan = await service.updateLoan(id, data);
    res.json(loan);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function deleteLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const result = await service.deleteLoan(id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getLoanInstallments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const loanId = parseInt(req.params.id);
    const installments = await service.getLoanInstallments(loanId);
    res.json(installments);
  } catch (error) {
    next(error);
  }
}

export async function addInstallmentToLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const loanId = parseInt(req.params.id);
    const data = addInstallmentSchema.parse(req.body);
    const installment = await service.addInstallmentToLoan(loanId, data);
    res.status(201).json(installment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

