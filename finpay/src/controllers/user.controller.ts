/**
 * User Controller
 */

import { Response, NextFunction } from 'express';
import { IAuthRequest } from '../interfaces';
import { UserService } from '../services/user.service';
import { sendSuccess } from '../utils/response';

const userService = new UserService();

export class UserController {
  async getProfile(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const profile = await userService.getProfile(req.user!.userId);
      sendSuccess(res, profile, 'Profile retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await userService.updateProfile(req.user!.userId, req.body);
      sendSuccess(res, updated, 'Profile updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async deleteAccount(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await userService.deleteAccount(req.user!.userId);
      sendSuccess(res, null, 'Account deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      await userService.changePassword(req.user!.userId, req.body);
      sendSuccess(res, null, 'Password changed successfully');
    } catch (error) {
      next(error);
    }
  }
}
