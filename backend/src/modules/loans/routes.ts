import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const loansRouter = Router();

loansRouter.use(authMiddleware);

loansRouter.get('/', controller.listLoans);
loansRouter.get('/:id/details', controller.getLoanDetails);
loansRouter.get('/:id', controller.getLoan);
loansRouter.post('/', requireRole('admin'), controller.createLoan);
loansRouter.put('/:id', requireRole('admin'), controller.updateLoan);
loansRouter.delete('/:id', requireRole('admin'), controller.deleteLoan);
loansRouter.get('/:id/installments', controller.getLoanInstallments);
loansRouter.post('/:id/installments', requireRole('admin'), controller.addInstallmentToLoan);
