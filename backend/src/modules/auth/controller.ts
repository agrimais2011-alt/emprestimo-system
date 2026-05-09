import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as authService from './service.js';

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
});

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Senha é obrigatória'),
});

const registerViaInviteSchema = z.object({
  token: z.string().min(1, 'Token é obrigatório'),
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  cpf: z.string().min(11, 'CPF inválido'),
  phone: z.string().min(8, 'Telefone inválido'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter ao menos 6 caracteres'),
});

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);
    res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function registerViaInvite(req: Request, res: Response, next: NextFunction) {
  try {
    const data = registerViaInviteSchema.parse(req.body);
    const result = await authService.registerViaInvite(data);
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}
