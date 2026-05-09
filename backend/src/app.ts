import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { authRouter } from './modules/auth/routes.js';
import { clientsRouter } from './modules/clients/routes.js';
import { loansRouter } from './modules/loans/routes.js';
import { installmentsRouter } from './modules/installments/routes.js';
import { reportsRouter } from './modules/reports/routes.js';
import { invitesRouter } from './modules/invites/routes.js';
import { loanRequestsRouter } from './modules/loan-requests/routes.js';
import { promissoryNotesRouter } from './modules/promissory-notes/routes.js';

export interface ApiError extends Error {
  statusCode?: number;
  errors?: any;
}

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/clients', clientsRouter);
app.use('/api/loans', loansRouter);
app.use('/api/installments', installmentsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/invites', invitesRouter);
app.use('/api/loan-requests', loanRequestsRouter);
app.use('/api/promissory-notes', promissoryNotesRouter);

// Error handler
app.use((err: ApiError, _req: Request, res: Response, _next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  
  console.error(`[ERROR] ${statusCode}: ${message}`, err.errors || '');
  
  res.status(statusCode).json({
    error: {
      message,
      ...(err.errors && { errors: err.errors }),
    },
  });
});
