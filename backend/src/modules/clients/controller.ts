import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

const clientSchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  phone: z.string().min(10, 'Telefone inválido'),
  cpf: z.string().regex(/^\d{11}$/, 'CPF deve conter 11 dígitos'),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export async function listClients(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const search = req.query.search as string | undefined;
    const clients = await service.listClients(search);
    res.json(clients);
  } catch (error) {
    next(error);
  }
}

export async function getClient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const client = await service.getClient(id);
    res.json(client);
  } catch (error) {
    next(error);
  }
}

export async function createClient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = clientSchema.parse(req.body);
    const client = await service.createClient(data);
    res.status(201).json(client);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function updateClient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    const data = clientSchema.parse(req.body);
    const client = await service.updateClient(id, data);
    res.json(client);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: { message: 'Dados inválidos', errors: error.errors } });
    }
    next(error);
  }
}

export async function deleteClient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id);
    await service.deleteClient(id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
