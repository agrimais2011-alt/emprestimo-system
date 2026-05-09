# 💰 Sistema de Gerenciamento de Empréstimos Pessoais

Sistema completo e moderno para gerenciar empréstimos pessoais entre pessoas físicas, com interface intuitiva em tema escuro e funcionalidades completas de controle financeiro.

## 🚀 Tecnologias

### Backend
- **Node.js** + **Express** + **TypeScript**
- **SQLite** (banco de dados local)
- **JWT** para autenticação
- **Zod** para validação de dados
- **bcryptjs** para hash de senhas

### Frontend
- **React 18** + **TypeScript**
- **Vite** (build tool)
- **Tailwind CSS** (estilização)
- **Zustand** (gerenciamento de estado)
- **React Router** (navegação)
- **Recharts** (gráficos)
- **Lucide React** (ícones)

## 📦 Instalação

### Pré-requisitos
- Node.js 18+ e npm instalados

### Passo 1: Instalar dependências

```bash
# Na raiz do projeto
npm install

# No backend
cd backend
npm install

# No frontend
cd ../frontend
npm install
```

### Passo 2: Configurar variáveis de ambiente

Copie os arquivos `.env.example` e renomeie para `.env`:

```bash
# Backend
cd backend
copy .env.example .env

# Frontend
cd ../frontend
copy .env.example .env
```

**IMPORTANTE**: Edite o arquivo `backend/.env` e altere a variável `JWT_SECRET` para uma chave secreta forte em produção.

## 🎯 Executar o Projeto

### Modo Desenvolvimento

**Opção 1: Executar backend e frontend juntos (na raiz)**
```bash
npm run dev
```

**Opção 2: Executar separadamente**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

O backend estará disponível em: `http://localhost:3000`  
O frontend estará disponível em: `http://localhost:5173`

