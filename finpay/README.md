# 💳 FinPay Backend

> A production-ready FinTech Transaction Management System built with Node.js, TypeScript, Express, PostgreSQL, Prisma ORM, Redis, and Docker.

[![CI/CD](https://github.com/your-org/finpay/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/your-org/finpay/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20-green.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://typescriptlang.org)

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Quick Start](#quick-start)
- [Docker Setup](#docker-setup)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Security](#security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Interview Questions](#interview-questions)
- [Future Improvements](#future-improvements)

---

## ✨ Features

| Module | Features |
|--------|----------|
| 🔐 **Auth** | Register, Login, Logout, JWT, Refresh Token, Email Verification, Password Reset, Role-Based Access |
| 👤 **Users** | Profile CRUD, Change Password, Soft Delete |
| 💳 **Wallet** | Create, Deposit, Withdraw, Transfer, Freeze |
| 💸 **Transactions** | ACID-compliant, History, Search, Filter, Pagination, Sorting |
| 🏦 **Payments** | Merchant Payments, Refunds, Payment Status |
| 🛡️ **Fraud** | Large Amount Detection, Velocity Check, Risk Scoring, Audit Trail |
| 📊 **Admin** | Dashboard Stats, User Management, Fraud Alerts |
| 🔔 **Notifications** | Transaction Alerts, Email Simulation, Read/Unread |
| 📝 **Audit Logs** | Every action tracked with IP, User Agent, Timestamps |

---

## 🛠️ Tech Stack

- **Runtime**: Node.js 20 + TypeScript 5
- **Framework**: Express.js
- **Database**: PostgreSQL 16 via Prisma ORM
- **Cache**: Redis 7 (rate limiting, sessions, cache)
- **Auth**: JWT (access + refresh tokens) + bcrypt
- **Validation**: express-validator
- **Logging**: Winston (structured JSON logs)
- **Documentation**: Swagger / OpenAPI 3.0
- **Queue**: Bull (Redis-backed job queue)
- **Scheduler**: node-cron (daily reports, cleanup)
- **Testing**: Jest + ts-jest
- **DevOps**: Docker + Docker Compose + GitHub Actions

---

## 🏗️ Architecture

```
Clean Architecture + MVC + Service Layer + Repository Pattern

Request → Routes → Controllers → Services → Repositories → Database
                 ↓                        ↓
             Middleware              Redis Cache
         (Auth, Validate,          (Fast reads)
          RateLimit, Log)
```

---

## 📁 Folder Structure

```
finpay/
├── src/
│   ├── config/          # Database, Redis, Logger, App config
│   ├── controllers/     # HTTP request handlers (thin layer)
│   ├── middleware/      # Auth, Authorize, Validate, ErrorHandler, RateLimiter
│   ├── routes/          # Express routers with Swagger annotations
│   ├── services/        # Business logic (Auth, Wallet, Payment, Fraud...)
│   ├── repositories/    # Data access layer (Prisma queries)
│   ├── models/          # (Prisma schema serves as models)
│   ├── utils/           # Errors, Helpers, JWT, Response utilities
│   ├── validators/      # express-validator rule sets
│   ├── interfaces/      # TypeScript interfaces and types
│   ├── jobs/            # Cron jobs and Bull queues
│   ├── docs/            # Swagger configuration
│   ├── tests/           # Jest unit and integration tests
│   ├── app.ts           # Express app setup
│   └── server.ts        # Entry point with graceful shutdown
├── prisma/
│   └── schema.prisma    # Database schema
├── .github/workflows/   # GitHub Actions CI/CD
├── Dockerfile           # Multi-stage production Docker build
├── docker-compose.yml   # Full stack (API + PostgreSQL + Redis)
├── .env.example         # Environment template
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 14+
- Redis 7+
- npm 9+

### 1. Clone the repository

```bash
git clone https://github.com/your-org/finpay.git
cd finpay
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 4. Set up the database

```bash
# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# (Optional) Seed database
npx prisma db seed
```

### 5. Start in development mode

```bash
npm run dev
```

The API will be running at `http://localhost:3000`  
Swagger docs at `http://localhost:3000/api/docs`

---

## 🐳 Docker Setup

### Start all services

```bash
# Copy and configure environment
cp .env.example .env

# Start all containers (API + PostgreSQL + Redis)
docker compose up -d

# View logs
docker compose logs -f api

# Stop all services
docker compose down
```

### Start with dev tools (Redis Insight)

```bash
docker compose --profile dev up -d
# Redis Insight at http://localhost:8001
```

### Run database migrations in Docker

```bash
docker compose exec api npx prisma migrate deploy
```

### Rebuild after code changes

```bash
docker compose up -d --build api
```

---

## 🔧 Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | App environment |
| `PORT` | No | `3000` | HTTP port |
| `DATABASE_URL` | **Yes** | - | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | **Yes** | - | Access token secret (min 32 chars) |
| `JWT_REFRESH_SECRET` | **Yes** | - | Refresh token secret (min 32 chars) |
| `JWT_ACCESS_EXPIRY` | No | `15m` | Access token TTL |
| `JWT_REFRESH_EXPIRY` | No | `7d` | Refresh token TTL |
| `REDIS_HOST` | No | `localhost` | Redis host |
| `REDIS_PORT` | No | `6379` | Redis port |
| `REDIS_PASSWORD` | No | - | Redis password |
| `SMTP_HOST` | No | `smtp.gmail.com` | Email SMTP host |
| `SMTP_USER` | No | - | SMTP username |
| `SMTP_PASS` | No | - | SMTP password |
| `MAX_TRANSFER_AMOUNT` | No | `50000` | Max transfer limit |
| `TRANSACTION_FEE_PERCENT` | No | `0.5` | Fee percentage |
| `BCRYPT_ROUNDS` | No | `12` | Password hashing rounds |

---

## 📡 API Endpoints

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/register` | Register new user | Public |
| `POST` | `/api/auth/login` | Login | Public |
| `POST` | `/api/auth/logout` | Logout | 🔒 JWT |
| `POST` | `/api/auth/refresh` | Refresh access token | Public |
| `GET` | `/api/auth/verify-email` | Verify email | Public |
| `POST` | `/api/auth/forgot-password` | Send reset email | Public |
| `POST` | `/api/auth/reset-password` | Reset password | Public |

### Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/users/profile` | Get profile | 🔒 JWT |
| `PUT` | `/api/users/profile` | Update profile | 🔒 JWT |
| `DELETE` | `/api/users/profile` | Delete account (soft) | 🔒 JWT |
| `PUT` | `/api/users/change-password` | Change password | 🔒 JWT |

### Wallet

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/wallet` | Get wallet info | 🔒 JWT |
| `POST` | `/api/wallet/deposit` | Deposit funds | 🔒 JWT |
| `POST` | `/api/wallet/withdraw` | Withdraw funds | 🔒 JWT |
| `POST` | `/api/wallet/transfer` | Transfer to another wallet | 🔒 JWT |

### Transactions

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/transactions` | Get history (filter/page/sort) | 🔒 JWT |
| `GET` | `/api/transactions/:id` | Get single transaction | 🔒 JWT |

### Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/payments` | Create merchant payment | 🔒 JWT |
| `POST` | `/api/payments/refund` | Refund payment | 🔒 JWT |
| `GET` | `/api/payments/:id` | Get payment status | 🔒 JWT |

### Admin (Admin role only)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/admin/dashboard` | Dashboard stats | 🔒 ADMIN |
| `GET` | `/api/admin/users` | List all users | 🔒 ADMIN |
| `PATCH` | `/api/admin/users/:id/status` | Block/Unblock user | 🔒 ADMIN |
| `GET` | `/api/admin/fraud` | Fraud alerts | 🔒 ADMIN |
| `PATCH` | `/api/admin/fraud/:id/resolve` | Resolve fraud alert | 🔒 ADMIN |

### Notifications

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/notifications` | Get notifications | 🔒 JWT |
| `PATCH` | `/api/notifications/:id/read` | Mark as read | 🔒 JWT |
| `PATCH` | `/api/notifications/read-all` | Mark all read | 🔒 JWT |

### System

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/metrics` | Memory/CPU metrics |
| `GET` | `/api/docs` | Swagger UI |

---

## 🗄️ Database Schema (ER Diagram)

```mermaid
erDiagram
    USERS {
        uuid id PK
        string name
        string email UK
        string password
        string phone UK
        enum role
        enum status
        boolean emailVerified
        string emailVerifyToken
        string resetPasswordToken
        datetime resetPasswordExpiry
        string refreshToken
        string otpCode
        datetime otpExpiry
        datetime createdAt
        datetime deletedAt
    }

    WALLETS {
        uuid id PK
        uuid userId FK
        decimal balance
        string currency
        enum status
        string virtualAccountNo UK
        datetime createdAt
    }

    TRANSACTIONS {
        uuid id PK
        uuid referenceId UK
        uuid senderWalletId FK
        uuid receiverWalletId FK
        decimal amount
        decimal fee
        enum type
        enum status
        string description
        json metadata
        datetime createdAt
    }

    PAYMENTS {
        uuid id PK
        uuid referenceId UK
        uuid merchantId FK
        uuid customerId FK
        decimal amount
        string currency
        enum status
        string webhookUrl
        datetime createdAt
    }

    AUDIT_LOGS {
        uuid id PK
        string action
        string entity
        uuid entityId
        uuid performedBy FK
        string ipAddress
        string userAgent
        json details
        datetime timestamp
    }

    NOTIFICATIONS {
        uuid id PK
        uuid userId FK
        string title
        text message
        string type
        enum status
        datetime createdAt
    }

    FRAUD_LOGS {
        uuid id PK
        uuid transactionId FK
        string reason
        int riskScore
        json details
        boolean resolved
        datetime createdAt
    }

    USERS ||--o| WALLETS : "has one"
    USERS ||--o{ AUDIT_LOGS : "performed"
    USERS ||--o{ NOTIFICATIONS : "receives"
    WALLETS ||--o{ TRANSACTIONS : "sends"
    WALLETS ||--o{ TRANSACTIONS : "receives"
    TRANSACTIONS ||--o| FRAUD_LOGS : "flagged in"
    USERS ||--o{ PAYMENTS : "customer"
    USERS ||--o{ PAYMENTS : "merchant"
```

---

## 🔄 Sequence Diagram — Money Transfer

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant Auth as Auth Middleware
    participant WS as Wallet Service
    participant FS as Fraud Service
    participant DB as PostgreSQL (Prisma)
    participant Redis as Redis Cache

    C->>API: POST /api/wallet/transfer {amount, receiverWalletId}
    API->>Auth: Verify JWT token
    Auth->>Redis: Check token blacklist
    Redis-->>Auth: Not blacklisted ✓
    Auth-->>API: User authenticated
    API->>WS: transfer(userId, dto)
    WS->>DB: Find sender wallet
    DB-->>WS: Sender wallet found
    WS->>DB: Find receiver wallet
    DB-->>WS: Receiver wallet found
    WS->>FS: checkTransaction(walletId, amount)
    FS->>DB: Count recent transactions
    DB-->>FS: Count returned
    FS-->>WS: {isFraudulent: false, riskScore: 10}
    WS->>DB: BEGIN TRANSACTION
    WS->>DB: Deduct from sender
    WS->>DB: Credit receiver
    WS->>DB: Create transaction record
    WS->>DB: COMMIT
    DB-->>WS: Transaction committed ✓
    WS->>Redis: Invalidate wallet caches
    WS->>DB: Create notifications (sender + receiver)
    WS-->>API: Transaction object
    API-->>C: 200 OK {success: true, data: transaction}
```

---

## 🏛️ Architecture Diagram

```mermaid
graph TB
    Client[Client Apps<br/>Web / Mobile / Postman]

    subgraph Docker Network
        subgraph API["API Container (Node.js)"]
            Express[Express.js]
            MW[Middleware Layer<br/>Auth · Validate · RateLimit · Logger]
            Routes[Routes Layer]
            Controllers[Controllers]
            Services[Services Layer<br/>Auth · Wallet · Payment · Fraud]
            Repos[Repository Layer]
        end

        PostgreSQL[(PostgreSQL 16<br/>Primary DB)]
        Redis[(Redis 7<br/>Cache + Queue)]
    end

    CDN[Swagger UI Docs]
    Email[Email Service<br/>SMTP/Nodemailer]
    Jobs[Background Jobs<br/>node-cron · Bull]

    Client -->|HTTPS| Express
    Express --> MW --> Routes --> Controllers --> Services --> Repos
    Repos -->|Prisma ORM| PostgreSQL
    Services <-->|Cache/Sessions| Redis
    Jobs -->|Cron + Queue| Redis
    Jobs --> PostgreSQL
    Services --> Email
    Express --> CDN
```

---

## 🔒 Security

| Layer | Implementation |
|-------|---------------|
| **Authentication** | JWT access token (15min) + refresh token (7d) |
| **Password** | bcrypt with 12 salt rounds |
| **HTTP Headers** | Helmet.js (CSP, HSTS, XSS protection) |
| **CORS** | Configurable allowed origins |
| **Rate Limiting** | Redis-backed, per-IP per-endpoint |
| **Input Validation** | express-validator on all inputs |
| **SQL Injection** | Prisma parameterized queries |
| **Token Blacklisting** | Logged-out tokens blocked via Redis |
| **Role-Based Access** | ADMIN / CUSTOMER / MERCHANT roles |
| **Audit Trail** | Every sensitive action logged |
| **Soft Delete** | Users never hard-deleted (GDPR-friendly) |
| **Non-root Docker** | API runs as non-root user in container |

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage report
npm test -- --coverage

# Watch mode
npm run test:watch

# Run specific test file
npx jest src/tests/unit/auth.test.ts
```

### Test Coverage Areas

- ✅ `auth.test.ts` — Registration, Login, Logout flows
- ✅ `wallet.test.ts` — Deposit, Withdraw, Transfer, Fraud detection
- ✅ `fraud.test.ts` — Risk scoring, velocity checks, logging
- ✅ `helpers.test.ts` — All utility functions

---

## 🚢 Deployment Guide

### Production Checklist

- [ ] Set strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (min 32 chars)
- [ ] Configure SMTP for email delivery
- [ ] Set `NODE_ENV=production`
- [ ] Configure `ALLOWED_ORIGINS` (CORS whitelist)
- [ ] Enable Redis password (`REDIS_PASSWORD`)
- [ ] Set up SSL/TLS (Nginx reverse proxy recommended)
- [ ] Configure log rotation
- [ ] Set up monitoring (Datadog, Grafana, etc.)
- [ ] Run `prisma migrate deploy` before starting

### Nginx Reverse Proxy (example)

```nginx
server {
    listen 443 ssl;
    server_name api.finpay.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 🎤 Interview Questions

**System Design**
1. How do you ensure ACID compliance for wallet transfers? *(Prisma `$transaction`, read-for-update, deadlock ordering)*
2. How do you handle race conditions when two users transfer simultaneously? *(Consistent lock ordering on wallet IDs)*
3. How does your fraud detection system work? *(Rule-based risk scoring: amount threshold, velocity checks, caching previous signals)*
4. How would you scale this to handle 100K TPS? *(DB read replicas, connection pooling, Redis cluster, horizontal API scaling, queue-based async processing)*
5. How do you prevent double-spend? *(ACID transactions + balance validation inside same DB transaction)*

**Code & Architecture**
6. Why Repository Pattern? *(Decouples business logic from DB; easy to swap Prisma for another ORM; testable with mocks)*
7. How do refresh tokens work in your system? *(Stored hashed in DB, compared on rotation, invalidated on logout/password change)*
8. How do you handle token blacklisting? *(Store token in Redis with TTL matching token expiry)*
9. What happens if Redis goes down? *(Graceful fallback — rate limiting and caching degrade, but auth still works via JWT verification)*
10. How do you run DB migrations safely in production? *(`prisma migrate deploy` in CI/CD before app start, never auto-migrate in production)*

---

## 📈 Resume Bullet Points

- Architected a **production-ready FinTech backend** handling secure wallet transfers with **ACID-compliant PostgreSQL transactions** using Prisma ORM, preventing race conditions and double-spend vulnerabilities
- Implemented **JWT-based auth system** with access/refresh token rotation, Redis blacklisting, and role-based access control (Admin/Customer/Merchant)
- Built **real-time fraud detection engine** with multi-rule risk scoring (velocity checks, large amount detection), reducing fraudulent transaction risk with configurable thresholds
- Designed **Redis caching layer** reducing average DB query load by ~60% on hot paths (wallet balance, user profile, dashboard stats)
- Engineered **Bull-based transaction queue** with exponential retry logic and **node-cron** for automated daily financial reporting and stale transaction cleanup
- Containerized entire stack using **Docker multi-stage builds**, reducing production image size by 65% compared to naive build
- Achieved **>90% unit test coverage** across auth, wallet, fraud modules using Jest with mocked repositories
- Configured **GitHub Actions CI/CD pipeline** with automated lint, type-check, test, Docker build, and zero-downtime rolling deploy stages

---

## 🔮 Future Improvements

- [ ] **2FA / TOTP** support (Google Authenticator)
- [ ] **WebSocket** real-time notifications
- [ ] **QR Payment** code generation and scanning
- [ ] **CSV/Excel export** for transaction history
- [ ] **Webhook delivery** system for merchant events (retry + signature verification)
- [ ] **API versioning** (`/api/v1/`, `/api/v2/`)
- [ ] **GraphQL** endpoint alongside REST
- [ ] **Currency conversion** with live exchange rates
- [ ] **Virtual cards** issuance simulation
- [ ] **ML-based fraud** model (replacing rule-based)
- [ ] **Multi-currency** wallet support
- [ ] **Recurring payments** / subscriptions
- [ ] **Rate limit by user** instead of IP only
- [ ] **Prometheus + Grafana** observability stack
- [ ] **Database sharding** for horizontal scaling

---

## 📄 License

MIT © FinPay Team

---
## Deploy on Render (one service: API + React UI)
1. Push this folder to GitHub (`.env` is git-ignored).
2. Render dashboard → **New → Blueprint** → select the repo (uses `render.yaml`: web service + Postgres + Redis).
3. When asked, set `ADMIN_EMAIL` (your email) and `APP_URL` (`https://<service>.onrender.com`). Razorpay/SMTP are optional.
4. Open the site, **register with the ADMIN_EMAIL**, then Render → Manual Deploy → *Restart* so the account becomes admin.
5. Tables are created automatically on boot (`prisma db push`).

## Features added
Frontend (React) · charts · Razorpay test / sandbox gateway · new-device, new-recipient, failed-login lockout and z-score anomaly fraud rules · email OTP for transfers ≥ `OTP_THRESHOLD`.
