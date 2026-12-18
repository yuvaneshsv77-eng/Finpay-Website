/**
 * Payment gateway (Razorpay test mode, with built-in sandbox fallback)
 */
import { Router, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { authenticate } from '../middleware/authenticate';
import { IAuthRequest } from '../interfaces';
import { config } from '../config';
import { redisClient } from '../config/redis';
import { WalletService } from '../services/wallet.service';

const router = Router();
const walletService = new WalletService();
const { razorpayKeyId: keyId, razorpayKeySecret: secret } = config.features;
const live = !!(keyId && secret);

router.use(authenticate);

router.get('/config', (_req, res) => {
  res.json({ success: true, data: { mode: live ? 'razorpay' : 'sandbox', keyId: live ? keyId : null } });
});

router.post('/order', async (req: IAuthRequest, res: Response, next: NextFunction) => {
  try {
    const amount = Number(req.body.amount);
    if (!(amount >= 1 && amount <= 100000)) {
      res.status(400).json({ success: false, message: 'Amount must be between 1 and 100000' });
      return;
    }
    let orderId = `sandbox_${crypto.randomBytes(8).toString('hex')}`;
    if (live) {
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Basic ' + Buffer.from(`${keyId}:${secret}`).toString('base64'),
        },
        body: JSON.stringify({ amount: Math.round(amount * 100), currency: 'INR', receipt: `fp_${Date.now()}` }),
      });
      const j: any = await r.json();
      if (!r.ok) { res.status(502).json({ success: false, message: j?.error?.description || 'Gateway error' }); return; }
      orderId = j.id;
    }
    await redisClient.setex(`gw:${orderId}`, 3600, JSON.stringify({ userId: req.user!.userId, amount }));
    res.json({ success: true, data: { orderId, amount, mode: live ? 'razorpay' : 'sandbox', keyId: live ? keyId : null } });
  } catch (e) { next(e); }
});

router.post('/verify', async (req: IAuthRequest, res: Response, next: NextFunction) => {
  try {
    const { orderId, paymentId, signature } = req.body || {};
    const raw = orderId ? await redisClient.get(`gw:${orderId}`) : null;
    const order = raw ? JSON.parse(raw) : null;
    if (!order || order.userId !== req.user!.userId) {
      res.status(400).json({ success: false, message: 'Unknown or expired order' });
      return;
    }
    if (live) {
      const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
      const ok = typeof signature === 'string' && signature.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
      if (!ok) { res.status(400).json({ success: false, message: 'Payment signature mismatch' }); return; }
    }
    await redisClient.del(`gw:${orderId}`); // one-time use
    const txn = await walletService.deposit(req.user!.userId, {
      amount: order.amount,
      description: `${live ? 'Razorpay' : 'Sandbox'} payment ${paymentId || orderId}`,
    } as any);
    res.json({ success: true, message: 'Wallet funded', data: txn });
  } catch (e) { next(e); }
});

export default router;
