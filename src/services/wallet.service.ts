/**
 * Wallet Service - Business logic for all wallet operations
 * Implements ACID-compliant transactions using Prisma's $transaction
 */

import { Wallet, WalletStatus, TransactionType, TransactionStatus } from '../types/prisma-shim';
import { WalletRepository } from '../repositories/wallet.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { NotificationRepository } from '../repositories/notification.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { FraudService } from './fraud.service';
import { extraRiskSignals } from './security.service';
import { emailService } from './email.service';
import { UserRepository } from '../repositories/user.repository';
import { prisma } from '../config/database';
import { cache, CacheKeys, CacheTTL } from '../config/redis';
import { logger, transactionLogger } from '../config/logger';
import {
  IDepositDTO,
  IWithdrawDTO,
  ITransferDTO,
  ITransaction,
  ITransactionFilter,
} from '../interfaces';
import {
  InsufficientFundsError,
  WalletFrozenError,
  NotFoundError,
  FraudDetectedError,
  ValidationError,
} from '../utils/errors';
import { calculateFee, formatCurrency } from '../utils/helpers';
import { config } from '../config';

const walletRepo = new WalletRepository();
const txnRepo = new TransactionRepository();
const notifRepo = new NotificationRepository();
const auditRepo = new AuditRepository();
const userRepo = new UserRepository();
const fraudService = new FraudService();

export class WalletService {
  /**
   * Get wallet by user ID
   */
  async getWallet(userId: string): Promise<Wallet> {
    // Check cache first
    const cached = (await cache.get(CacheKeys.walletByUser(userId))) as any;
    if (cached) return cached;

    const wallet = await walletRepo.findByUserId(userId);
    if (!wallet) {
      throw new NotFoundError('Wallet');
    }

    await cache.set(CacheKeys.walletByUser(userId), wallet, CacheTTL.SHORT);
    return wallet;
  }

