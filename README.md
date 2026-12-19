# 💳 FinPay – Digital Wallet & FinTech Transaction Management System

FinPay is a full-stack digital wallet and payment management application that simulates real-world fintech operations. Users can create accounts, manage wallet balances, transfer funds, track transactions, and monitor financial activity through an interactive dashboard.

The application includes JWT authentication, OTP verification for high-value transfers, transaction validation, fraud detection, and audit logging.

> **Disclaimer:** FinPay is an educational demonstration project. Payment integrations use sandbox/test mode and do not process real financial transactions.

## ✨ Key Features

### 🔐 Authentication & Account Management
- User registration and login.
- JWT authentication with access and refresh tokens.
- Password hashing using bcrypt.
- Email verification and password reset workflows.
- Profile management and password updates.
- Role-based access control.

### 💰 Digital Wallet
- Automatic wallet creation during registration.
- Add money through a sandbox payment gateway.
- Withdraw funds from the wallet.
- Transfer money between FinPay users.
- Wallet balance management and transaction validation.
- Unique wallet identification.

### 💸 Transaction Management
- Transaction history and status tracking.
- Deposit, withdrawal, and transfer records.
- Transaction filtering by type and status.
- CSV transaction export.
- Unique transaction reference IDs.

### 🛡️ Fraud Detection & Security
- Transaction velocity monitoring.
- Risk scoring for suspicious activities.
- Large transaction monitoring.
- OTP verification for high-value transfers.
- Audit logs for sensitive operations.
- Rate limiting and request validation.
- Secure HTTP headers using Helmet.

### 📊 Dashboard & Analytics
- Interactive wallet dashboard.
- Balance and transaction summaries.
- Weekly spending and receiving insights.
- Transaction activity charts.

### 👨‍💼 Admin Dashboard
- Platform statistics.
- User management.
- Block and unblock user accounts.
- Suspicious transaction monitoring.
- Fraud alert management.

### 🔔 Notifications
- Transaction notifications.
- Read and unread notification tracking.
- Mark individual or all notifications as read.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Caching | Redis |
| Authentication | JWT, bcrypt |
| Payment Integration | Razorpay Test Mode, Sandbox Gateway |
| Background Jobs | Bull, node-cron |
| Email | Nodemailer |
| API Documentation | Swagger / OpenAPI |
| Testing | Jest, Supertest |
| DevOps | Docker, Docker Compose |
| CI/CD | GitHub Actions |

## 🏗️ System Architecture

FinPay follows a layered backend architecture using MVC, service, and repository patterns.

```text
                USER
                  |
                  v
            REACT FRONTEND
                  |
                  v
             EXPRESS API
                  |
          +-------+-------+
          |       |       |
        ROUTES MIDDLEWARE VALIDATION
          |       |
          +-------+
                  |
                  v
             CONTROLLERS
                  |
                  v
               SERVICES
                  |
          +-------+-------+
          |               |
     REPOSITORIES       REDIS
          |
          v
       PRISMA ORM
          |
          v
       POSTGRESQL
```

### Architecture Highlights
- **Controllers:** Handle incoming HTTP requests and responses.
- **Services:** Implement business logic for authentication, wallets, payments, and fraud detection.
- **Repositories:** Separate database operations from business logic.
- **Middleware:** Handle authentication, authorization, validation, rate limiting, and error handling.
- **Redis:** Supports caching and background job processing.
- **Prisma:** Provides database access and schema management.

## 📁 Project Structure

```text
finpay/
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       └── styles.css
├── src/
│   ├── config/
│   ├── controllers/
│   ├── interfaces/
│   ├── jobs/
│   ├── middleware/
│   ├── repositories/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── types/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
├── prisma/
│   └── schema.prisma
├── .github/
│   └── workflows/
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── package.json
├── render.yaml
├── DEPLOY.md
└── README.md
```

## 🚀 Getting Started

### Prerequisites

Install the following tools:

- Node.js 20+
- npm
- Git
- Docker Desktop

### 1. Clone the repository

