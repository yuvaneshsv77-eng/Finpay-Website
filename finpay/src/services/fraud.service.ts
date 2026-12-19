/**
 * Fraud Detection Service
 * Analyzes transactions for suspicious patterns
 */

import { TransactionRepository } from '../repositories/transaction.repository';
import { FraudRepository } from '../repositories/fraud.repository';
import { IFraudCheckResult } from '../interfaces';
import { config } from '../config';
import { logger } from '../config/logger';
import { cache, CacheKeys, CacheTTL } from '../config/redis';

const txnRepo = new TransactionRepository();
const fraudRepo = new FraudRepository();

// Fraud thresholds
const LARGE_AMOUNT_THRESHOLD = config.transaction.maxAmount * 0.8;
const MAX_TRANSACTIONS_PER_MINUTE = 5;
const VELOCITY_WINDOW_MINUTES = 1;
const HIGH_RISK_SCORE = 70;

export class FraudService {
  /**
   * Perform comprehensive fraud check on a transaction
   * Returns risk score and reasons
   */
  async checkTransaction(
    walletId: string,
    amount: number,
    transactionId?: string
  ): Promise<IFraudCheckResult> {
    const reasons: string[] = [];
    let riskScore = 0;

    // Check 1: Large amount detection
    if (amount >= LARGE_AMOUNT_THRESHOLD) {
      riskScore += 40;
      reasons.push(`Large amount detected: $${amount} (threshold: $${LARGE_AMOUNT_THRESHOLD})`);
    } else if (amount >= LARGE_AMOUNT_THRESHOLD * 0.5) {
      riskScore += 20;
      reasons.push(`Moderately large amount: $${amount}`);
    }

    // Check 2: High velocity (multiple transactions in 1 minute)
    const cacheKey = CacheKeys.fraudCheck(walletId);
    const recentCount = await txnRepo.countRecentByWallet(walletId, VELOCITY_WINDOW_MINUTES);

    if (recentCount >= MAX_TRANSACTIONS_PER_MINUTE) {
      riskScore += 50;
      reasons.push(
        `High velocity: ${recentCount} transactions in the last ${VELOCITY_WINDOW_MINUTES} minute(s)`
      );
    } else if (recentCount >= MAX_TRANSACTIONS_PER_MINUTE - 2) {
      riskScore += 25;
      reasons.push(`Elevated velocity: ${recentCount} recent transactions`);
    }

    // Check 3: Round number detection (common in fraud/money laundering)
    if (amount % 1000 === 0 && amount >= 5000) {
      riskScore += 15;
      reasons.push(`Suspiciously round amount: $${amount}`);
    }

    // Check 4: Check cached fraud signals (previous suspicious activity)
    const prevActivity = (await cache.get(cacheKey)) as { count: number } | null;
    if (prevActivity && prevActivity.count > 2) {
      riskScore += 20;
      reasons.push('Repeated suspicious activity from this wallet');
    }

    const isFraudulent = riskScore >= HIGH_RISK_SCORE;

    if (riskScore > 0) {
      logger.warn('Fraud check triggered', {
        walletId,
        amount,
        riskScore,
        isFraudulent,
        reasons,
      });
    }

    // If flagged, increment suspicious activity counter in cache
    if (riskScore >= 30) {
      const current = prevActivity?.count || 0;
      await cache.set(cacheKey, { count: current + 1 }, CacheTTL.DAY);
    }

    return { isFraudulent, riskScore, reasons };
  }

  /**
   * Log a fraudulent transaction
   */
  async logFraud(
    transactionId: string,
    result: IFraudCheckResult
  ): Promise<void> {
    await fraudRepo.create({
      transactionId,
      reason: result.reasons.join('; '),
      riskScore: result.riskScore,
      details: {
        reasons: result.reasons,
        riskScore: result.riskScore,
        detectedAt: new Date().toISOString(),
      },
    });

    logger.warn('Fraud log created', { transactionId, riskScore: result.riskScore });
  }

  /**
   * Get all fraud logs (admin)
   */
  async getAllFraudLogs(skip = 0, take = 20, resolved?: boolean) {
    return fraudRepo.findAll(skip, take, resolved);
  }

  /**
   * Resolve a fraud alert
   */
  async resolveFraudAlert(id: string, reviewedBy: string) {
    return fraudRepo.resolve(id, reviewedBy);
  }
}
