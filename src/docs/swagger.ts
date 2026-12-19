/**
 * Swagger / OpenAPI Documentation Configuration
 */

import swaggerJSDoc from 'swagger-jsdoc';
import { config } from '../config';

const options: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'FinPay API',
      version: '1.0.0',
      description: `
# FinPay — Production-Ready FinTech Transaction Management System

A secure backend API for managing:
- 👤 **Users** with role-based access (Admin, Customer, Merchant)
- 💳 **Wallets** with deposit, withdraw, and transfer
- 💸 **Transactions** with full audit trail
- 🏦 **Payments** with merchant support and refunds
- 🔍 **Fraud Detection** with risk scoring
- 📊 **Admin Dashboard** with real-time stats
- 🔔 **Notifications** for transaction events

## Authentication
All protected routes require a **Bearer JWT token** in the Authorization header.

\`\`\`
Authorization: Bearer <your-access-token>
\`\`\`

## Rate Limiting
- General API: 100 requests / 15 min
- Auth endpoints: 10 requests / 15 min
- Transactions: 10 requests / 1 min
      `,
      contact: {
        name: 'FinPay Support',
        email: 'support@finpay.com',
      },
      license: {
        name: 'MIT',
      },
    },
    servers: [
      {
        url: `${config.app.url}/api`,
        description: config.app.isDev ? 'Development Server' : 'Production Server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        // User schemas
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string', example: '+12345678901' },
            role: { type: 'string', enum: ['ADMIN', 'CUSTOMER', 'MERCHANT'] },
            status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'BLOCKED'] },
            emailVerified: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        // Wallet schemas
        Wallet: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            userId: { type: 'string', format: 'uuid' },
            balance: { type: 'number', example: 1500.00 },
            currency: { type: 'string', example: 'USD' },
            status: { type: 'string', enum: ['ACTIVE', 'FROZEN', 'CLOSED'] },
            virtualAccountNo: { type: 'string', example: 'FP123456789012' },
          },
        },
        // Transaction schemas
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            referenceId: { type: 'string' },
            senderWalletId: { type: 'string', format: 'uuid' },
            receiverWalletId: { type: 'string', format: 'uuid' },
            amount: { type: 'number', example: 250.00 },
            fee: { type: 'number', example: 1.25 },
            type: {
              type: 'string',
              enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'PAYMENT', 'REFUND'],
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'COMPLETED', 'FAILED', 'REVERSED', 'CANCELLED'],
            },
            description: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        // API Response wrapper
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        // Error response
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            error: { type: 'string' },
          },
        },
        // Pagination
        Pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            totalPages: { type: 'integer' },
            hasNext: { type: 'boolean' },
            hasPrev: { type: 'boolean' },
          },
        },
        // Dashboard stats
        DashboardStats: {
          type: 'object',
          properties: {
            totalUsers: { type: 'integer', example: 1250 },
            totalRevenue: { type: 'number', example: 98500.75 },
            todayTransactions: { type: 'integer', example: 342 },
            failedTransactions: { type: 'integer', example: 12 },
            blockedAccounts: { type: 'integer', example: 5 },
            totalWallets: { type: 'integer', example: 1240 },
            pendingTransactions: { type: 'integer', example: 8 },
            fraudAlerts: { type: 'integer', example: 3 },
          },
        },
      },
      responses: {
        Unauthorized: {
          description: 'Authentication required',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: { success: false, message: 'Authentication required', error: 'AuthenticationError' },
            },
          },
        },
        Forbidden: {
          description: 'Insufficient permissions',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        TooManyRequests: {
          description: 'Rate limit exceeded',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Authentication and authorization' },
      { name: 'Users', description: 'User profile management' },
      { name: 'Wallet', description: 'Wallet operations - deposit, withdraw, transfer' },
      { name: 'Transactions', description: 'Transaction history and details' },
      { name: 'Payments', description: 'Merchant payments and refunds' },
      { name: 'Admin', description: 'Admin-only dashboard and management' },
      { name: 'Notifications', description: 'User notifications' },
    ],
  },
  apis: ['./src/routes/*.ts', './src/controllers/*.ts'],
};

export const swaggerSpec = swaggerJSDoc(options);
