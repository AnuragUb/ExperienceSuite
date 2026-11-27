FROM node:22-alpine AS build
WORKDIR /app
COPY receiving-portal/package.json receiving-portal/package-lock.json ./
RUN npm ci
COPY receiving-portal/tsconfig.json receiving-portal/vite.config.ts receiving-portal/index.html ./
COPY receiving-portal/src ./src
RUN npm run build

FROM nginx:1.27-alpine
COPY receiving-portal/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
