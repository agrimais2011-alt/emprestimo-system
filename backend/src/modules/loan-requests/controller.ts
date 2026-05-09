import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

const createSchema = z.object({
  amount_requested: z.number().positive('Valor deve ser positivo'),
  reason: z.string().optional(),
});

const approveSchema = z.object({
  monthly_interest_rate: z.number().min(0, 'Taxa não pode ser negativa'),
  installments_count: z.number().int().min(1, 'Número de parcelas inválido'),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida'),
  admin_notes: z.string().optional(),
});

const rejectSchema = z.object({
  admin_notes: z.string().optional(),
});

export async function createLoanRequest(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = createSchema.parse(req.body);
    const result = await service.createLoanRequest(req.userId!, data.amount_requested, data.reason || '');
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function listLoanRequests(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await service.listLoanRequests();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getMyLoanRequests(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await service.getMyLoanRequests(req.userId!);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function approveLoanRequest(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = approveSchema.parse(req.body);
    const result = await service.approveLoanRequest(id, data);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function rejectLoanRequest(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = rejectSchema.parse(req.body);
    const result = await service.rejectLoanRequest(id, data.admin_notes);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}