  /**
   * Deposit funds into wallet (ACID)
   */
  async deposit(userId: string, dto: IDepositDTO): Promise<ITransaction> {
    if (dto.amount <= 0) {
      throw new ValidationError('Deposit amount must be greater than zero');
    }
    if (dto.amount < config.transaction.minAmount) {
      throw new ValidationError(`Minimum deposit amount is ${formatCurrency(config.transaction.minAmount)}`);
    }

    const wallet = await walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');
    if (wallet.status === WalletStatus.FROZEN) throw new WalletFrozenError();

    // Run ACID transaction
    const transaction = await prisma.$transaction(async (tx: any) => {
      // Update balance
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: dto.amount } },
      });

      // Create transaction record
      const txn = await tx.transaction.create({
        data: {
          senderWalletId: wallet.id,  // Self (deposit from external)
          receiverWalletId: wallet.id,
          amount: dto.amount,
          fee: 0,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.COMPLETED,
          description: dto.description || 'Deposit',
        },
      });

      return txn;
    });

    // Invalidate wallet cache
    await cache.del(CacheKeys.walletByUser(userId), CacheKeys.wallet(wallet.id));

    // Create notification
    await notifRepo.create({
      userId,
      title: 'Deposit Successful',
      message: `${formatCurrency(dto.amount)} has been deposited to your wallet`,
      type: 'TRANSACTION',
    });

    // Audit log
    await auditRepo.create({
      action: 'WALLET_DEPOSIT',
      entity: 'Transaction',
      entityId: transaction.id,
      performedBy: userId,
      details: { amount: dto.amount, walletId: wallet.id },
    });

    transactionLogger.log({
      type: 'DEPOSIT',
      transactionId: transaction.id,
      walletId: wallet.id,
      amount: dto.amount,
      status: 'COMPLETED',
      userId,
    });

    return transaction as ITransaction;
  }

  /**
   * Withdraw funds from wallet (ACID)
   */
  async withdraw(userId: string, dto: IWithdrawDTO): Promise<ITransaction> {
    if (dto.amount <= 0) {
      throw new ValidationError('Withdrawal amount must be greater than zero');
    }

    const wallet = await walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');
    if (wallet.status === WalletStatus.FROZEN) throw new WalletFrozenError();

    const fee = calculateFee(dto.amount);
    const totalDeduction = dto.amount + fee;

    if (wallet.balance.toNumber() < totalDeduction) {
      throw new InsufficientFundsError();
    }

    // Run ACID transaction
    const transaction = await prisma.$transaction(async (tx: any) => {
      // Re-read balance inside transaction to prevent race conditions
      const freshWallet = await tx.wallet.findUnique({ where: { id: wallet.id } });
      if (!freshWallet || freshWallet.balance.toNumber() < totalDeduction) {
        throw new InsufficientFundsError();
      }

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: totalDeduction } },
      });

      const txn = await tx.transaction.create({
        data: {
          senderWalletId: wallet.id,
          receiverWalletId: wallet.id,
          amount: dto.amount,
          fee,
          type: TransactionType.WITHDRAWAL,
          status: TransactionStatus.COMPLETED,
          description: dto.description || 'Withdrawal',
        },
      });

      return txn;
    });

    await cache.del(CacheKeys.walletByUser(userId), CacheKeys.wallet(wallet.id));

    await notifRepo.create({
      userId,
      title: 'Withdrawal Successful',
      message: `${formatCurrency(dto.amount)} withdrawn. Fee: ${formatCurrency(fee)}`,
      type: 'TRANSACTION',
    });

    transactionLogger.log({
      type: 'WITHDRAWAL',
      transactionId: transaction.id,
      walletId: wallet.id,
      amount: dto.amount,
      fee,
      status: 'COMPLETED',
      userId,
    });

    return transaction as ITransaction;
  }

  /**
   * Transfer funds between wallets (ACID with fraud check)
   */
  async transfer(userId: string, dto: ITransferDTO): Promise<ITransaction> {
    if (dto.amount <= 0) {
      throw new ValidationError('Transfer amount must be greater than zero');
    }
    if (dto.amount < config.transaction.minAmount) {
      throw new ValidationError(`Minimum transfer is ${formatCurrency(config.transaction.minAmount)}`);
    }
    if (dto.amount > config.transaction.maxAmount) {
      throw new ValidationError(`Maximum transfer is ${formatCurrency(config.transaction.maxAmount)}`);
    }

    const senderWallet = await walletRepo.findByUserId(userId);
    if (!senderWallet) throw new NotFoundError('Sender wallet');
    if (senderWallet.status === WalletStatus.FROZEN) throw new WalletFrozenError();

    if (senderWallet.id === dto.receiverWalletId) {
      throw new ValidationError('Cannot transfer to your own wallet');
    }

    const receiverWallet = await walletRepo.findByIdWithUser(dto.receiverWalletId);
    if (!receiverWallet) throw new NotFoundError('Receiver wallet');
    if (receiverWallet.status === WalletStatus.FROZEN) {
      throw new ValidationError('Recipient wallet is frozen and cannot receive funds');
    }

    const fee = calculateFee(dto.amount);
    const totalDeduction = dto.amount + fee;

    if (senderWallet.balance.toNumber() < totalDeduction) {
      throw new InsufficientFundsError();
    }

    // Fraud check before proceeding
    const fraudResult = await fraudService.checkTransaction(senderWallet.id, dto.amount);
    const extra = await extraRiskSignals(userId, senderWallet.id, dto.receiverWalletId, dto.amount);
    fraudResult.riskScore += extra.score;
    fraudResult.reasons.push(...extra.reasons);
    fraudResult.isFraudulent = fraudResult.riskScore >= 70;

    let transactionStatus = TransactionStatus.COMPLETED;
    if (fraudResult.isFraudulent) {
      logger.warn('Fraudulent transfer blocked', {
        userId,
        amount: dto.amount,
        riskScore: fraudResult.riskScore,
      });
      throw new FraudDetectedError();
    }

    // ACID transaction — lock rows in consistent order to prevent deadlocks
    const [firstId, secondId] = [senderWallet.id, dto.receiverWalletId].sort();

    const transaction = await prisma.$transaction(async (tx: any) => {
      // Re-read balances for consistency
      const [fresh1, fresh2] = await Promise.all([
        tx.wallet.findUnique({ where: { id: firstId } }),
        tx.wallet.findUnique({ where: { id: secondId } }),
      ]);

      const freshSender = firstId === senderWallet.id ? fresh1 : fresh2;
      if (!freshSender || freshSender.balance.toNumber() < totalDeduction) {
        throw new InsufficientFundsError();
      }

      // Deduct from sender
      await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { balance: { decrement: totalDeduction } },
      });

      // Credit receiver
      await tx.wallet.update({
        where: { id: dto.receiverWalletId },
        data: { balance: { increment: dto.amount } },
      });

      // Record transaction
      const txn = await tx.transaction.create({
        data: {
          senderWalletId: senderWallet.id,
          receiverWalletId: dto.receiverWalletId,
          amount: dto.amount,
          fee,
          type: TransactionType.TRANSFER,
          status: TransactionStatus.COMPLETED,
          description: dto.description || 'Transfer',
        },
      });

      return txn;
    });

    // Log if moderate risk (but not blocked)
    if (fraudResult.riskScore > 0) {
      await fraudService.logFraud(transaction.id, fraudResult);
    }

    // Invalidate caches
    await cache.del(
      CacheKeys.walletByUser(userId),
      CacheKeys.wallet(senderWallet.id),
      CacheKeys.wallet(dto.receiverWalletId)
    );

    // Notify sender
    await notifRepo.create({
      userId,
      title: 'Transfer Sent',
      message: `${formatCurrency(dto.amount)} sent to ${receiverWallet.user.name}`,
      type: 'TRANSACTION',
    });

    // Notify receiver
    await notifRepo.create({
      userId: receiverWallet.userId,
      title: 'Money Received',
      message: `You received ${formatCurrency(dto.amount)}`,
      type: 'TRANSACTION',
    });

    // Send emails
    const sender = await userRepo.findById(userId);
    if (sender) {
      await emailService.sendTransactionEmail(sender.email, sender.name, {
        type: 'TRANSFER',
        amount: dto.amount,
        currency: senderWallet.currency,
        referenceId: transaction.referenceId,
        status: 'COMPLETED',
      });
    }

    await auditRepo.create({
      action: 'WALLET_TRANSFER',
      entity: 'Transaction',
      entityId: transaction.id,
      performedBy: userId,
      details: { amount: dto.amount, fee, fromWallet: senderWallet.id, toWallet: dto.receiverWalletId },
    });

    transactionLogger.log({
      type: 'TRANSFER',
      transactionId: transaction.id,
      walletId: senderWallet.id,
      amount: dto.amount,
      fee,
      status: 'COMPLETED',
      userId,
    });

    return transaction as ITransaction;
  }

  /**
   * Freeze or unfreeze a wallet (Admin)
   */
  async freezeWallet(walletId: string, freeze: boolean, adminId: string): Promise<Wallet> {
    const wallet = await walletRepo.findById(walletId);
    if (!wallet) throw new NotFoundError('Wallet');

    const updated = await walletRepo.updateStatus(
      walletId,
      freeze ? WalletStatus.FROZEN : WalletStatus.ACTIVE
    );

    await auditRepo.create({
      action: freeze ? 'WALLET_FROZEN' : 'WALLET_UNFROZEN',
      entity: 'Wallet',
      entityId: walletId,
      performedBy: adminId,
    });

    await cache.del(CacheKeys.wallet(walletId));

    return updated;
  }

  /**
   * Get transaction history with filters and pagination
   */
  async getTransactions(userId: string, filter: ITransactionFilter) {
    const wallet = await walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');

    return txnRepo.findByWallet(wallet.id, filter);
  }

  /**
   * Get single transaction
   */
  async getTransaction(transactionId: string, userId: string) {
    const wallet = await walletRepo.findByUserId(userId);
    if (!wallet) throw new NotFoundError('Wallet');

    const transaction = await txnRepo.findById(transactionId);
    if (!transaction) throw new NotFoundError('Transaction');

    // Ensure transaction belongs to user's wallet
    if (
      transaction.senderWalletId !== wallet.id &&
      transaction.receiverWalletId !== wallet.id
    ) {
      throw new NotFoundError('Transaction');
    }

    return transaction;
  }
}
