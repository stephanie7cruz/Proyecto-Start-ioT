# startiot-web · Angular 20 SSR (Express) → Cloud Run
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /src/dist/start-io ./dist/start-io
USER node
EXPOSE 4000
CMD ["node", "dist/start-io/server/server.mjs"]
