# 🚀 Guia de Início Rápido

## Instalação (primeira vez)

1. **Instalar todas as dependências:**
```powershell
# Na raiz do projeto
npm install
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

2. **Configurar variáveis de ambiente:**
```powershell
# Copiar arquivos de exemplo
cd backend
copy .env.example .env
cd ..\frontend
copy .env.example .env
cd ..
```

3. **IMPORTANTE**: Edite `backend\.env` e altere `JWT_SECRET` para uma chave segura em produção.

## Executar o Sistema

### Opção 1: Executar tudo de uma vez (recomendado para desenvolvimento)
```powershell
npm run dev
```

### Opção 2: Executar separadamente

**Terminal 1 - Backend:**
```powershell
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

## Acessar o Sistema

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

## Primeiro Acesso

1. Acesse http://localhost:5173
2. Clique em "Cadastre-se"
3. Crie sua conta com nome, email e senha
4. Faça login
5. Comece cadastrando clientes!

## Estrutura de Testes

### 1. Cadastrar Cliente
- Menu: "Clientes"
- Botão: "Novo Cliente"
- Preencha: Nome, CPF (11 dígitos), Telefone, Endereço

### 2. Criar Empréstimo
- Menu: "Empréstimos"
- Botão: "Novo Empréstimo"
- Selecione o cliente
- Preencha: Valor, Taxa de Juros (%), Número de Parcelas, Data

### 3. Gerenciar Parcelas
- Menu: "Parcelas"
- Visualize parcelas pendentes e atrasadas
- Clique em "Pagar" para registrar pagamento
- Selecione data do pagamento (multa calculada automaticamente se em atraso)

### 4. Visualizar Dashboard
- Menu: "Dashboard"
- Veja KPIs: Total emprestado, a receber, em atraso
- Gráfico de evolução mensal
- Próximos vencimentos

### 5. Relatórios
- Menu: "Relatórios"
- Inadimplência: parcelas atrasadas com detalhes

## Dicas

- **CPF**: Digite apenas números (11 dígitos)
- **Telefone**: Digite apenas números (10 ou 11 dígitos)
- **Taxa de Juros**: Use ponto como separador decimal (ex: 2.5)
- **Atraso**: Multa de 2% + juros de 0.033% ao dia são calculados automaticamente

## Troubleshooting

### Backend não inicia
```powershell
# Verifique se a porta 3000 está livre
netstat -ano | findstr :3000
```

### Frontend não conecta
- Confirme que o backend está rodando
- Verifique `frontend\.env` (deve ter `VITE_API_URL=http://localhost:3000`)

### Erro de instalação
```powershell
# Limpe caches e reinstale
npm cache clean --force
Remove-Item -Recurse -Force node_modules
npm install
```

## Build para Produção

```powershell
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm run preview
```

---

**Pronto para começar! 🎉**
