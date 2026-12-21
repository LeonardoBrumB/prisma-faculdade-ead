# Prisma Faculdade de Design EAD

 version: [prisma-design-academy](https://github.com/LeonardoBrumB/prisma-design-academy) (live: https://prisma-design-academy.vercel.app)

Site institucional com portal de ensino a distância para uma faculdade de design fictícia. Projeto de portfólio (conceito, sem cliente real).

**Ao vivo:** https://prisma-faculdade.vercel.app

## O que tem
- Site institucional com pré-matrícula e alternância claro/escuro com revelação circular.
- Login único (e-mail e senha) que leva cada pessoa para a sua área: **aluno**, **professor** ou **gerência**.
- Aluno: assiste aulas, curte, avalia e comenta.
- Professor: cria, edita, publica e exclui as próprias aulas, e vê os comentários dos alunos.
- Gerência: gerencia usuários, cursos, aulas, comentários, pré-matrículas e acompanha o registro de segurança.
- Troca de senha em "Minha conta" e redefinição por código de 6 dígitos.

## Segurança
Senhas com scrypt e salt, sessões com token em hash e cookie HttpOnly/Secure/SameSite, validação de formulários no servidor, bloqueio de HTML e scripts em textos, verificação de permissão em cada página e ação, cabeçalhos de segurança (CSP, HSTS e outros) e registro de eventos suspeitos.

## Tecnologias
Next.js 16 (App Router, Server Actions), React, Tailwind CSS 4, Turso (libSQL).

## Rodar localmente
```bash
npm install
npm run dev
```
Sem variáveis de ambiente, usa um banco SQLite local em `data/`. Contas de demonstração (senha `demo1234`): `aluno@prisma.demo`, `professor@prisma.demo`, `gerencia@prisma.demo`.

## Variáveis de ambiente (produção)
`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` e `CRON_SECRET` (usada pelo reset diário em `/api/reset`). Opcionais para e-mail de redefinição: `RESEND_API_KEY` e `RESET_FROM`.

## Observações
Demonstração pública: os dados são reiniciados todos os dias. Instituição, cursos e pessoas são fictícios.
