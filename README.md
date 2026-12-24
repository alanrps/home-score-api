# HomeScore API — Fases 1, 2, 3, 4 e roadmap completo

Backend em NestJS + TypeORM + MySQL, cobrindo:

- **Fase 1:** cadastro/login, criação de household e convite de membros,
  tarefas simples com conclusão, e pontuação básica.
- **Fase 2:** tarefas recorrentes (diária/semanal), verificação automática
  de atraso com penalidade configurável por household, contestação e
  reversão de penalidades, e placares semanal/mensal/total. Também corrige
  a seção 5 do documento (concluída com atraso mas antes de expirar vale
  metade dos pontos base).
- **Fase 3:** pedidos de ajuda (abrir/aceitar, com bônus de 50% dos pontos
  para quem ajuda) e notificações in-app.
- **Fase 4:** relatório por morador, regras de pontuação/penalidade
  totalmente configuráveis por grupo (`GroupRules`, antes só `PenaltyRule`),
  exportação de dados pessoais (LGPD, art. 18), e PWA instalável no
  frontend.
- **Cômodos (extra, fora do roadmap original):** entidade `Room` cadastrada
  livremente por household (nome + emoji), ortogonal à `Task.category` —
  categoria é "que tipo de tarefa", cômodo é "onde". `Task.room` é opcional;
  apagar um cômodo não apaga as tarefas, só desvincula (`onDelete: SET NULL`).
