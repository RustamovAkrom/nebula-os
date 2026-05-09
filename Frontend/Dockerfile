# Multi-stage Dockerfile for React Frontend
# Stage 1: Build stage
FROM node:22-alpine as builder

WORKDIR /app

# Copy package files
COPY Frontend/package.json Frontend/package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY Frontend/ .

# Build the application
RUN npm run build

# Stage 2: Runtime stage (Nginx)
FROM nginx:alpine

# Copy Nginx configuration
COPY Frontend/nginx.conf /etc/nginx/nginx.conf
COPY Frontend/nginx-default.conf /etc/nginx/conf.d/default.conf

# Copy built application from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Create necessary directories
RUN mkdir -p /var/log/nginx

# Create a non-root user
RUN addgroup -g 101 -S nginx && adduser -S -D -H -u 101 -h /var/cache/nginx -s /sbin/nologin -G nginx -g nginx nginx || true

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
