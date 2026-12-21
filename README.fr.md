[English](./README.md) | **Français**

# @raiton/kit-helpdesk — Kit support

> Tickets, horloges SLA, base de connaissances, réponses types, CSAT et ingestion omnicanale.

**Famille** : Domain Kits  
**Framework cible** : Raiton `6.22.0-beta.48`  
**Version du paquet** : `0.1.0-beta.1`

## Démarrage rapide

```bash
bun add @raiton/kit-helpdesk
bunx raiton kit-helpdesk init --capabilities tickets,sla,knowledge-base,canned-responses,csat,omnichannel --orm drizzle
export HELPDESK_SIGNING_KEY="change-me"
export HELPDESK_ENCRYPTION_KEY="change-me"
bunx raiton kit-helpdesk doctor --json
```

```ts
import {
  KitHelpdeskRuntime,
  MemoryKitHelpdeskAdapter,
  createKitHelpdeskKernel,
} from "@raiton/kit-helpdesk"

const kernel = createKitHelpdeskKernel(
  {capabilities: ["tickets", "sla", "knowledge-base", "canned-responses", "csat", "omnichannel"]},
  {adapter: new MemoryKitHelpdeskAdapter()},
)
KitHelpdeskRuntime.use(kernel)

const agent = {actorId: "agent-1"}
const ticket = await kernel.tickets.create({
  subject: "Cannot reset password",
  description: "The reset link does not arrive.",
  priority: "high",
  requesterName: "Ada Lovelace",
  requesterEmail: "ada@example.test",
  queue: "support",
}, agent)
await kernel.tickets.assign({ticketId: ticket.id, assigneeId: "agent-42"}, agent)
const policy = await kernel.sla.createPolicy({
  name: "High priority", priorities: ["high", "urgent"],
  firstResponseMinutes: 60, resolutionMinutes: 240,
  escalateAfterMinutes: 15, escalateTo: "support-lead",
}, agent)
await kernel.sla.apply({ticketId: ticket.id, policyId: policy.id}, agent)
await kernel.tickets.reply({ticketId: ticket.id, body: "We are on it."}, agent)
```

## Artifact Bridge

Le Kit est consommé via l'**Artifact Bridge** Raiton, chemin d'intégration par défaut. Son `package.json` déclare :

```json
"raiton": { "artifacts": "./source/artifacts.ts" }
```

Le bridge découvre et monte `KitHelpdeskPlugin`, le contrôleur, les handlers CQRS, le serveur MCP, le resolver GraphQL, les jobs, les contrats HTTP, les outils agents, les ressources Studio et les événements de cycle de vie. Le code applicatif n'appelle pas `app.register(new KitHelpdeskPlugin())` et ne câble aucune surface manuellement. Le plugin programmatique reste disponible via `@raiton/kit-helpdesk/plugin`.

## Objectif

`@raiton/kit-helpdesk` assemble une verticale support : tickets avec file, priorité, assignation, messages, transitions et anonymisation GDPR, politiques SLA avec échéances pause/reprise, détection de dépassement et preuve d'escalade, articles de connaissance avec publication, recherche et feedback, réponses types avec variables et permissions, enquêtes CSAT avec expiration et agrégation, et canaux omnicanaux avec ingestion normalisée, déduplication et réponses.

Ce n'est **pas** un remplacement complet des modules écosystème aval ; il les orchestre. Il ne réimplémente ni auth, ni files, ni événements, ni scheduler, ni contrats schema-first, ni stockage, ni recherche, ni notifications, ni paiements, ni conformité.

## Capacités

| Capacité | Ce qu'elle apporte | Dépend de | Surfaces |
|---|---|---|---|
| `foundation` | Noyau, configuration, adaptateur, plugin, diagnostic, CLI, audit et événements. | — (fondation implicite) | REST, MCP, Studio |
| `tickets` | Tickets, statuts, priorités, files, assignation, messages, historique et anonymisation. | — (fondation implicite) | REST, MCP, Studio |
| `sla` | Politiques, échéances, pause/reprise, scan de dépassement, alertes et escalades. | tickets | REST, MCP, Studio |
| `knowledge-base` | Articles, catégories, publication, recherche et feedback. | tickets | REST, MCP, Studio |
| `canned-responses` | Réponses types, variables, langues, permissions par rôle et archivage. | tickets | REST, MCP, Studio |
| `csat` | Enquêtes, envoi, collecte, expiration, validation des scores et agrégation. | tickets | REST, MCP, Studio |
| `omnichannel` | Canaux, ingestion normalisée, déduplication, réponses et anonymisation de conversation. | tickets | REST, MCP, Studio |

Les dépendances sont fail-closed : activer une capacité sans ses prérequis lève `HELPDESK_CAPABILITY_DEPENDENCY`. Les codes (`001`, `002`, …) et alias sont normalisés vers les identifiants canoniques. `foundation` est toujours activée implicitement. Une capacité désactivée ne monte ni route, ni table, ni commande, ni outil MCP, ni ressource Studio et refuse les appels avec `HELPDESK_CAPABILITY_DISABLED`.

## Configuration

Le module lit `raiton-kit-helpdesk.config.json` (ou la clé `kitHelpdesk` / `helpdesk` de `raiton.config.*`). Les valeurs par défaut sont validées au démarrage :

