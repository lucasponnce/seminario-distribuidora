FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
COPY prisma7.config.ts ./
RUN npm ci
RUN apk add --no-cache postgresql16-client

COPY . .

EXPOSE 3000

CMD ["npm", "run", "start:dev"]