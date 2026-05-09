# 🎯 Instalação e Execução Rápida

## Passo 1: Instalar Dependências

Execute os comandos na ordem:

```powershell
# Backend
cd backend
npm install

# Frontend
cd ..\frontend
npm install

# Voltar para raiz
cd ..
```

## Passo 2: Configurar Variáveis de Ambiente

```powershell
# Copiar arquivos .env (se não existirem)
cd backend
if (!(Test-Path .env)) { copy .env.example .env }

cd ..\frontend
if (!(Test-Path .env)) { copy .env.example .env }

cd ..
```

**IMPORTANTE**: Edite `backend\.env` e altere `JWT_SECRET` para uma chave forte em produção.

## Passo 3: Executar o Sistema

```powershell
# Instalar concurrently (apenas primeira vez)
npm install

# Executar backend e frontend juntos
npm run dev
```

**OU** executar separadamente em terminais diferentes:

```powershell
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Acessar

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

## Verificar Instalação

Execute o script de verificação:

```powershell
.\check-system.ps1
```

---

**Pronto! O sistema já deve estar funcionando.**
