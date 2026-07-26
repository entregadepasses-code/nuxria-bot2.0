# Nuxria — Deploy

## Requisitos
- Node.js 20 ou superior
- pnpm 10

## Instalação
```bash
corepack enable
pnpm install --frozen-lockfile
```

## Inicialização
```bash
pnpm start
```

## Porta
A aplicação usa `PORT`; o padrão é `3000`.

## Variáveis de ambiente
- `TOKEN` (obrigatória): token do bot Discord.
- `CLIENT_ID` (obrigatória): ID da aplicação Discord.
- `PORT` (opcional): porta HTTP, padrão `3000`.

As dependências `discord.js`, `express` e `ejs` são instaladas automaticamente pelo pnpm.
