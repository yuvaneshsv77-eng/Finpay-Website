/**
 * Authentication Service Unit Tests
 */

import { AuthService } from '../../services/auth.service';
import { UserRepository } from '../../repositories/user.repository';
import { WalletRepository } from '../../repositories/wallet.repository';
import { AuditRepository } from '../../repositories/audit.repository';
import { emailService } from '../../services/email.service';
import { hashPassword, comparePassword } from '../../utils/helpers';
import { ConflictError, AuthenticationError } from '../../utils/errors';

// Mock all external dependencies
jest.mock('../../repositories/user.repository');
jest.mock('../../repositories/wallet.repository');
jest.mock('../../repositories/audit.repository');
jest.mock('../../services/email.service');
jest.mock('../../config/redis', () => ({
  cache: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn().mockResolvedValue(false),
  },
  CacheKeys: {
    user: (id: string) => `user:${id}`,
    blacklist: (token: string) => `blacklist:${token}`,
  },
  CacheTTL: { MEDIUM: 300, LONG: 3600 },
}));

const mockUser = {
  id: 'user-uuid-123',
  name: 'John Doe',
  email: 'john@example.com',
  password: '$2b$12$hashedpassword',
  phone: '+12345678901',
  role: 'CUSTOMER' as const,
  status: 'ACTIVE' as const,
  emailVerified: false,
  refreshToken: null,
  emailVerifyToken: 'verify-token-abc',
  resetPasswordToken: null,
  resetPasswordExpiry: null,
  otpCode: null,
  otpExpiry: null,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const MockUserRepo = UserRepository as jest.MockedClass<typeof UserRepository>;
const MockWalletRepo = WalletRepository as jest.MockedClass<typeof WalletRepository>;
const MockAuditRepo = AuditRepository as jest.MockedClass<typeof AuditRepository>;
const mockEmailService = emailService as jest.Mocked<typeof emailService>;

describe('AuthService', () => {
  let authService: AuthService;
  let userRepoInstance: jest.Mocked<UserRepository>;
  let walletRepoInstance: jest.Mocked<WalletRepository>;
  let auditRepoInstance: jest.Mocked<AuditRepository>;

  beforeEach(() => {
    jest.clearAllMocks();

    userRepoInstance = {
      findByEmail: jest.fn(),
      findByPhone: jest.fn(),
      findById: jest.fn(),
      findByEmailVerifyToken: jest.fn(),
      findByResetToken: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      findAll: jest.fn(),
      countByStatus: jest.fn(),
      countTotal: jest.fn(),
    } as any;

    walletRepoInstance = {
      create: jest.fn(),
      findByUserId: jest.fn(),
    } as any;

    auditRepoInstance = {
      create: jest.fn(),
    } as any;

    MockUserRepo.mockImplementation(() => userRepoInstance);
    MockWalletRepo.mockImplementation(() => walletRepoInstance);
    MockAuditRepo.mockImplementation(() => auditRepoInstance);

    (mockEmailService as any).sendVerificationEmail = jest.fn().mockResolvedValue(undefined);

    authService = new AuthService();
  });

  // ===== REGISTER TESTS =====
  describe('register()', () => {
    const registerDto = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'Password@123',
      phone: '+12345678901',
    };

    it('should register a new user successfully', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(null);
      userRepoInstance.findByPhone.mockResolvedValue(null);
      userRepoInstance.create.mockResolvedValue(mockUser);
      walletRepoInstance.create.mockResolvedValue({} as any);
      userRepoInstance.update.mockResolvedValue(mockUser);
      auditRepoInstance.create.mockResolvedValue({} as any);

      const result = await authService.register(registerDto);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('tokens');
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
      expect(userRepoInstance.findByEmail).toHaveBeenCalledWith(registerDto.email);
      expect(walletRepoInstance.create).toHaveBeenCalled();
    });

    it('should throw ConflictError if email already exists', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(mockUser);

      await expect(authService.register(registerDto)).rejects.toThrow(ConflictError);
      await expect(authService.register(registerDto)).rejects.toThrow(
        'An account with this email already exists'
      );
    });

    it('should throw ConflictError if phone already exists', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(null);
      userRepoInstance.findByPhone.mockResolvedValue(mockUser);

      await expect(authService.register(registerDto)).rejects.toThrow(ConflictError);
    });

    it('should send verification email on register', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(null);
      userRepoInstance.findByPhone.mockResolvedValue(null);
      userRepoInstance.create.mockResolvedValue(mockUser);
      walletRepoInstance.create.mockResolvedValue({} as any);
      userRepoInstance.update.mockResolvedValue(mockUser);
      auditRepoInstance.create.mockResolvedValue({} as any);

      await authService.register(registerDto);

      expect(mockEmailService.sendVerificationEmail).toHaveBeenCalled();
    });
  });

  // ===== LOGIN TESTS =====
  describe('login()', () => {
    it('should login successfully with valid credentials', async () => {
      const hashedPassword = await hashPassword('Password@123');
      const userWithHash = { ...mockUser, password: hashedPassword };

      userRepoInstance.findByEmail.mockResolvedValue(userWithHash);
      userRepoInstance.update.mockResolvedValue(userWithHash);
      auditRepoInstance.create.mockResolvedValue({} as any);

      const result = await authService.login({ email: 'john@example.com', password: 'Password@123' });

      expect(result).toHaveProperty('tokens');
      expect(result.user.email).toBe('john@example.com');
    });

    it('should throw AuthenticationError for non-existent email', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'notfound@example.com', password: 'Password@123' })
      ).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for wrong password', async () => {
      userRepoInstance.findByEmail.mockResolvedValue(mockUser); // Has hashed password

      await expect(
        authService.login({ email: 'john@example.com', password: 'WrongPassword@1' })
      ).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for blocked user', async () => {
      userRepoInstance.findByEmail.mockResolvedValue({
        ...mockUser,
        status: 'BLOCKED' as const,
      });

      await expect(
        authService.login({ email: 'john@example.com', password: 'Password@123' })
      ).rejects.toThrow(AuthenticationError);
    });
  });

  // ===== LOGOUT TESTS =====
  describe('logout()', () => {
    it('should logout and clear refresh token', async () => {
      userRepoInstance.update.mockResolvedValue(mockUser);
      auditRepoInstance.create.mockResolvedValue({} as any);

      await expect(
        authService.logout('user-uuid-123', 'some-access-token')
      ).resolves.not.toThrow();

      expect(userRepoInstance.update).toHaveBeenCalledWith('user-uuid-123', {
        refreshToken: null,
      });
    });
  });
});
