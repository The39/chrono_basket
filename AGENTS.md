# Basket Chrono : consignes pour les agents

Application web de suivi du temps de jeu d’une équipe de basket, conçue pour être utilisée en français sur téléphone Android, par une personne qui coache pendant le match.

## Avant une évolution

Lire [README.md](README.md) pour les règles de jeu, la sauvegarde, le lancement et les commandes de vérification. Examiner les tests et le code concernés avant de modifier un comportement.

## Décisions de conception

- Privilégier des commandes rapides, lisibles et tactiles : le coach doit pouvoir enregistrer un changement en touchant directement le numéro de chaque joueur. Conserver la position des boutons pendant le jeu.
- Préserver l’identité visuelle sportive, moderne et contrastée, ainsi que l’accessibilité des contrôles sur petit écran. Rédiger l’interface et la documentation en français, avec l’apostrophe typographique `’` dans les textes affichés.
- Le temps est calculé à partir d’horodatages : les arrêts de jeu comptent, les pauses entre périodes non. La fermeture ou la mise en veille du navigateur ne doit pas faire perdre le temps écoulé. Les détails et l’annulation des changements sont décrits dans le README.
- Les données du dernier match sont locales au navigateur et à l’adresse du site. Avant tout changement incompatible du format `basket-chrono:v1`, prévoir et tester une migration qui conserve le match existant, y compris en cours de période. Signaler à l’utilisateur les erreurs de lecture ou d’enregistrement.
- Le site est destiné à Chrome sur Android. La version construite doit rester publiable sur un hébergement statique HTTPS, y compris dans un sous-dossier ; elle ne nécessite pas de serveur applicatif. Une connexion est nécessaire au chargement.

## Vérification et livraison

Ajouter des tests ciblés aux tests existants de `src/match.test.ts` pour les changements de règles ou de chronométrage. Pour une évolution d’interface, vérifier aussi le parcours concerné sur une largeur de téléphone.

Appliquer la configuration Node.js du README avant les commandes npm sous PowerShell. Avant de livrer une évolution de code, exécuter les contrôles indiqués dans le README et reconstruire `dist`, utilisé par le lanceur. Mettre à jour le README si l’utilisation, les règles ou le déploiement changent.
