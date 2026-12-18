# FinPay Backend Dockerfile
# Multi-stage build for production optimization

# ===== Stage 1: Dependencies =====
FROM node:20-alpine AS deps
WORKDIR /app

# Install build tools for native modules
RUN apk add --no-cache libc6-compat openssl python3 make g++
# Copy package files
COPY package*.json ./

# Install all dependencies (including dev for build)
RUN npm ci --legacy-peer-deps

# ===== Stage 2: Builder =====
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# ===== Stage 2b: Frontend build =====
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ===== Stage 3: Production Runner =====
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

# Security: Run as non-root user
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 finpay

# Set production environment
ENV NODE_ENV=production

# Copy only what we need for production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma
COPY --from=web /web/dist ./public

# Create logs directory
RUN mkdir -p logs && chown -R finpay:nodejs /app

# Switch to non-root user
USER finpay

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT:-3000}/api/health || exit 1

# Start the application
CMD ["sh", "-c", "npx prisma db push --skip-generate && node dist/server.js"]
