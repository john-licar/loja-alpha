FROM node:22-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# O Prisma precisa do OpenSSL
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG SITE_URL=http://localhost:3000
RUN SITE_URL="$SITE_URL" npm run build

ENV NODE_ENV=production
RUN mkdir -p data uploads && chown -R node:node data uploads .next
USER node
EXPOSE 3000

# Atualiza as tabelas do banco e liga a loja. Se a mudança for apagar dados, o Prisma para com erro.
CMD ["sh", "-c", "npx prisma db push --skip-generate && exec node node_modules/next/dist/bin/next start -p 3000"]
