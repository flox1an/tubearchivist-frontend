FROM node:26.15.1-alpine AS build
WORKDIR /frontend
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig*.json ./
COPY public ./public
COPY src ./src
RUN npm run build:deploy

FROM nginx:alpine
ENV TA_BACKEND=http://tubearchivist:8000 \
    NGINX_ENVSUBST_FILTER=^TA_BACKEND$
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /frontend/dist /usr/share/nginx/html
EXPOSE 80
