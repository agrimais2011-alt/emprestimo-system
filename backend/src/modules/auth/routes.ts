import { Router } from 'express';
import { register, login, registerViaInvite } from './controller.js';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/register-invite', registerViaInvite);