### Build para Produção

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm run preview
```

## 📋 Funcionalidades

### 1. Autenticação
- ✅ Registro de usuário (dono do sistema)
- ✅ Login com email e senha
- ✅ Proteção de rotas com JWT

### 2. Dashboard
- ✅ Total emprestado
- ✅ Total a receber
- ✅ Valor em atraso
- ✅ Empréstimos e clientes ativos
- ✅ Próximos vencimentos
- ✅ Gráfico de evolução mensal (últimos 6 meses)

### 3. Gestão de Clientes
- ✅ Cadastrar cliente (nome, CPF, telefone, endereço, observações)
- ✅ Listar clientes
- ✅ Buscar por nome, CPF ou telefone
- ✅ Editar cliente
- ✅ Excluir cliente (se não tiver empréstimos vinculados)

### 4. Gestão de Empréstimos
- ✅ Criar empréstimo vinculado a cliente
- ✅ Definir valor principal, taxa de juros mensal (%), número de parcelas, data de início
- ✅ Geração automática de cronograma de parcelas
- ✅ Cálculo com juros simples
- ✅ Listar empréstimos
- ✅ Visualizar detalhes do empréstimo

### 5. Controle de Parcelas
- ✅ Listar parcelas (todas, pendentes, atrasadas, pagas)
- ✅ Marcar parcela como paga
- ✅ Calcular multa e juros de atraso automaticamente
- ✅ Atualização automática de status (pendente → atrasada)
- ✅ Detalhamento de valores

### 6. Relatórios
- ✅ Relatório de inadimplência
- ✅ Total de parcelas atrasadas
- ✅ Lista detalhada com dias de atraso e contato do cliente
- ✅ Histórico por cliente (disponível via API)
- ✅ Resumo mensal (disponível via API)

### 7. Interface
- ✅ Tema escuro moderno
- ✅ Design responsivo
- ✅ Navegação lateral intuitiva
- ✅ Validações em tempo real
- ✅ Feedback visual (loading, erros, sucesso)
- ✅ Cards, badges, tabelas e gráficos

## 🧮 Regras de Negócio

### Cálculo de Empréstimos
- **Juros simples**: `Juros Total = Principal × (Taxa/100) × Número de Parcelas`
- **Total do empréstimo**: `Principal + Juros Total`
- **Valor de cada parcela**: `Total / Número de Parcelas`

### Multa e Juros de Atraso
- **Multa fixa**: 2% do valor da parcela (configurável em `.env`)
- **Juros diários**: 0.033% ao dia (configurável em `.env`)
- **Fórmula**: `Valor Final = Valor Parcela + Multa + (Juros Diário × Dias em Atraso)`

### Status das Parcelas
- **Pendente**: Parcela não paga e dentro do prazo
- **Atrasada**: Parcela não paga e após a data de vencimento
- **Paga**: Parcela quitada

### Status dos Empréstimos
- **Ativo**: Possui parcelas pendentes ou atrasadas
- **Quitado**: Todas as parcelas foram pagas
- **Inadimplente**: Possui ao menos uma parcela atrasada

## 🗂️ Estrutura do Projeto

```
emprestimo-system/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   └── database.ts          # Conexão SQLite e schema
│   │   ├── lib/
│   │   │   └── config.ts            # Configurações
│   │   ├── middleware/
│   │   │   └── auth.ts              # Middleware JWT
│   │   ├── modules/
│   │   │   ├── auth/                # Registro e login
│   │   │   ├── clients/             # CRUD de clientes
│   │   │   ├── loans/               # CRUD de empréstimos
│   │   │   ├── installments/        # Controle de parcelas
│   │   │   └── reports/             # Relatórios e dashboard
│   │   ├── services/
│   │   │   ├── loan-schedule.service.ts      # Geração de cronograma
│   │   │   └── installment-penalty.service.ts # Cálculo de multa
│   │   ├── app.ts
│   │   └── server.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                  # Componentes base (Button, Input, Card, etc.)
│   │   │   ├── Layout.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   ├── ClientForm.tsx
│   │   │   ├── LoanForm.tsx
│   │   │   └── PaymentDialog.tsx
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── ClientsPage.tsx
│   │   │   ├── LoansPage.tsx
│   │   │   ├── InstallmentsPage.tsx
│   │   │   └── ReportsPage.tsx
│   │   ├── lib/
│   │   │   ├── api.ts               # Cliente HTTP
│   │   │   └── utils.ts             # Helpers (formatação, validação)
│   │   ├── stores/
│   │   │   └── auth.ts              # Estado global de autenticação
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
└── package.json
```

## 🔐 Segurança

- ✅ Senhas hasheadas com bcrypt
- ✅ Autenticação JWT
- ✅ Validação de payloads com Zod
- ✅ Proteção de rotas no frontend e backend
- ✅ CORS configurado
- ✅ SQL injection prevenido (prepared statements)

## 🧪 Testes

Para testar o sistema:

1. Acesse `http://localhost:5173`
2. Crie uma conta (primeira tela)
3. Cadastre alguns clientes
4. Crie empréstimos para os clientes
5. Visualize as parcelas geradas
6. Marque parcelas como pagas (com ou sem atraso)
7. Explore o dashboard e relatórios

## 🐛 Troubleshooting

### Backend não inicia
- Verifique se a porta 3000 está disponível
- Certifique-se de que o arquivo `.env` existe em `backend/`

### Frontend não conecta ao backend
- Confirme que o backend está rodando em `http://localhost:3000`
- Verifique o arquivo `frontend/.env` e a variável `VITE_API_URL`

### Erro de CORS
- Certifique-se de que o CORS está habilitado no backend (já configurado)

## 📝 Licença

Este projeto é fornecido como está, sem garantias.

## 🤝 Contribuições

Sistema desenvolvido para gerenciamento pessoal de empréstimos.

---

**Desenvolvido com ❤️ usando React + TypeScript + Node.js + SQLite**
