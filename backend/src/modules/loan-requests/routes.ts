import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const loanRequestsRouter = Router();

loanRequestsRouter.use(authMiddleware);

loanRequestsRouter.post('/', requireRole('client'), controller.createLoanRequest);
loanRequestsRouter.get('/my', requireRole('client'), controller.getMyLoanRequests);
loanRequestsRouter.get('/', requireRole('admin'), controller.listLoanRequests);
loanRequestsRouter.put('/:id/approve', requireRole('admin'), controller.approveLoanRequest);
loanRequestsRouter.put('/:id/reject', requireRole('admin'), controller.rejectLoanRequest);
