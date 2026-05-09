import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

const signSchema = z.object({
  signature: z.string().min(100, 'Assinatura inválida'),
});

export async function getPromissoryByLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const loanId = parseInt(req.params.loanId);
    const note = service.getPromissoryByLoan(loanId);
    if (!note) {
      return res.status(404).json({ error: { message: 'Nota promissória não encontrada para este empréstimo' } });
    }
    res.json(note);
  } catch (error) {
    next(error);
  }
}

export async function getPromissoryById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const note = service.getPromissoryById(id);
    res.json(note);
  } catch (error) {
    next(error);
  }
}

export async function listPromissoryNotes(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const clientUserId = req.userRole === 'client' ? req.userId : undefined;
    const notes = service.listPromissoryNotes(clientUserId);
    res.json(notes);
  } catch (error) {
    next(error);
  }
}

export async function signByClient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const { signature } = signSchema.parse(req.body);
    const note = service.signByClient(id, signature, req.userId!);
    res.json(note);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Assinatura inválida', errors: error.errors } });
    }
    next(error);
  }
}

export async function signByAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const { signature } = signSchema.parse(req.body);
    const note = service.signByAdmin(id, signature);
    res.json(note);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Assinatura inválida', errors: error.errors } });
    }
    next(error);
  }
}
