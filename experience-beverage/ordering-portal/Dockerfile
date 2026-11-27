FROM node:22-alpine AS build
WORKDIR /app
COPY ordering-portal/package.json ordering-portal/package-lock.json ./
RUN npm ci
COPY ordering-portal/tsconfig.json ordering-portal/vite.config.ts ordering-portal/index.html ./
COPY ordering-portal/src ./src
RUN npm run build

FROM nginx:1.27-alpine
COPY ordering-portal/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
