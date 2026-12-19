/**
 * Payment Controller
 */

import { Response, NextFunction } from 'express';
import { IAuthRequest } from '../interfaces';
import { PaymentService } from '../services/payment.service';
import { sendSuccess, sendCreated } from '../utils/response';

const paymentService = new PaymentService();

export class PaymentController {
  async createPayment(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const payment = await paymentService.createPayment(req.user!.userId, req.body);
      sendCreated(res, payment, 'Payment processed successfully');
    } catch (error) { next(error); }
  }

  async refund(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await paymentService.refund(req.body.paymentId, req.user!.userId);
      sendSuccess(res, result, 'Refund processed successfully');
    } catch (error) { next(error); }
  }

  async getPayment(req: IAuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const payment = await paymentService.getPayment(req.params.id as string);
      sendSuccess(res, payment, 'Payment retrieved successfully');
    } catch (error) { next(error); }
  }
}
