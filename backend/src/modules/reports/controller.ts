import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import * as service from './service.js';

export async function getDashboard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await service.getDashboard(req.userRole, req.clientId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function getOverdueReport(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await service.getOverdueReport();
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function getClientHistory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const clientId = parseInt(req.params.clientId);
    const data = await service.getClientHistory(clientId);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function getMonthlySummary(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const months = req.query.months ? parseInt(req.query.months as string) : 12;
    const data = await service.getMonthlySummary(months);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function getExportData(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await service.getExportData();
    res.json(data);
  } catch (error) {
    next(error);
  }
}
