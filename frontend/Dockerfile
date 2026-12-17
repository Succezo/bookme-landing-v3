# ============================================================
# BookMe Landing Platform — Frontend Dockerfile
# Multi-stage build: compile with Node, serve with nginx
# ============================================================

# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files first for layer caching
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .

# Build args for env vars baked at build time
ARG VITE_API_URL=
ARG VITE_CLARITY_PROJECT_ID=
ARG VITE_GA4_MEASUREMENT_ID=

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_CLARITY_PROJECT_ID=$VITE_CLARITY_PROJECT_ID
ENV VITE_GA4_MEASUREMENT_ID=$VITE_GA4_MEASUREMENT_ID

RUN npm run build

# Stage 2: Serve
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config (includes /api proxy to backend:3001)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
