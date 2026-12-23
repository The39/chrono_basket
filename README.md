# Basket Chrono

Application web en français pour suivre les temps de jeu d’une équipe de basket sur téléphone Android.

## Essai sur ce poste et sur Android

Double-clique sur `Lancer-Basket.bat`. Choisis **1** pour ouvrir l’application sur ce PC ou **2** pour l’essayer sur le téléphone. Pour ce dernier choix :

1. Connecte le téléphone et le PC au même réseau Wi-Fi privé de confiance. Le site sera accessible aux autres appareils du réseau.
2. Ouvre dans Chrome sur Android l’adresse **Network** du PC affichée dans la fenêtre (pas `localhost`). Laisse cette fenêtre ouverte et le PC allumé pendant l’essai. Ferme la fenêtre pour arrêter le serveur.

## Raccourci au gymnase

Pour ne pas dépendre du PC, publie **le contenu de `dist`** sur un hébergement statique HTTPS. Les chemins sont relatifs ; un sous-dossier convient. Une fois le site en ligne, ouvre son adresse dans Chrome sur Android, laisse-le charger une première fois, puis touche **⋮ → Ajouter à l’écran d’accueil** ou **Installer l’application** et valide l’ajout. Le libellé peut être « Installer » ou « Créer un raccourci ». Après cette première visite, la PWA peut fonctionner hors connexion grâce à son service worker. Les mises à jour publiées sont téléchargées automatiquement au prochain démarrage.

## Utilisation

- L’onglet **Joueurs** présente les douze prénoms de l’équipe. Dans l’onglet **Match**, touche les numéros présents, de 4 à 19, puis choisis pour chacun un prénom disponible. « Autre numéro » accepte les numéros de 4 à 99 et demande aussi un prénom. Un prénom ne peut être attribué qu’une fois ; retirer un numéro rend son prénom à nouveau disponible. Sélectionne ensuite les cinq titulaires et lance le quart. Les prénoms accompagnent les numéros pendant le match et dans le bilan.
- Pendant le jeu, **orange = terrain**, **gris = banc**. Touche chaque numéro indépendamment. Il faut faire sortir un joueur avant d’en faire entrer un autre lorsqu’il y a déjà cinq joueurs sur le terrain ; sinon, un avertissement disparaît automatiquement après deux secondes. S’il manque des joueurs pendant quatre secondes, une alerte indique combien et un bip retentit toutes les trois secondes jusqu’au retour à cinq joueurs. Aucun rappel pendant une pause ; le délai repart à la reprise. Si le navigateur bloque le son, touche **Activer le son**. Vérifie aussi le volume du téléphone. Les boutons restent en place. Le classement propose d’abord les joueurs du banc selon leur priorité, puis indique les joueurs sur le terrain et leur temps de jeu. Le compteur signale lorsqu’il y a moins de cinq joueurs sur le terrain. « Annuler » efface la dernière entrée ou sortie de la période.
- La priorité de rentrée du banc est calculée ainsi : **temps de jeu total − 0,5 × temps d’attente**. Le score le plus bas est prioritaire ; à égalité, le joueur qui attend depuis le plus longtemps passe d’abord, puis le plus petit numéro. L’attente commence à la dernière sortie ou au début du match pour un joueur jamais entré. Elle se poursuit d’une période à l’autre sans compter les pauses ni les intermissions, et repart à zéro à l’entrée. Sur le terrain, le classement indique le temps de jeu total et la durée depuis la dernière entrée ou le début de la période, hors pauses. Les joueurs présents depuis au moins trois minutes sont classés d’abord, puis ceux entrés depuis moins de trois minutes ; dans chaque groupe, le temps de jeu total le plus élevé passe en premier, puis le plus petit numéro à égalité. C’est une indication : le coach reste libre de choisir un autre joueur.
- Le classement présente les joueurs du banc dans l’ordre de priorité, avec le rang du premier mis en évidence en orange. Le fond va du vert foncé pour le score le plus prioritaire au vert clair pour le moins prioritaire, proportionnellement aux scores du banc : des scores proches ont des couleurs proches et des scores égaux ont la même couleur. Sur le terrain, le fond va du rouge foncé pour le temps de jeu total le plus élevé au rouge clair pour le moins élevé, proportionnellement aux temps totaux ; des temps égaux ont la même couleur. L’ordre du terrain tient aussi compte des entrées récentes : la couleur ne suit donc pas nécessairement cet ordre. Chaque échelle s’adapte aux joueurs présents dans son groupe. Les temps affichés ne changent pas ; les joueurs entrés depuis moins de trois minutes portent une pastille « Entrée récente ».
- Le temps réel affiché en minutes et secondes inclut les arrêts de jeu, sauf lorsque tu touches **Pause** sous le classement : tous les chronos s’arrêtent jusqu’à **Redémarrer**. Tu peux modifier les joueurs pendant la pause. La pause reste active après fermeture du navigateur. **Pas d’arrêt automatique** : appuie sur « Fin du quart » au coup de sifflet, puis confirme. La première touche fixe l’heure de fin. Les pauses entre périodes ne comptent pas. Choisis à nouveau les cinq joueurs à chaque période.
- Après chaque période et à la fin du match, le tableau donne chaque quart (Q), chaque prolongation (P) et le total. Les joueurs sont classés par temps total décroissant, puis par numéro croissant à égalité. Le fond va du bleu foncé pour le temps total le plus élevé au bleu clair pour le moins élevé, proportionnellement aux temps ; des temps égaux ont la même couleur. Fais défiler le tableau horizontalement au besoin. Après les quatre quarts de 10 minutes, termine le match ou ajoute autant de prolongations de 5 minutes que nécessaire.
- Utilise un seul onglet du navigateur. Chaque action enregistre le match et les prénoms associés dans le navigateur du téléphone (`basket-chrono:v1`). Les matchs enregistrés avant l’ajout des prénoms restent lisibles sans association. En rouvrant **la même adresse** après une fermeture, les compteurs reprennent en incluant le temps écoulé, sauf si le match était en pause. Ne change pas l’horloge du téléphone. Changer d’adresse ou de navigateur ne transfère pas le match. Le bouton **New match**, en haut de la page, ramène à la sélection des joueurs après confirmation et supprime le match précédent.

## Développement

React, TypeScript, Vite et Node.js 22.18 ou plus récent. Sur ce poste, ouvre PowerShell dans ce dossier :

```powershell
$env:Path = "$env:LOCALAPPDATA\Programs\nodejs;" + $env:Path
npm.cmd ci
npm.cmd run dev
```

Contrôles : `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run build`. Le dernier recrée `dist`. Les deux polices, les illustrations et les icônes sont servies avec le site.
