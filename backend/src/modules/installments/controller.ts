import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

const paymentSchema = z.object({
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  paid_amount: z.number().positive('Valor pago deve ser positivo').optional(),
});

const updateInstallmentSchema = z.object({
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  principal_amount: z.number().min(0).optional(),
  interest_amount: z.number().min(0).optional(),
  expected_amount: z.number().positive().optional(),
  paid_amount: z.number().min(0).optional(),
  payment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.enum(['pending', 'paid', 'overdue']).optional(),
  late_fee_amount: z.number().min(0).optional(),
  late_interest_amount: z.number().min(0).optional(),
});

export async function listInstallments(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const status = req.query.status as string | undefined;
    const clientId = req.userRole === 'client'
      ? req.clientId
      : (req.query.client_id ? parseInt(req.query.client_id as string) : undefined);
    // Se é client sem clientId, retorna vazio
    if (req.userRole === 'client' && !clientId) {
      return res.json([]);
    }
    const installments = await service.listInstallments({ status, clientId });
    res.json(installments);
  } catch (error) {
    next(error);
  }
}

export async function getInstallment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const installment = await service.getInstallment(id);
    res.json(installment);
  } catch (error) {
    next(error);
  }
}

export async function payInstallment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = paymentSchema.parse(req.body);
    const installment = await service.payInstallment(id, data.payment_date, data.paid_amount);
    res.json(installment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function updateInstallmentStatuses(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await service.updateInstallmentStatuses();
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateInstallment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = updateInstallmentSchema.parse(req.body);
    const installment = await service.updateInstallment(id, data);
    res.json(installment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function deleteInstallment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const result = await service.deleteInstallment(id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
