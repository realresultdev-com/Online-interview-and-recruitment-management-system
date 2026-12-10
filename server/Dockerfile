FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

RUN mkdir -p uploads/resumes uploads/logos uploads/offers logs

EXPOSE 5000

CMD ["sh", "-c", "npx sequelize-cli db:migrate && node src/server.js"]
