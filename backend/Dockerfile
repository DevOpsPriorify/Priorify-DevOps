# Stage 1: Install production dependencies
FROM node:24.18.0-alpine3.24 AS dependencies

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev


# Stage 2: Production runtime
FROM node:24.18.0-alpine3.24 AS production

# Update Alpine security packages and npm dependencies
RUN apk upgrade --no-cache

ENV NODE_ENV=production

WORKDIR /app

# Copy dependencies
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules

# Copy application source
COPY --chown=node:node . .

# Run as non-root user
USER node

EXPOSE 5000

CMD ["npm", "start"]