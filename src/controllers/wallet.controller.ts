/**
 * Wallet Controller
 */

import { Response, NextFunction } from 'express';
import { IAuthRequest, ITransactionFilter } from '../interfaces';
import { WalletService } from '../services/wallet.service';
import { sendSuccess, sendCreated, buildPagination, sendPaginated } from '../utils/response';
import { otp } from '../services/security.service';
import { emailService } from '../services/email.service';
import { prisma } from '../config/database';
import { config } from '../config';
import { TransactionType, TransactionStatus } from '../types/prisma-shim';

const walletService = new WalletService();
const str = (v: unknown): string => (Array.isArray(v) ? String(v[0]) : String(v || ''));

export class WalletController {
  async getWallet(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const wallet = await walletService.getWallet(req.user!.userId);
      sendSuccess(res, wallet, 'Wallet retrieved successfully');
    } catch (error) { next(error); }
  }

  async deposit(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const txn = await walletService.deposit(req.user!.userId, req.body);
      sendCreated(res, txn, 'Deposit successful');
    } catch (error) { next(error); }
  }

  async withdraw(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const txn = await walletService.withdraw(req.user!.userId, req.body);
      sendSuccess(res, txn, 'Withdrawal successful');
    } catch (error) { next(error); }
  }

  async transfer(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const amount = Number(req.body.amount);
      if (amount >= config.features.otpThreshold) {
        if (!req.body.otp) {
          const code = await otp.issue(userId);
          const u = await prisma.user.findUnique({ where: { id: userId } });
          if (u) emailService.sendOTPEmail(u.email, u.name, code).catch(() => undefined);
          res.status(202).json({
            success: true, otpRequired: true,
            message: 'OTP sent to your email. Re-submit the transfer with the otp field.',
            ...(config.features.otpDemoMode ? { demoOtp: code } : {}),
          });
          return;
        }
        if (!(await otp.verify(userId, String(req.body.otp)))) {
          res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
          return;
        }
      }
      const { otp: _omit, ...dto } = req.body;
      const txn = await walletService.transfer(userId, dto);
      sendSuccess(res, txn, 'Transfer successful');
    } catch (error) { next(error); }
  }

  async getTransactions(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = req.query;
      const page = parseInt(str(q.page) || '1', 10);
      const limit = parseInt(str(q.limit) || '10', 10);

      const filter: ITransactionFilter = {
        page, limit,
        type: (str(q.type) || undefined) as TransactionType | undefined,
        status: (str(q.status) || undefined) as TransactionStatus | undefined,
        startDate: str(q.startDate) ? new Date(str(q.startDate)) : undefined,
        endDate: str(q.endDate) ? new Date(str(q.endDate)) : undefined,
        minAmount: str(q.minAmount) ? parseFloat(str(q.minAmount)) : undefined,
        maxAmount: str(q.maxAmount) ? parseFloat(str(q.maxAmount)) : undefined,
        search: str(q.search) || undefined,
        sortBy: str(q.sortBy) || undefined,
        sortOrder: (str(q.sortOrder) || 'desc') as 'asc' | 'desc',
      };

      const { transactions, total } = await walletService.getTransactions(req.user!.userId, filter);
      sendPaginated(res, transactions, buildPagination(page, limit, total));
    } catch (error) { next(error); }
  }

  async getTransaction(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const txn = await walletService.getTransaction(req.params["id"] as string, req.user!.userId as string);
      sendSuccess(res, txn, 'Transaction retrieved successfully');
    } catch (error) { next(error); }
  }
}
