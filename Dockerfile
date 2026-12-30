# -------------------------------------------------------
# Stage 1: Install production dependencies cleanly
# -------------------------------------------------------
FROM node:20-alpine AS deps
WORKDIR /app

COPY app/package.json ./
RUN npm install --omit=dev --no-audit --no-fund

# -------------------------------------------------------
# Stage 2: Hardened non-root runtime image
# -------------------------------------------------------
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080

# Create dedicated non-root user & group
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=deps --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --chown=appuser:appgroup app/package.json ./package.json
COPY --chown=appuser:appgroup app/src ./src

USER appuser
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1

CMD ["node", "src/index.js"]
