import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const invitesRouter = Router();

// Validar token é público (usado na página de cadastro)
invitesRouter.get('/validate/:token', controller.validateInvite);

// Gerar e listar convites é admin
invitesRouter.use(authMiddleware);
invitesRouter.post('/', requireRole('admin'), controller.generateInvite);
invitesRouter.get('/', requireRole('admin'), controller.listInvites);