- **Tarefas checklist (último item do roadmap original):** `Task.type` agora
  aceita `checklist` além de `simple`. Qualquer membro adiciona/marca/remove
  `ChecklistItem`s; concluir com itens pendentes vale pontos proporcionais
  ao que foi marcado (seção 5: "checklist parcial → pontos reduzidos,
  proporcional ao concluído"), combinando com a fração de atraso quando as
  duas coisas acontecem juntas.
- **Notificações push de verdade (Web Push API):** além da notificação
  in-app já existente, `NotificationsService` agora também envia um push
  real (`web-push` + chaves VAPID) para cada dispositivo inscrito do
  destinatário. Uma inscrição é por dispositivo/navegador (`PushSubscription`),
  não por household — o mesmo aparelho recebe push de todos os households do
  usuário. Falha de entrega (dispositivo offline, inscrição expirada) nunca
  derruba a notificação in-app, que já foi salva antes da tentativa de push.

## Setup local

```bash
# 1. Suba o MySQL local
docker compose up -d

# 2. Configure o .env
cp .env.example .env

# 3. Instale as dependências
npm install

# 4. Rode em modo dev (cria o schema automaticamente via synchronize)
npm run start:dev
```

A API sobe em `http://localhost:3001`.

**Notificações push:** o `.env` já vem com um par de chaves VAPID geradas
para este ambiente de desenvolvimento. Pra gerar as suas: `node -e
"console.log(require('web-push').generateVAPIDKeys())"`. Sem essas
variáveis configuradas, o `PushService` simplesmente não envia push (loga
um aviso uma vez e segue — a notificação in-app continua funcionando
normalmente).

## Endpoints

Auth:
- `POST /auth/register` — cria usuário, retorna `{ accessToken, user }`
- `POST /auth/login` — autentica, retorna `{ accessToken, user }`

Households:
- `POST /households` — cria um household (usuário vira `owner`)
- `GET /households` — lista os households do usuário autenticado
- `POST /households/join` — entra em um household via `inviteCode`
- `GET /households/:householdId` — detalhes do household (exige ser membro)
- `GET /households/:householdId/members` — lista membros
- `PATCH /households/:householdId` — renomeia `{ name }` (só o dono)
- `DELETE /households/:householdId/members/:userId` — sai da casa (o próprio) ou remove um membro (dono)
- `DELETE /households/:householdId` — apaga o household e tudo dele (só o dono)

Cômodos:
- `POST /households/:householdId/rooms` — cria cômodo `{ name, emoji? }`
- `GET /households/:householdId/rooms` — lista cômodos do household
- `DELETE /households/:householdId/rooms/:roomId` — remove o cômodo (tarefas
  ligadas a ele ficam com `room: null`, não são apagadas)

Tarefas:
- `POST /households/:householdId/tasks` — cria tarefa (suporta `type` —
  `simple`/`checklist`, padrão `simple` —, `recurrence`, `assignedUserId` e
  `roomId`, todos opcionais). Gera a 1ª ocorrência; uma checklist nasce sem itens.
- `GET /households/:householdId/tasks` — lista tarefas com cômodo, ocorrências e itens de checklist
- `PATCH /households/:householdId/tasks/:taskId` — edita título, categoria, pontos, recorrência, responsável, cômodo e prazo pendente (dono ou quem criou)
- `POST /households/:householdId/tasks/:taskId/complete` — marca a
  ocorrência pendente como concluída e gera pontuação (pontos cheios no
  prazo, fração se atrasada, fração adicional se checklist parcial — as
  duas frações se multiplicam; se havia um pedido de ajuda aceito para a
  ocorrência, dá bônus a quem ajudou)
- `POST /households/:householdId/tasks/:taskId/checklist-items` — adiciona item `{ text }` (só em tarefas `checklist`)
- `PATCH /households/:householdId/tasks/:taskId/checklist-items/:itemId` — marca/desmarca `{ checked: boolean }`
- `DELETE /households/:householdId/tasks/:taskId/checklist-items/:itemId` — remove o item

Pedidos de ajuda:
- `POST /households/:householdId/tasks/:taskId/help` — abre um pedido de
  ajuda para a ocorrência pendente da tarefa. Só antes do prazo; só o
  responsável pode pedir se a tarefa tiver `assignedUser`, senão qualquer
  membro pode
- `GET /households/:householdId/help-requests` — lista todos os pedidos do
  household (histórico completo, como o de pontuação)
- `POST /households/:householdId/help-requests/:helpRequestId/accept` —
  outro morador (não o solicitante) aceita ajudar

Notificações:
- `GET /households/:householdId/notifications` — notificações do usuário
  autenticado nesse household
- `PATCH /households/:householdId/notifications/:notificationId/read` —
  marca como lida (só o próprio destinatário)

Pontuação e regras do grupo:
- `GET /households/:householdId/score` — placares `{ weekly, monthly, total }`,
  agregados por household (calculados no fuso do household)
- `GET /households/:householdId/score/entries` — histórico completo e
  transparente de lançamentos (ganhos e penalidades)
- `POST /households/:householdId/score/:entryId/contest` — o próprio
  penalizado contesta um lançamento de penalidade aplicado
- `PATCH /households/:householdId/score/:entryId` — dono resolve uma
  contestação: `{ "decision": "revert" | "keep" }`
- `GET /households/:householdId/rules` — regras do grupo atuais (cria com
  valores padrão — 10 pts, 50%, 50% — se ainda não existirem)
- `PATCH /households/:householdId/rules` — dono ajusta, todos opcionais:
  `{ "penaltyPoints"?: number, "lateCompletionRatio"?: number, "helpBonusRatio"?: number }`
  (as duas frações vão de 0 a 1)

Relatórios:
- `GET /households/:householdId/members/:userId/report` — resumo agregado
  de um morador (pontos, tarefas no prazo/atrasadas/perdidas, ajudas dadas e
  recebidas, pontos por categoria). Qualquer membro pode ver o relatório de
  qualquer outro — transparência é um princípio central do produto (seção 1)

Exportação de dados (LGPD):
- `GET /users/me/export` — todos os dados pessoais do usuário autenticado
  (perfil, households, tarefas criadas/concluídas, lançamentos de pontuação,
  pedidos de ajuda, notificações), nunca dados de terceiros

Notificações push (Web Push API) — não são por household, são por usuário/dispositivo:
- `GET /push/vapid-public-key` — chave pública VAPID, usada pelo navegador para assinar a inscrição
- `POST /push/subscribe` — salva/atualiza a inscrição deste dispositivo `{ endpoint, keys: { p256dh, auth } }`
- `DELETE /push/subscribe` — remove a inscrição deste dispositivo `{ endpoint }`

Todas as rotas exceto `/auth/*` exigem `Authorization: Bearer <token>` e,
quando têm `:householdId`, validam que o usuário é membro daquele household
(`HouseholdMemberGuard`) — isolamento multi-tenant obrigatório (ver seção 9
do documento de concepção sobre LGPD). Rotas de configuração (regras do
grupo, resolver contestação) exigem também ser `owner` do household
(`HouseholdOwnerGuard`).

## Jobs agendados (Fase 2)

Em `src/scheduler/scheduler.service.ts`, via `@nestjs/schedule`:

- **A cada 5 minutos** — verifica ocorrências pendentes vencidas há mais de
  2h (margem de tolerância fixa para todo o sistema) e marca como `late`.
  Se a tarefa tem `assignedUser`, aplica a penalidade configurada do
  household. Tarefas sem responsável fixo (`assignmentType: free` sem
  atribuição) ficam marcadas como atrasadas, mas **sem** penalidade — não
  há um único responsável a penalizar (limitação conhecida, deixada em
  aberto no documento de concepção). Se havia um pedido de ajuda em aberto
  (ninguém aceitou) para a ocorrência, ele expira junto — sem penalidade
  extra por ninguém ter aceitado (seção 5).
- **A cada hora** — para tarefas com `recurrence` diária/semanal cuja
  última ocorrência já foi resolvida (feita ou atrasada) e não há nenhuma
  pendente, gera a próxima ocorrência avançando por múltiplos do intervalo
  a partir do último prazo (sem gerar backlog se o job ficar parado).

## Fora do escopo desta entrega (ver roadmap)

- **Notificações por e-mail** — só `in_app` e `push` (Web Push) estão
  implementados; `Notification.channel` já reserva o valor `email` para
  quando isso entrar em pauta.
- **Rotação automática de responsável** (`assignmentType: rotating`) — o
  enum existe, mas nada troca quem é o responsável a cada nova ocorrência
  recorrente. Lacuna conhecida, não uma decisão de escopo.
- **Divisão de pontos entre requisitante e ajudante** — a seção 5 do
  documento cita "dividir os pontos ou gerar bônus" como alternativas; foi
  implementado o bônus (fração configurável dos pontos base para quem
  ajuda, além dos pontos cheios de quem concluiu), não a divisão.
- **Exclusão de conta (LGPD, art. 18)** — só a exportação foi implementada.
  Apagar de fato um usuário exige decidir o que fazer com o histórico
  compartilhado do household (`ScoreEntry.user` está com `onDelete: CASCADE`,
  o que apagaria lançamentos que outros moradores também enxergam) e com a
  transferência de posse caso o usuário seja o único `owner` de algum
  household — isso precisa de um desenho próprio, não uma exclusão direta.

## Nota técnica: fuso horário no MySQL

A conexão usa `timezone: 'Z'` (ver `app.module.ts` e `config/data-source.ts`).
Sem isso, o driver `mysql2` grava/lê colunas `datetime` usando o fuso local
do processo Node em vez de UTC, deslocando `dueAt`/`createdAt` e quebrando a
checagem de atraso — foi um bug real encontrado ao testar a Fase 2. Os
placares semanal/mensal continuam calculando os limites do período no fuso
do household (`timezone`), via `luxon`, só o armazenamento é sempre UTC.

## Migrations

Em produção, desligue `DB_SYNCHRONIZE` e use migrations:

```bash
npm run migration:generate -- src/migrations/Init
npm run migration:run
```
