# 💳 FinPay – Digital Wallet & FinTech Transaction Management System

**FinPay** is a full-stack digital wallet and payment management application designed to simulate real-world fintech operations. Users can create accounts, manage wallet balances, transfer money, track transactions, and monitor their financial activity through an interactive dashboard.

The platform incorporates security features such as JWT authentication, OTP verification for high-value transfers, fraud detection, transaction validation, and audit logging.

## ✨ Key Features

### 🔐 Authentication & Account Management
- User registration and login.
- JWT-based authentication with access and refresh tokens.
- Secure password hashing using bcrypt.
- Email verification and password reset workflows.
- Change password and update profile.
- Role-based access control.

### 💰 Digital Wallet
- Automatic wallet creation during registration.
- Add money through a sandbox payment gateway or Razorpay test mode.
- Withdraw funds from the wallet.
- Transfer money between FinPay users.
- Real-time wallet balance updates.
- Unique wallet identification.

### 💸 Transaction Management
- Complete transaction history.
- Track deposits, withdrawals, and transfers.
- Transaction status monitoring.
- Filter transactions by type and status.
- Export transaction history as CSV.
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
- Total balance and transaction summaries.
- Weekly spending and receiving insights.
- Transaction activity charts.
- Financial activity monitoring.

### 👨‍💼 Admin Dashboard
- View platform statistics.
- Manage registered users.
- Block and unblock user accounts.
- Monitor suspicious transactions.
- Review and resolve fraud alerts.

### 🔔 Notifications
- Transaction notifications.
- Read and unread notification tracking.
- Mark individual notifications as read.
- Mark all notifications as read.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Programming Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Caching | Redis |
| Authentication | JWT, bcrypt |
| Payment Integration | Razorpay Test Mode, Sandbox Gateway |
| Background Jobs | Bull, node-cron |
| Email | Nodemailer |
| API Documentation | Swagger / OpenAPI |
| Testing | Jest, ts-jest, Supertest |
| DevOps | Docker, Docker Compose |
| CI/CD | GitHub Actions |

---

## 🏗️ System Architecture

FinPay follows a layered backend architecture combining MVC, service and repository patterns.

```text
                  USER
                    |
                    v
             REACT FRONTEND
                    |
                    v
              EXPRESS API
                    |
          +---------+---------+
          |         |         |
          v         v         v
       ROUTES   MIDDLEWARE  VALIDATION
          |         |
          +---------+
                    |
                    v
               CONTROLLERS
                    |
                    v
                SERVICES
                    |
          +---------+---------+
          |                   |
          v                   v
      REPOSITORIES        REDIS
          |
          v
       PRISMA ORM
          |
          v
      POSTGRESQL
```

### Architecture Highlights
- **Controllers:** Handle incoming HTTP requests and responses.
- **Services:** Implement business logic for wallets, payments, authentication, and fraud detection.
- **Repositories:** Separate database operations from business logic.
- **Middleware:** Handle authentication, authorization, validation, rate limiting, and error handling.
- **Redis:** Supports caching, rate limiting, and background job processing.
- **Prisma:** Provides database access and schema management.

---

## 📁 Project Structure

```text
finpay/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── styles.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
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
│   │   └── unit/
│   ├── types/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
│
├── prisma/
│   └── schema.prisma
│
├── .github/
│   └── workflows/
│       └── ci-cd.yml
│
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── package.json
├── render.yaml
├── DEPLOY.md
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js 20+
- npm
- Docker Desktop
- Git

Docker Compose is the recommended way to start the complete application locally.

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/finpay.git

cd finpay
```

### 2. Start the application using Docker

```bash
docker compose up --build
```

This starts the application with:

- React frontend
- Node.js backend
- PostgreSQL database
- Redis service

### 3. Access the application

| Service | URL |
|---|---|
| FinPay Application | http://localhost:3000 |
| Backend API | http://localhost:3000/api |
| Swagger API Documentation | http://localhost:3000/api/docs |
| Health Check | http://localhost:3000/api/health |

### 4. Stop the application

```bash
docker compose down
```

To remove the database volume as well:

```bash
docker compose down -v
```

**Note:** Removing the volume deletes the locally persisted PostgreSQL data.

---

## ⚙️ Environment Configuration

The project includes an `.env.example` file.

For standalone backend development, create a `.env` file using the example configuration.

Important environment variables:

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
| `OTP_DEMO_MODE` | Enables demo OTP display |
| `ADMIN_EMAIL` | Email address to promote to ADMIN |
| `RAZORPAY_KEY_ID` | Razorpay test key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay test key secret |

Never commit actual credentials, API keys, or production secrets to GitHub.

---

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

For the complete API specification, visit:

`http://localhost:3000/api/docs`

---

## 🧪 Testing

FinPay uses Jest for backend unit testing.

Run tests:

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

Build the TypeScript backend:

```bash
npm run build
```

---

## 🚢 Deployment

FinPay supports deployment using Docker and Render.

The included `render.yaml` provides a Blueprint configuration for provisioning the application with PostgreSQL and Redis.

Deployment instructions are available in:

`DEPLOY.md`

The application can be deployed as a single service where the Express backend also serves the built React frontend.

**Payment note:** The default payment flow uses a simulated sandbox gateway. Razorpay integration is intended for test-mode checkout. This project is a demonstration application and is not a production banking or payment-processing platform.

---

## 🔮 Future Enhancements

- Real-time transaction updates using WebSockets.
- Advanced fraud detection using machine learning.
- Multi-currency wallet support.
- Enhanced financial analytics and reporting.
- Mobile application integration.
- Additional payment gateway integrations.

---

## 👨‍💻 Author

**Yuvanesh SV**

Computer Science & Engineering | Full-Stack Developer

- GitHub: https://github.com/yuvaneshsv77-eng
- LinkedIn: https://www.linkedin.com/in/yuvaneshviswanathan/

---

⭐ If you find this project interesting, consider giving the repository a star.

**FinPay – Making digital transactions simpler, smarter, and more secure.**
