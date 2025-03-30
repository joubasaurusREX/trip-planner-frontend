# Base image with Node.js
FROM node:18-alpine as build

# Set working directory
WORKDIR /app

# Copy package files
COPY ./Website/trip-planner-frontend/package*.json ./

# Install dependencies
RUN npm ci

# Copy project files
COPY ./Website/trip-planner-frontend/ ./

# Build the application
RUN npm run build

# Production environment
FROM nginx:alpine

# Copy built files to nginx
COPY --from=build /app/build /usr/share/nginx/html

# Copy nginx configuration
COPY ./nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]