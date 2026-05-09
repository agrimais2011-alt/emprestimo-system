import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const promissoryNotesRouter = Router();

promissoryNotesRouter.use(authMiddleware);

promissoryNotesRouter.get('/', controller.listPromissoryNotes);
promissoryNotesRouter.get('/:id', controller.getPromissoryById);
promissoryNotesRouter.get('/loan/:loanId', controller.getPromissoryByLoan);
promissoryNotesRouter.put('/:id/sign-client', requireRole('client'), controller.signByClient);
promissoryNotesRouter.put('/:id/sign-admin', requireRole('admin'), controller.signByAdmin);
