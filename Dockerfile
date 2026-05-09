FROM node:20-alpine

WORKDIR /app

# Copiar package.json de todos os diretórios
COPY package.json ./
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/

# Instalar dependências (incluindo devDependencies para build)
RUN cd backend && npm install
RUN cd frontend && npm install

# Copiar código fonte
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Build frontend
RUN cd frontend && npm run build

# Build backend
RUN cd backend && npm run build

# Criar diretório de dados
RUN mkdir -p /app/data

# Expor porta
EXPOSE 3000

# Variáveis de ambiente padrão
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_PATH=/app/data/emprestimos.db

# Iniciar
CMD ["node", "backend/dist/server.js"]