```bash
git clone https://github.com/yuvaneshsv77-eng/Finpay-Website.git
cd Finpay-Website
```

### 2. Configure environment variables

Create a `.env` file using the provided example:

```bash
cp .env.example .env
```

Configure the required database, authentication, Redis, email, and payment gateway variables.

Never commit actual credentials, API keys, or production secrets to GitHub.

### 3. Start the application

Start the application using Docker Compose:

```bash
docker compose up --build
```

### 4. Access the application

| Service | URL |
|---|---|
| FinPay Application | http://localhost:3000 |
| Backend API | http://localhost:3000/api |
| Swagger API Documentation | http://localhost:3000/api/docs |
| Health Check | http://localhost:3000/api/health |

### 5. Stop the application

```bash
docker compose down
```

To remove containers and the locally persisted database volume:

```bash
docker compose down -v
```

**Note:** Removing the volume also deletes the local database data.

## ⚙️ Environment Configuration

The project includes an `.env.example` file.

Important environment variables include:

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | JWT access token secret |
| `JWT_REFRESH_SECRET` | JWT refresh token secret |
| `REDIS_URL` | Redis connection URL |
| `SMTP_HOST` | Email SMTP server |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `OTP_THRESHOLD` | Amount threshold for OTP verification |
| `RAZORPAY_KEY_ID` | Razorpay test key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay test key secret |

Use the actual variable names from `.env.example` when configuring the application.

## 📡 API Endpoints

Base URL: `/api`

| Module | Method | Endpoint | Description |
|---|---|---|---|
| Auth | POST | `/auth/register` | Register user |
| Auth | POST | `/auth/login` | Login |
| Auth | POST | `/auth/logout` | Logout |
| Auth | POST | `/auth/refresh` | Refresh token |
| Auth | POST | `/auth/forgot-password` | Request password reset |
| Auth | POST | `/auth/reset-password` | Reset password |
| Users | GET | `/users/profile` | Get profile |
| Users | PUT | `/users/profile` | Update profile |
| Wallet | GET | `/wallet` | Get wallet details |
| Wallet | POST | `/wallet/deposit` | Deposit funds |
| Wallet | POST | `/wallet/withdraw` | Withdraw funds |
| Wallet | POST | `/wallet/transfer` | Transfer funds |
| Transactions | GET | `/transactions` | Transaction history |
| Transactions | GET | `/transactions/:id` | Transaction details |
| Payments | POST | `/payments` | Create payment |
| Payments | POST | `/payments/refund` | Refund payment |
| Notifications | GET | `/notifications` | Get notifications |
| Admin | GET | `/admin/dashboard` | Admin statistics |
| Admin | GET | `/admin/users` | Manage users |
| Admin | GET | `/admin/fraud` | View fraud alerts |
| System | GET | `/health` | Health check |

For detailed API documentation, access Swagger UI after starting the application:

`http://localhost:3000/api/docs`

## 🧪 Testing

Run backend tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate a coverage report:

```bash
npm test -- --coverage
```

## 🚢 Deployment

FinPay supports deployment using Docker and Render.

The repository includes:
- `Dockerfile` for containerization.
- `docker-compose.yml` for local multi-service setup.
- `render.yaml` for Render Blueprint deployment.
- `DEPLOY.md` for deployment instructions.

Payment integrations are intended for sandbox/test usage. This project is not a production banking or payment-processing platform.

## 🔮 Future Enhancements

- Real-time transaction updates using WebSockets.
- Advanced fraud detection using machine learning.
- Multi-currency wallet support.
- Enhanced financial analytics and reporting.
- Mobile application integration.
- Additional payment gateway integrations.

## 👨‍💻 Author

**Yuvanesh SV**

Computer Science & Engineering | Full-Stack Developer

- GitHub: [yuvaneshsv77-eng](https://github.com/yuvaneshsv77-eng)
- LinkedIn: [Yuvanesh Viswanathan](https://www.linkedin.com/in/yuvaneshviswanathan/)

---

⭐ If you find this project interesting, consider giving the repository a star.

**FinPay – Making digital transactions simpler, smarter, and more secure.**