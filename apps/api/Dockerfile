FROM node:24-bookworm-slim AS base

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
  openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/


# Build stage
FROM base AS build

RUN npm ci --workspace=apps/api --include-workspace-root

COPY apps/api ./apps/api

WORKDIR /app/apps/api

RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
  SHADOW_DATABASE_URL=postgresql://build:build@localhost:5432/shadow \
  npx prisma generate

RUN npm run build


# Runtime stage
FROM base AS runtime

RUN npm ci --omit=dev \
  --workspace=apps/api \
  --include-workspace-root

WORKDIR /app/apps/api

COPY --from=build --chown=node:node /app/apps/api/dist ./dist

ENV NODE_ENV=production
ENV PORT=3001

USER node

EXPOSE 3001

CMD ["node", "dist/main.js"]
