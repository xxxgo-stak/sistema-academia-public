# Sistema Academia

Sistema desktop para gerenciamento de academias. Controle de alunos, financeiro e fichas de treino.

## Stack

- **Electron** - Aplicacao desktop multiplataforma
- **React + TypeScript** - Interface do usuario
- **Vite** - Build tool rapido para desenvolvimento
- **Tailwind CSS** - Estilizacao utilitaria
- **Prisma + SQLite** - Banco de dados local embutido
- **shadcn/ui** - Componentes de interface acessiveis

## Seguranca

- Dados pessoais criptografados com AES-256-GCM no banco de dados
- Senhas armazenadas com hash bcrypt (custo 12)
- Autenticacao via JWT com token armazenado apenas no backend
- Context isolation e sandbox habilitados no Electron
- Content Security Policy restritivo
- Frontend isolado sem acesso a Node.js ou sistema de arquivos
- Toda comunicacao via IPC com validacao Zod

## Funcionalidades

- **Dashboard** - Metricas de alunos, receita mensal, alertas de inadimplencia
- **Alunos** - Cadastro completo com busca, filtros e associacao de planos
- **Financeiro** - Controle de pagamentos, deteccao automatica de inadimplencia
- **Exercicios** - Catalogo de exercicios por grupo muscular
- **Treinos** - Montador de fichas de treino com atribuicao a alunos

## Como Rodar

```bash
# Instalar dependencias
npm install

# Gerar cliente Prisma e criar banco de dados
npx prisma generate
npx prisma db push

# Popular banco com dados iniciais (admin + planos + exercicios)
npm run prisma:seed

# Rodar em modo desenvolvimento
npm run dev
```

## Login Padrao

- **Email:** admin@academia.com
- **Senha:** admin123

## Como Gerar o Instalador

```bash
# Gerar o setup.exe para Windows
npm run build
```

O instalador sera gerado na pasta `dist/`.

## Estrutura do Projeto

```
src/
  main/        # Backend (processo principal Electron)
  preload/     # Ponte de seguranca (contextBridge)
  renderer/    # Frontend (React)
prisma/        # Schema e seed do banco de dados
```
