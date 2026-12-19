/**
 * Admin Controller
 */

import { Response, NextFunction } from 'express';
import { IAuthRequest } from '../interfaces';
import { AdminService } from '../services/admin.service';
import { UserService } from '../services/user.service';
import { FraudService } from '../services/fraud.service';
import { sendSuccess, buildPagination, sendPaginated } from '../utils/response';

const adminService = new AdminService();
const userService = new UserService();
const fraudService = new FraudService();

const str = (v: unknown): string => (Array.isArray(v) ? String(v[0]) : String(v || ''));

export class AdminController {
  async getDashboard(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await adminService.getDashboard();
      sendSuccess(res, stats, 'Dashboard stats retrieved');
    } catch (error) { next(error); }
  }

  async getUsers(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query;
      const page = parseInt(str(q.page) || '1', 10);
      const limit = parseInt(str(q.limit) || '20', 10);

      const { users, total } = await userService.getAllUsers({
        page, limit,
        role: str(q.role) as any || undefined,
        status: str(q.status) as any || undefined,
        search: str(q.search) || undefined,
      });

      sendPaginated(res, users, buildPagination(page, limit, total));
    } catch (error) { next(error); }
  }

  async updateUserStatus(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await userService.updateUserStatus(
        req.params["userId"] as string, req.body.status, req.user!.userId
      );
      sendSuccess(res, result, 'User status updated');
    } catch (error) { next(error); }
  }

  async getFraudLogs(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query;
      const page = parseInt(str(q.page) || '1', 10);
      const limit = parseInt(str(q.limit) || '20', 10);
      const skip = (page - 1) * limit;
      const resolvedStr = str(q.resolved);
      const resolved = resolvedStr === 'true' ? true : resolvedStr === 'false' ? false : undefined;

      const { logs, total } = await fraudService.getAllFraudLogs(skip, limit, resolved);
      sendPaginated(res, logs, buildPagination(page, limit, total));
    } catch (error) { next(error); }
  }

  async resolveFraudAlert(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await fraudService.resolveFraudAlert(req.params["id"] as string, req.user!.userId as string);
      sendSuccess(res, result, 'Fraud alert resolved');
    } catch (error) { next(error); }
  }
}