```json
{
  "configVersion": 1,
  "capabilities": [
    "foundation",
    "tickets",
    "sla",
    "knowledge-base",
    "canned-responses",
    "csat",
    "omnichannel"
  ],
  "multiTenant": false,
  "currency": "EUR",
  "tickets": {
    "maxSubjectLength": 200,
    "maxMessageLength": 50000,
    "defaultPriority": "normal"
  },
  "sla": {
    "defaultFirstResponseMinutes": 60,
    "defaultResolutionMinutes": 480,
    "pauseStatuses": [
      "pending"
    ],
    "warnBeforeBreachMinutes": 15
  },
  "csat": {
    "surveyExpiryDays": 7,
    "scaleMin": 1,
    "scaleMax": 5
  },
  "omnichannel": {
    "dedupeWindowMinutes": 60
  },
  "persistence": {
    "dialect": "postgres",
    "directory": "source/helpdesk",
    "tablePrefix": "helpdesk_",
    "strategy": "row",
    "manifest": "raiton-kit-helpdesk.persistence.json"
  },
  "secrets": {
    "signingKeyEnv": "HELPDESK_SIGNING_KEY",
    "encryptionKeyEnv": "HELPDESK_ENCRYPTION_KEY"
  },
  "observability": {
    "logLevel": "info",
    "metrics": false,
    "traces": false
  }
}
```

- Les secrets viennent de `HELPDESK_SIGNING_KEY` et `HELPDESK_ENCRYPTION_KEY` ; la création du kernel les valide sauf `validateSecrets: false` explicite, et le plugin les valide lorsqu'il est activé.
- Toute valeur invalide échoue avec `HELPDESK_CONFIG_INVALID`.

## Comportements clés

- Les statuts de ticket suivent un graphe de transitions explicite ; un ticket clos refuse mises à jour et réponses ; les horodatages de résolution et clôture sont conservés.
- Les événements SLA suivent échéances de première réponse et résolution, décalent les dates pendant les pauses, détectent alertes et dépassements, et escaladent avec preuve d'audit.
- Le passage d'un ticket vers un statut de pause configuré met automatiquement le SLA en pause et le reprend avec échéances décalées à la sortie.
- Les articles publiés sont recherchables avec longueur minimale et score ; le feedback ajuste les compteurs d'utilité.
- Les réponses types extraient les variables `{{variable}}`, appliquent les permissions de rôle fournies, refusent les variables manquantes et s'archivent sans suppression.
- L'ingestion omnicanale déduplique les messages externes dans une fenêtre, normalise l'identité de l'expéditeur, répond via le hook du canal et permet l'anonymisation de conversation.

## Contrats et surfaces

- **CQRS** — une commande/requête et un handler par action dans `source/cqrs/contracts.ts` et `source/cqrs/handlers.ts` ; REST, GraphQL, MCP, agents, Studio et CLI délèguent aux mêmes méthodes de service.
- **REST** — contrats TypeBox schema-first dans `source/http/contracts.ts`, `*_HTTP_CONTRACTS` et contrôleur gardé avec `GET /helpdesk/health` public et routes JWT scopées.
- **GraphQL** — resolver gardé optionnel déléguant aux mêmes services et résolveur de contexte.
- **MCP & agents** — un outil MCP et un outil agent par capacité avec scopes explicites ; le serveur est aussi exposé via l'Artifact Bridge.
- **Studio** — ressources générées depuis les contrats publics.
- **Jobs** — descripteurs filtrés par capacité avec clés de déduplication, politique de retry, DLQ et timeout.
- **Persistence** — contrat d'adaptateur ORM-agnostique, adaptateur mémoire déterministe avec transactions snapshot, et générateur SQL/ORM multi-dialecte.
- **CLI** — `raiton kit-helpdesk init|seed|doctor|capabilities|generate` avec sortie lisible et JSON, codes de sortie stables, `--dry-run` et `--force`.

## Sécurité et conformité

- Configuration, capacités, dépendances, secrets et complétude de l'adaptateur échouent en mode fail-closed au démarrage.
- Chaque enregistrement est scopé par tenant en mode multi-tenant ; les enregistrements étrangers et absents renvoient la même erreur introuvable.
- Chaque action sensible écrit une preuve d'audit avec acteur, tenant, ressource, décision et corrélation ; secrets et PII sont expurgés des événements et métadonnées d'audit.
- Signature vault, preuve conformité, notifications, stockage et hooks fournisseurs sont optionnels et injectés ; les métriques sont opt-in et gratuites lorsqu'elles sont désactivées.
- Les tests déterministes injectent horloge, faux secrets et adaptateurs mémoire ; aucun vrai secret n'est versionné.

## Dépendances

Peers optionnels composés via des hooks injectés : `@raiton/notify`, `@raiton/search`, `@raiton/workflow`, `@raiton/analytics`, `@raiton/agents`, `@raiton/compliance`. Les imports statiques de peers optionnels sont interdits.

## Tests

```bash
bun install
bun run typecheck
bun test tests
```

La suite déterministe couvre le socle, les capacités, l'isolation multi-tenant, les parcours métier, les codes d'erreur, les contrats, le plugin, la CLI et la persistance (14 tests, adaptateur mémoire, horloge injectée et faux secrets).

## Déploiement

- Montez le paquet via l'Artifact Bridge Raiton ; activez uniquement les capacités nécessaires.
- Générez et appliquez les migrations de persistance avec `raiton kit-helpdesk generate` ; utilisez l'adaptateur mémoire pour les tests et démos locales.
- Chargez les secrets de signature et chiffrement depuis votre gestionnaire de secrets ; ne les versionnez jamais.

## Documentation

- [Catalogue d'erreurs](./docs/errors.fr.md) / [Error catalogue](./docs/errors.md)
- [AGENTS.md](./AGENTS.md) et [llms.txt](./llms.txt) pour les agents
- [Changelog](./CHANGELOG.md)

## Licence

MIT
