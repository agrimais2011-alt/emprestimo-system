import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth.js';
import * as controller from './controller.js';

export const clientsRouter = Router();

clientsRouter.use(authMiddleware);
clientsRouter.use(requireRole('admin'));

clientsRouter.get('/', controller.listClients);
clientsRouter.get('/:id', controller.getClient);
clientsRouter.post('/', controller.createClient);
clientsRouter.put('/:id', controller.updateClient);
clientsRouter.delete('/:id', controller.deleteClient);
