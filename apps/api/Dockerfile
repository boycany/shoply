# Build from the repository root, because the API uses packages/shared-types:
#   docker build -f apps/api/Dockerfile -t shoply-api .

FROM node:24-slim AS base
WORKDIR /app
# Only what decides which packages are installed. While these files stay the same, Docker reuses
# the installation of the previous build.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared-types/package.json packages/shared-types/

# Stage 1: every package, TypeScript included, to compile. Nothing of it is in the final image
# except what the next stage copies.
FROM base AS build
# --ignore-scripts: the root's scripts set up git hooks and build shared-types too early.
RUN npm ci --ignore-scripts -w api -w @shoply/shared-types
COPY packages/shared-types packages/shared-types
COPY apps/api apps/api
RUN npm run build -w @shoply/shared-types && npm run build -w api

# Stage 2: only what running needs.
FROM base AS runtime
ENV NODE_ENV=production
RUN npm ci --ignore-scripts --omit=dev -w api -w @shoply/shared-types && npm cache clean --force
COPY --from=build /app/packages/shared-types/dist packages/shared-types/dist
COPY --from=build /app/apps/api/dist apps/api/dist
# Not root: a break-in through the API could do less.
USER node
# node directly, not "npm run": npm would stand between Cloud Run and the app when it says stop.
CMD ["node", "apps/api/dist/main.js"]
