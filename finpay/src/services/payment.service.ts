/**
 * Payment Service - Merchant payment processing and refunds
 */

import { prisma } from '../config/database';
import { PaymentStatus, TransactionType, TransactionStatus } from '../types/prisma-shim';
import { ICreatePaymentDTO, IRefundDTO } from '../interfaces';
import { NotFoundError, ValidationError } from '../utils/errors';
import { WalletRepository } from '../repositories/wallet.repository';
import { NotificationRepository } from '../repositories/notification.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { InsufficientFundsError, WalletFrozenError } from '../utils/errors';
import { formatCurrency } from '../utils/helpers';
import { logger } from '../config/logger';
import { WalletStatus } from '../types/prisma-shim';

const walletRepo = new WalletRepository();
const notifRepo = new NotificationRepository();
const auditRepo = new AuditRepository();

export class PaymentService {
  async createPayment(customerId: string, dto: ICreatePaymentDTO) {
    const customerWallet = await walletRepo.findByUserId(customerId);
    if (!customerWallet) throw new NotFoundError('Customer wallet');
    if (customerWallet.status === WalletStatus.FROZEN) throw new WalletFrozenError();

    const merchantWallet = await walletRepo.findByUserId(dto.merchantId);
    if (!merchantWallet) throw new NotFoundError('Merchant wallet');

    if (customerWallet.balance.toNumber() < dto.amount) {
      throw new InsufficientFundsError();
    }

    const payment = await prisma.$transaction(async (tx: any) => {
      // Deduct from customer
      await tx.wallet.update({
        where: { id: customerWallet.id },
        data: { balance: { decrement: dto.amount } },
      });

      // Credit merchant
      await tx.wallet.update({
        where: { id: merchantWallet.id },
        data: { balance: { increment: dto.amount } },
      });

      // Record transaction
      await tx.transaction.create({
        data: {
          senderWalletId: customerWallet.id,
          receiverWalletId: merchantWallet.id,
          amount: dto.amount,
          type: TransactionType.PAYMENT,
          status: TransactionStatus.COMPLETED,
          description: dto.description || 'Merchant Payment',
        },
      });

      // Create payment record
      const pmt = await tx.payment.create({
        data: {
          merchantId: dto.merchantId,
          customerId,
          amount: dto.amount,
          currency: dto.currency || 'USD',
          status: PaymentStatus.COMPLETED,
          description: dto.description,
          webhookUrl: dto.webhookUrl,
        },
      });

      return pmt;
    });

    await notifRepo.create({
      userId: customerId,
      title: 'Payment Successful',
      message: `Payment of ${formatCurrency(dto.amount)} processed`,
      type: 'PAYMENT',
    });

    logger.info('Payment created', { paymentId: payment.id, amount: dto.amount });
    return payment;
  }

  async refund(paymentId: string, requestedBy: string) {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new NotFoundError('Payment');
    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new ValidationError('Only completed payments can be refunded');
    }
    if (payment.customerId !== requestedBy) {
      throw new ValidationError('You can only refund your own payments');
    }

    const merchantWallet = await walletRepo.findByUserId(payment.merchantId);
    const customerWallet = await walletRepo.findByUserId(payment.customerId);

    if (!merchantWallet || !customerWallet) {
      throw new NotFoundError('Wallet');
    }

    if (merchantWallet.balance.toNumber() < payment.amount.toNumber()) {
      throw new InsufficientFundsError();
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.wallet.update({
        where: { id: merchantWallet.id },
        data: { balance: { decrement: payment.amount } },
      });
      await tx.wallet.update({
        where: { id: customerWallet.id },
        data: { balance: { increment: payment.amount } },
      });
      await tx.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.REFUNDED },
      });
      await tx.transaction.create({
        data: {
          senderWalletId: merchantWallet.id,
          receiverWalletId: customerWallet.id,
          amount: payment.amount,
          type: TransactionType.REFUND,
          status: TransactionStatus.COMPLETED,
          description: `Refund for payment ${payment.referenceId}`,
        },
      });
    });

    await notifRepo.create({
      userId: payment.customerId,
      title: 'Refund Processed',
      message: `${formatCurrency(payment.amount.toNumber())} refunded to your wallet`,
      type: 'PAYMENT',
    });

    return prisma.payment.findUnique({ where: { id: paymentId } });
  }

  async getPayment(paymentId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        merchant: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, name: true, email: true } },
      },
    });
    if (!payment) throw new NotFoundError('Payment');
    return payment;
  }
}
