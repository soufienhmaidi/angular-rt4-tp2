# Angular RT4 — TP2 CvTech

Application Angular 22 réalisée à partir du support **Angular TP 2 RT4 2026–2027** d'Aymen Sellaouti : navigation, gestion de CV, HttpClient, authentification, formulaire, guards et intercepteur. Ce projet est indépendant du TP NestJS.

## Installation

Pré requis : Node.js **22.22.3 minimum** (ou Node.js 24 récent), npm.

```sh
cd angular-rt4-tp2
npm ci
npm start
```

Ouvrir http://localhost:4200. Ce mode utilise l'API du professeur, via le proxy de développement. Pour se connecter, utiliser un compte valide de cette API, fourni pour les travaux pratiques. Aucun mot de passe ni compte réel n'est inclus dans le dépôt.

## Démonstration locale complète

Pour tester login et suppression sans modifier l'API partagée :

```sh
npm run start:demo
```

Ouvrir http://localhost:4200, puis se connecter avec :

- E-mail : `equipe@cvtech.test`
- Mot de passe : `demo1234`

Ces identifiants fonctionnent **uniquement dans la démonstration locale**. Le script démarre une petite API de démonstration sur `127.0.0.1:4001` et Angular sur le port 4200. Les données de cette API sont fictives et réinitialisées à chaque démarrage. Arrêter avec Ctrl+C avant de changer de mode.

Pour simuler une panne de lecture tout en conservant un login local utilisable :

```sh
npm run start:offline
```

Les erreurs de lecture affichent les FakeCvs et un toast, comme demandé. Les ids fictifs ne sont jamais envoyés dans une suppression à l'API : une fiche fictive est supprimée en mémoire uniquement et réapparaît après rechargement de l'application.

## Couverture de l'énoncé

| Page | Exigence                                                                                                  | Où regarder                                                               |
| ---- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 2    | Header, liens et affichage du composant associé                                                           | `shared/header/`, `app.routes.ts`, `router-outlet`                        |
| 3    | Liste, lien détail, suppression puis retour à la liste                                                    | `cv/components/cv-card/`, `cv/pages/`, `CvService`                        |
| 4    | Récupération API ; FakeCvs et toast si échec, liste et détail                                             | `cv/services/cv.service.ts`, `cv/data/fake-cvs.ts`, `NotificationService` |
| 5–7  | Email/password obligatoires, minimum 4, bordures rouges après interaction, message email, bouton disabled | `auth/pages/login/` avec Reactive Forms                                   |
| 8    | Validateur d'e-mails blacklistés                                                                          | `auth/validators/blacklisted-email.validator.ts`                          |
| 9–12 | Login, token localStorage, headers et paramètres immutables                                               | `AuthService`, `auth.interceptor.ts`                                      |
| 13   | Guards des routes ; login interdit à un utilisateur connecté                                              | `authGuard` et `guestGuard`                                               |
| 14   | Intercepteur centralisant l'ajout du token                                                                | `auth/interceptors/auth.interceptor.ts`                                   |

Les pages 6 et 9 sont respectivement une illustration du formulaire et un schéma d'authentification ; elles n'ajoutent pas d'autre fonctionnalité. Le TP2 présuppose un CvTech existant : le socle CV nécessaire est fourni ici. Les composants Todo/Color visibles dans une illustration d'un autre écran ne sont pas des exercices demandés dans ce TP2.

## Présentation

L’interface reprend la présentation simple du formulaire de la diapositive 6 : barre Navbar, fond gris clair, champs Email/password sur une colonne et bouton vert Login. Les pages CV utilisent la même présentation sobre. L’accueil est limité au titre Home. Aucun bandeau de démonstration, identifiant préaffiché ou texte promotionnel n’est ajouté à l’interface. Les identifiants de test restent disponibles dans ce README.

Les liens Home, Cv et Login correspondent aux pages du projet. Les composants Todo et Color du TP1 ne sont pas inclus dans les sources fournies ; aucun lien sans page associée n’est ajouté.

## Routes

| URL                  | Utilisation                                            |
| -------------------- | ------------------------------------------------------ |
| `/`                  | Accueil                                                |
| `/cvs`               | Liste publique des CV                                  |
| `/cvs/:id`           | Détail public d'un CV                                  |
| `/cvs/:id/supprimer` | Détail destiné à la suppression, protégé par authGuard |
| `/connexion`         | Login, protégé par guestGuard                          |
| Autre URL            | Page introuvable                                       |

