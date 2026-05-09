import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../lib/config.js';
import { queryOne } from '../db/database.js';

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: string;
  clientId?: number;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: { message: 'Token não fornecido' } });
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, config.jwt.secret) as { userId: number };
      req.userId = decoded.userId;

      const user = queryOne<{ role: string }>('SELECT role FROM users WHERE id = ?', [decoded.userId]);
      req.userRole = user?.role ?? 'admin';

      if (req.userRole === 'client') {
        const client = queryOne<{ id: number }>('SELECT id FROM clients WHERE user_id = ?', [decoded.userId]);
        req.clientId = client?.id;
      }

      next();
    } catch (error) {
      return res.status(401).json({ error: { message: 'Token inválido ou expirado' } });
    }
  } catch (error) {
    next(error);
  }
}

export function requireRole(role: 'admin' | 'client') {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.userRole !== role) {
      return res.status(403).json({ error: { message: 'Acesso negado' } });
    }
    next();
  };
}
