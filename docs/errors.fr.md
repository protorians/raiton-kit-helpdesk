[English](./errors.md) | **Français**

# Catalogue d'erreurs — @raiton/kit-helpdesk

Chaque erreur publique expose un code stable `HELPDESK_*`, un message français par défaut, un statut HTTP et une ancre de documentation. Les codes ne révèlent jamais l'existence d'un enregistrement ou d'un tenant.

| Code | Statut | Signification | Remédiation |
|---|---|---|---|
| `HELPDESK_CONFIG_INVALID` | 500 | La configuration est invalide. | Corrigez les champs signalés ; exécutez `raiton kit-helpdesk doctor`. |
| `HELPDESK_CONTRACT_INCOMPATIBLE` | 500 | Le contrat du kit est incompatible avec cette version du runtime. | Suivez le guide de migration et alignez `configVersion`. |
| `HELPDESK_CAPABILITY_UNKNOWN` | 500 | La capacité demandée est inconnue. | Utilisez un identifiant, un code à 3 chiffres ou un alias de `CAPABILITIES`. |
| `HELPDESK_CAPABILITY_DEPENDENCY` | 500 | Une dépendance de capacité est manquante. | Activez la capacité requise (dépendances fail-closed). |
| `HELPDESK_CAPABILITY_DISABLED` | 403 | Cette capacité est désactivée. | Activez-la dans la configuration ou via `raiton kit-helpdesk init`. |
| `HELPDESK_SECRET_MISSING` | 500 | Un secret requis est absent de l'environnement. | Définissez `HELPDESK_SIGNING_KEY` et `HELPDESK_ENCRYPTION_KEY`, ou injectez les secrets. |
| `HELPDESK_ADAPTER_MISSING` | 500 | Aucun adaptateur de persistance n'est configuré. | Fournissez l'adaptateur mémoire, un adaptateur généré ou montez le plugin. |
| `HELPDESK_ADAPTER_INCOMPLETE` | 500 | L'adaptateur de persistance est incomplet. | Implémentez les opérations manquantes nommées ; régénérez l'adaptateur. |
| `HELPDESK_TENANT_REQUIRED` | 403 | Un tenant est requis pour cette opération. | Résolvez le tenant côté serveur en mode multi-tenant. |
| `HELPDESK_TENANT_FORBIDDEN` | 403 | Accès refusé. | Résolvez le tenant côté serveur en mode multi-tenant. |
| `HELPDESK_PERMISSION_DENIED` | 403 | Permission refusée. | Authentifiez-vous et utilisez un rôle ou scope autorisé. |
| `HELPDESK_VALIDATION_FAILED` | 422 | La requête est invalide. | Corrigez le champ signalé. |
| `HELPDESK_IDEMPOTENCY_CONFLICT` | 409 | Cette opération a déjà été traitée avec un autre contenu. | Réutilisez la clé ou le résultat d'origine. |
| `HELPDESK_NOT_IMPLEMENTED` | 501 | Cette opération n'est pas implémentée. | Utilisez une action supportée ou mettez à jour le paquet. |
| `HELPDESK_TICKET_NOT_FOUND` | 404 | Ticket introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_TICKET_INVALID` | 422 | Le ticket est invalide. | Corrigez les champs signalés. |
| `HELPDESK_TICKET_INVALID_STATE` | 409 | Cette transition n'est pas autorisée depuis le statut actuel du ticket. | Vérifiez le statut courant avant de réessayer. |
| `HELPDESK_TICKET_REPLY_FORBIDDEN` | 403 | Le ticket est clos et ne peut plus recevoir de réponse. | Vérifiez les permissions ou l'état de la ressource. |
| `HELPDESK_MESSAGE_NOT_FOUND` | 404 | Message introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_SLA_POLICY_NOT_FOUND` | 404 | Politique SLA introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_SLA_POLICY_CONFLICT` | 409 | Une politique SLA existe déjà avec ce nom. | Utilisez un identifiant distinct ou mettez à jour l'enregistrement existant. |
| `HELPDESK_SLA_POLICY_INVALID` | 422 | La politique SLA est invalide. | Corrigez les champs signalés. |
| `HELPDESK_SLA_NOT_APPLIED` | 409 | Aucune politique SLA n'est appliquée à ce ticket. | Consultez les détails de l'erreur et corrigez la requête. |
| `HELPDESK_SLA_NOT_FOUND` | 404 | Calendrier SLA introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_SLA_INVALID_STATE` | 409 | Cette action n'est pas autorisée dans l'état courant du SLA. | Vérifiez le statut courant avant de réessayer. |
| `HELPDESK_KB_ARTICLE_NOT_FOUND` | 404 | Article de connaissance introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_KB_ARTICLE_CONFLICT` | 409 | Un article existe déjà avec ce slug. | Utilisez un identifiant distinct ou mettez à jour l'enregistrement existant. |
| `HELPDESK_KB_ARTICLE_INVALID` | 422 | L'article est invalide. | Corrigez les champs signalés. |
| `HELPDESK_CANNED_RESPONSE_NOT_FOUND` | 404 | Réponse type introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_CANNED_RESPONSE_CONFLICT` | 409 | Une réponse type existe déjà avec ce nom. | Utilisez un identifiant distinct ou mettez à jour l'enregistrement existant. |
| `HELPDESK_CANNED_RESPONSE_INVALID` | 422 | La réponse type est invalide. | Corrigez les champs signalés. |
| `HELPDESK_CANNED_VARIABLE_MISSING` | 422 | Une variable requise est manquante pour le rendu. | Fournissez la valeur ou le consentement requis. |
| `HELPDESK_CSAT_SURVEY_NOT_FOUND` | 404 | Enquête CSAT introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_CSAT_SURVEY_EXPIRED` | 410 | L'enquête CSAT a expiré. | Créez un nouvel enregistrement ou renouvelez-le. |
| `HELPDESK_CSAT_ALREADY_RESPONDED` | 409 | Une réponse a déjà été enregistrée pour cette enquête. | Consultez les détails de l'erreur et corrigez la requête. |
| `HELPDESK_CSAT_INVALID` | 422 | La réponse CSAT est invalide. | Corrigez les champs signalés. |
| `HELPDESK_CHANNEL_NOT_FOUND` | 404 | Canal introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
| `HELPDESK_CHANNEL_CONFLICT` | 409 | Un canal existe déjà avec cette clé. | Utilisez un identifiant distinct ou mettez à jour l'enregistrement existant. |
| `HELPDESK_CHANNEL_INACTIVE` | 409 | Ce canal est désactivé. | Consultez les détails de l'erreur et corrigez la requête. |
| `HELPDESK_OMNICHANNEL_INVALID` | 422 | Le message omnicanal est invalide. | Corrigez les champs signalés. |
| `HELPDESK_OMNICHANNEL_DUPLICATE` | 409 | Ce message omnicanal est déjà ingéré. | Consultez les détails de l'erreur et corrigez la requête. |
| `HELPDESK_CONVERSATION_NOT_FOUND` | 404 | Conversation introuvable. | Vérifiez l'identifiant et le périmètre effectif. |