Depuis le détail, un compte connecté peut supprimer le CV directement. Un visiteur est orienté vers la connexion, puis vers la route protégée ; il doit cliquer sur le bouton de suppression pour confirmer son action. Un échec de suppression conserve la fiche et affiche une erreur. Le frontend vérifie la session ; l'autorisation réelle reste celle du serveur.

## API exacte du support

Swagger : https://apilb.tridevs.net/explorer/

- Liste : `GET /api/personnes`
- Détail : `GET /api/personnes/:id`
- Suppression : `DELETE /api/personnes/:id`
- Login : `POST /api/Users/login` avec `{ "email": "...", "password": "..." }`

Le Swagger expose des **personnes** (nom, prénom, âge, CIN, profession, chemin). Le login renvoie `{ id, ttl, created, userId }` : `id` est un **jeton opaque LoopBack**, pas nécessairement un JWT. Le projet ne le décode pas comme un JWT.

`AuthService` stocke le token et sa date d'expiration dans `localStorage` sous `cvtech.session`. Il ignore les données locales invalides/expirées. `isAuthenticated()` et `token()` sont des lectures pures, utilisables dans les templates ; le nettoyage explicite des sessions expirées est déclenché par les guards et l'intercepteur. L'intercepteur clone la requête et ajoute le jeton dans `Authorization` uniquement pour l'API configurée, hors login. Il ne transmet rien aux domaines tiers. Un 401 de l'API avec token ferme la session locale et affiche un message.

`HttpHeaders` et `HttpParams` sont immutables : `.set()` renvoie une nouvelle instance. Le login utilise `HttpParams` pour `include=user`. Les lectures et mutations réseau ont un délai maximal de dix secondes côté application.

La blacklist par défaut contient `spam@example.com` et `blocked@example.com`. La liste n'étant pas imposée par le sujet, elle est configurable dans le fichier du validateur. La comparaison ignore les espaces autour de l'adresse et la casse.

## Avatars et CV introuvables

Le composant partagé `AvatarComponent` affiche le champ `path` lorsqu'il contient une URL HTTP(S) ou un chemin d'image relatif. Un chemin relatif désigne un fichier servi avec l'application ; si l'image est absente ou son chargement échoue, les initiales prennent le relais. Le même composant est utilisé dans les cartes et le détail.

Un HTTP 404 sur un identifiant sans fiche fictive correspondante affiche « CV introuvable », sans toast de panne API. Les identifiants fictifs connus restent consultables après le repli de la liste. Les autres erreurs de lecture conservent le comportement FakeCvs et toast demandé par le TP.

## Architecture

- Composants standalone avec fichiers TypeScript et templates séparés.
- `cv/` : modèle, données fictives, service HTTP, cartes, liste et détail.
- `auth/` : formulaire, service, session, validateur, guards et intercepteur.
- `shared/` : header, toast et page introuvable.
- Signals pour l'état d'affichage ; RxJS pour les appels asynchrones.
- Requêtes annulées quand une page est détruite ; `switchMap` évite d'afficher un ancien détail après un changement d'id.

## Vérification

```sh
npm run format:check
npm run build
npm test
```

Les tests Angular utilisent `HttpTestingController` ; ils ne suppriment aucun CV distant. Les tests Node de l'API locale vérifient aussi un vrai login et une vraie suppression locale. La couverture détaillée et les limites de vérification sont dans `docs/VALIDATION.md`.

Le build de production est dans `dist/angular-rt4-tp2/browser`. Pour l'héberger, configurer le serveur pour rediriger les routes Angular vers `index.html`. En production, l'environnement utilise directement l'URL HTTPS de l'API et dépend donc de sa politique CORS. Le mode `npm start` utilise un proxy pour le développement.

## Préparer la validation orale

Lire `docs/GUIDE_ORAL.md`. Démonstration conseillée : header et navigation ; liste/détail ; formulaire invalide ; login local ; suppression ; déconnexion ; mode offline pour les FakeCvs et le toast.

Les guards côté client guident la navigation, mais ne remplacent pas les contrôles d'accès serveur. Le stockage local du token répond à la consigne du TP ; une application de production nécessite une stratégie de session et une protection XSS adaptées.
