import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

export async function generateInvite(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const expiresInHours = req.body.expires_in_hours ? Number(req.body.expires_in_hours) : 72;
    const result = service.generateInvite(req.userId!, expiresInHours);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function validateInvite(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { token } = req.params;
    const result = service.validateInvite(token);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listInvites(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = service.listInvites(req.userId!);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
