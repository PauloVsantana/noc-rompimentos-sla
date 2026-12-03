# NOC · Rompimentos e SLA

![Capa do projeto](docs/capa.png)

Painel em **Next.js** que o NOC/N2 de um provedor de internet usa para acompanhar rompimentos de fibra e cumprimento de SLA das ordens de serviço (O.S.) do **IXC Provedor**.

> Roda sozinho em **modo demonstração**: sem banco configurado, todas as telas usam O.S. e incidentes fictícios.

## O que ele faz

| Aba | Para quê |
|---|---|
| **Incidentes ativos** | Cartões com contagem regressiva do prazo, clientes afetados, protocolo, mapa, print do Zabbix e status da O.S. no IXC (finaliza sozinho quando a O.S. fecha) |
| **Registrar** | Formulário de novo rompimento (equipamento, clientes, O.S., localização, links) |
| **Métricas** | Total de rompimentos e tempos por período |
| **SLA por assunto** | % dentro do prazo, tempo médio e pontuação por assunto; clique para ver as O.S. no prazo ou atrasadas |
| **Rankings** | Técnicos que mais fecharam O.S., assuntos mais abertos e O.S. abertas por operador |
| **O.S. atrasadas** | O.S. em aberto com agendamento vencido |
| **Rompimento de CTO** | Registro rápido de CTO, com cartão de confirmação quando a O.S. é finalizada |

## Como rodar

```bash
pnpm install
pnpm dev          # http://localhost:3000 em modo demonstração
```

Para usar com o IXC, copie `.env.example` para `.env.local` e preencha:

| Variável | Uso |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL do IXC. Use um usuário **somente leitura** |
| `DEMO_MODE=1` | Força o modo demonstração mesmo com banco configurado |
| `DELETE_PASSWORD` | Senha pedida para excluir um incidente; conferida no servidor. Vazia = exclusão desativada |
| `ALLOWED_DEV_ORIGINS` | IPs da rede local liberados no `pnpm dev`, separados por vírgula |

Os incidentes ficam em `data/incidents.json` (criado na primeira execução). `scripts/create-incidents-table.sql` traz o esquema para quem quiser migrar para MySQL.

## Detalhes técnicos

- Next.js 16 (App Router), React 19, Tailwind 4, componentes shadcn/ui, Recharts
- Rotas em `app/api/*` consultam `su_oss_chamado`, `su_oss_assunto` e `funcionarios` com **SQL parametrizado** (`mysql2/promise`)
- `lib/demo.ts` gera 900 O.S. determinísticas no mesmo formato das respostas reais, então o front não sabe se está no modo demo
- SLA conta só O.S. finalizadas e abertas antes das 22h, igual à regra usada na operação

## Autor

Paulo Vinicius Santana · Gerente de Suporte, NOC e N2 · MTCNA / MTCRE
[LinkedIn](https://www.linkedin.com/in/paulo-vinicius-santana)
