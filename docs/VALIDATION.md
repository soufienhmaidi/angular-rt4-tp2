# Validation du TP Angular

Contrôles exécutés le 28 novembre 2026, avec Node.js 24.22.3, npm 11.19.1 et Angular 22.3.0. Les versions exactes sont fixées dans package-lock.json.

| Contrôle | Résultat constaté |
|---|---|
| `npm run format:check` | Réussi |
| `npm run build` (production) | Réussi |
| Tests Angular (Vitest, DOM simulé) | 48 tests réussis, 5 fichiers |
| Tests HTTP de l'API locale (Node) | 5 tests réussis |
| Total | 53 tests réussis |
| Swagger du professeur | Consulté ; endpoints et format du token vérifiés |
| GET distant de personnes et count | Réponses HTTP 200 |

## Ce que couvrent les tests

- Connexion réussie/refusée, stockage et restauration de session, sessions corrompues/expirées.
- Validateur blacklist sans sensibilité à la casse.
- Intercepteur : ajout du token à l'API uniquement, exclusion du login et des domaines tiers, déconnexion après 401.
- Guards : accès protégé, retour après login, refus du login déjà connecté.
- Liste API, liste vide, erreurs réseau et FakeCvs avec toast.
- Détail API, détail fictif, erreur si id inconnu au lieu du profil d'un autre.
- Suppression protégée, DELETE réussi/refusé, suppression fictive sans appel distant.
- Formulaire initial sans erreurs visuelles, erreurs après touched/dirty, email invalide/blacklisté, password de 4 caractères, disabled, message de login refusé, absence de double envoi.
- Détail rendu dans le DOM simulé, redirection vers login, retour à la liste après suppression, conservation du détail sur erreur.
- API locale réelle : lecture, refus anonyme, refus de mauvais identifiants, login au format LoopBack et suppression authentifiée.

## Vérifications ciblées supplémentaires

Les dix tests Angular supplémentaires couvrent la gestion explicite des sessions expirées dans les guards et l'intercepteur, les avatars (path vide, URL, erreur de chargement, changement d'image, chemin relatif et protocole non pris en charge), ainsi que le détail fictif sur 404. Les tests existants vérifient maintenant aussi la pureté des lectures de session dans un computed et l'absence de toast de panne pour un vrai CV introuvable.

## Limites de vérification

Aucune suppression, création de compte ni connexion avec un compte réel n'a été exécutée sur l'API partagée du professeur. Le login et DELETE distants sont couverts par les tests HTTP Angular simulés et par l'API de démonstration locale ; leur validation avec un compte de TP reste à réaliser par l'équipe.

La compilation des templates et les tests DOM ont réussi. Le parcours visuel dans un navigateur réel n'a pas pu être vérifié ici : l'infrastructure de prévisualisation échoue au démarrage du serveur Vite avec une erreur système d'énumération des interfaces réseau. Cette limite d'environnement n'a pas été contournée en modifiant le code de l'application.

Pour la démonstration finale : lancer `npm run start:demo`, vérifier l'affichage sur ordinateur et téléphone, le login, la suppression et les redirections ; puis utiliser `npm run start:offline` pour montrer le toast et les FakeCvs. Tester `npm start` avec les identifiants de TP pour l'intégration réelle.
