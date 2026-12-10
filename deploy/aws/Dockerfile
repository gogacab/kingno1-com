FROM node:22-bookworm-slim AS build
WORKDIR /workspace
ENV PORT=21974 BASE_PATH=/
RUN corepack enable
RUN corepack prepare pnpm@10.26.1 --activate
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @workspace/api-server run build \
  && pnpm --filter @workspace/kingno1-taxi run build

FROM node:22-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /workspace/node_modules ./node_modules
COPY --from=build /workspace/artifacts/api-server/node_modules ./artifacts/api-server/node_modules
COPY --from=build /workspace/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=build /workspace/artifacts/kingno1-taxi/public ./artifacts/kingno1-taxi/public
USER node
EXPOSE 8080
CMD ["node", "--enable-source-maps", "artifacts/api-server/dist/index.mjs"]

FROM caddy:2-alpine AS web
COPY --from=build /workspace/artifacts/kingno1-taxi/dist/public /srv
COPY deploy/aws/Caddyfile /etc/caddy/Caddyfile
EXPOSE 80 443
