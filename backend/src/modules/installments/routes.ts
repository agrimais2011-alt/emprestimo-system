import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const installmentsRouter = Router();

installmentsRouter.use(authMiddleware);

installmentsRouter.get('/', controller.listInstallments);
installmentsRouter.get('/:id', controller.getInstallment);
installmentsRouter.post('/:id/pay', controller.payInstallment);
installmentsRouter.post('/update-statuses', controller.updateInstallmentStatuses);
installmentsRouter.put('/:id', requireRole('admin'), controller.updateInstallment);
installmentsRouter.delete('/:id', requireRole('admin'), controller.deleteInstallment);
