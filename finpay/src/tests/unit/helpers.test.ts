/**
 * Helper Utilities Unit Tests
 */

import {
  hashPassword,
  comparePassword,
  generateOTP,
  generateSecureToken,
  generateVirtualAccountNumber,
  generateReferenceId,
  calculateFee,
  formatCurrency,
  maskEmail,
  maskPhone,
  isTokenExpired,
  addMinutes,
  addDays,
  sanitizeUser,
} from '../../utils/helpers';

describe('Helper Utilities', () => {
  // ===== PASSWORD UTILS =====
  describe('hashPassword()', () => {
    it('should hash a password', async () => {
      const plain = 'Password@123';
      const hashed = await hashPassword(plain);

      expect(hashed).not.toBe(plain);
      expect(hashed).toMatch(/^\$2[ab]\$\d+\$/);
    });

    it('should generate unique hashes for the same password', async () => {
      const hash1 = await hashPassword('Password@123');
      const hash2 = await hashPassword('Password@123');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('comparePassword()', () => {
    it('should return true for matching passwords', async () => {
      const plain = 'Password@123';
      const hash = await hashPassword(plain);
      const result = await comparePassword(plain, hash);
      expect(result).toBe(true);
    });

    it('should return false for wrong password', async () => {
      const hash = await hashPassword('Password@123');
      const result = await comparePassword('WrongPassword@1', hash);
      expect(result).toBe(false);
    });
  });

  // ===== TOKEN UTILS =====
  describe('generateOTP()', () => {
    it('should generate a 6-digit OTP by default', () => {
      const otp = generateOTP();
      expect(otp).toMatch(/^\d{6}$/);
    });

    it('should generate OTP of specified length', () => {
      const otp = generateOTP(4);
      expect(otp).toHaveLength(4);
      expect(otp).toMatch(/^\d{4}$/);
    });
  });

  describe('generateSecureToken()', () => {
    it('should generate a 64-character hex token', () => {
      const token = generateSecureToken();
      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[a-f0-9]{64}$/);
    });

    it('should generate unique tokens', () => {
      const t1 = generateSecureToken();
      const t2 = generateSecureToken();
      expect(t1).not.toBe(t2);
    });
  });

  // ===== ACCOUNT NUMBER UTILS =====
  describe('generateVirtualAccountNumber()', () => {
    it('should start with FP prefix', () => {
      const account = generateVirtualAccountNumber();
      expect(account).toMatch(/^FP/);
    });

    it('should generate unique account numbers', () => {
      const a1 = generateVirtualAccountNumber();
      const a2 = generateVirtualAccountNumber();
      expect(a1).not.toBe(a2);
    });
  });

  describe('generateReferenceId()', () => {
    it('should start with TXN prefix', () => {
      const ref = generateReferenceId();
      expect(ref).toMatch(/^TXN-/);
    });

    it('should be unique', () => {
      const r1 = generateReferenceId();
      const r2 = generateReferenceId();
      expect(r1).not.toBe(r2);
    });
  });

  // ===== FINANCIAL UTILS =====
  describe('calculateFee()', () => {
    it('should calculate 0.5% fee correctly', () => {
      expect(calculateFee(100)).toBe(0.5);
      expect(calculateFee(1000)).toBe(5);
      expect(calculateFee(250)).toBe(1.25);
    });

    it('should round fee to 2 decimal places', () => {
      const fee = calculateFee(333);
      expect(fee.toString()).toMatch(/^\d+(\.\d{1,2})?$/);
    });
  });

  describe('formatCurrency()', () => {
    it('should format USD currency correctly', () => {
      const result = formatCurrency(1500, 'USD');
      expect(result).toContain('1,500');
    });
  });

  // ===== MASKING UTILS =====
  describe('maskEmail()', () => {
    it('should mask email address', () => {
      const masked = maskEmail('john@example.com');
      expect(masked).toContain('***');
      expect(masked).toContain('@example.com');
      expect(masked).not.toBe('john@example.com');
    });
  });

  describe('maskPhone()', () => {
    it('should mask phone number', () => {
      const masked = maskPhone('+12345678901');
      expect(masked).toContain('***');
    });
  });

  // ===== DATE UTILS =====
  describe('isTokenExpired()', () => {
    it('should return true for past dates', () => {
      const past = new Date(Date.now() - 1000);
      expect(isTokenExpired(past)).toBe(true);
    });

    it('should return false for future dates', () => {
      const future = new Date(Date.now() + 1000);
      expect(isTokenExpired(future)).toBe(false);
    });
  });

  describe('addMinutes()', () => {
    it('should add minutes to a date', () => {
      const now = new Date();
      const result = addMinutes(now, 30);
      expect(result.getTime()).toBeGreaterThan(now.getTime());
      expect(result.getTime() - now.getTime()).toBeCloseTo(30 * 60 * 1000, -2);
    });
  });

  describe('addDays()', () => {
    it('should add days to a date', () => {
      const now = new Date();
      const result = addDays(now, 7);
      expect(result.getTime() - now.getTime()).toBeCloseTo(7 * 24 * 60 * 60 * 1000, -3);
    });
  });

  // ===== SANITIZE UTILS =====
  describe('sanitizeUser()', () => {
    it('should remove sensitive fields from user object', () => {
      const user = {
        id: 'user-1',
        name: 'John',
        email: 'john@example.com',
        password: 'hashedpassword',
        refreshToken: 'some-token',
        emailVerifyToken: 'verify-token',
        resetPasswordToken: 'reset-token',
        resetPasswordExpiry: new Date(),
        otpCode: '123456',
        otpExpiry: new Date(),
      };

      const sanitized = sanitizeUser(user as any);

      expect(sanitized).not.toHaveProperty('password');
      expect(sanitized).not.toHaveProperty('refreshToken');
      expect(sanitized).not.toHaveProperty('emailVerifyToken');
      expect(sanitized).not.toHaveProperty('resetPasswordToken');
      expect(sanitized).not.toHaveProperty('otpCode');
      expect(sanitized.id).toBe('user-1');
      expect(sanitized.email).toBe('john@example.com');
    });
  });
});
