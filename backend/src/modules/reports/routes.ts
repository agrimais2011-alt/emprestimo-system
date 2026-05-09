import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const reportsRouter = Router();

reportsRouter.use(authMiddleware);

reportsRouter.get('/dashboard', controller.getDashboard);
reportsRouter.get('/overdue', requireRole('admin'), controller.getOverdueReport);
reportsRouter.get('/client-history/:clientId', requireRole('admin'), controller.getClientHistory);
reportsRouter.get('/monthly-summary', requireRole('admin'), controller.getMonthlySummary);
reportsRouter.get('/export-data', requireRole('admin'), controller.getExportData);
