# Démarche de validation — Angular TP2

## Introduction courte

« Nous avons construit CvTech en Angular. Nous avons d'abord ajouté le Header et les routes, puis la liste, les détails et la suppression des CV. Nous avons relié ces pages à l'API du professeur et prévu des données fictives avec un toast en cas d'erreur. Enfin, nous avons ajouté un formulaire validé, la connexion, les guards et l'intercepteur du token. »

## Six étapes à montrer

1. **Navigation** : Header utilise routerLink ; le Router choisit le composant et RouterOutlet l'affiche.
2. **CV** : CvService centralise les appels HTTP. La carte ouvre le détail. Après un DELETE réussi, Router revient à `/cvs`.
3. **Erreur API** : catchError affiche un toast et les FakeCvs ; pour le détail, seul le CV fictif correspondant au même id est utilisé.
4. **Formulaire** : FormGroup et FormControl, required, email, minLength(4). Les erreurs n'apparaissent qu'après touched ou dirty. Le binding `[disabled]` bloque un envoi invalide.
5. **Connexion** : AuthService envoie email/password, stocke le token LoopBack et son expiration dans localStorage. Aucun faux succès si le serveur refuse.
6. **Protection** : authGuard protège l'accès à la suppression ; guestGuard évite un retour au login déjà connecté ; l'intercepteur ajoute le token aux seules requêtes de l'API.

## Questions possibles, réponses courtes

**Angular ou NestJS ?** Angular est ici le frontend affiché dans le navigateur. L'API du professeur est un backend externe. Aucun serveur NestJS n'est nécessaire pour ce TP.

**Pourquoi un service ?** Pour centraliser les appels et partager la même logique entre les pages, au lieu de dupliquer HttpClient dans chaque composant.

**Pourquoi Observable et subscribe ?** HttpClient renvoie un Observable ; subscribe déclenche l'appel et traite le résultat asynchrone. On annule les abonnements liés à une page détruite.

**Comment fonctionne le validateur blacklist ?** Il renvoie `{ blacklistedEmail: true }` si l'adresse normalisée appartient à la liste, et null sinon.

**Touched ou dirty ?** Touched indique que le champ a reçu puis perdu le focus ; dirty indique qu'il a été modifié par l'utilisateur. Un champ initialement vide ne doit pas être rouge.

**Pourquoi cloner la requête dans l'intercepteur ?** La requête et ses headers sont immutables. clone crée une version portant Authorization sans modifier l'original.

**Le token est-il un JWT ?** Le Swagger renvoie un AccessToken LoopBack avec id, ttl et created. Il n'est pas supposé être un JWT ; l'id est envoyé tel quel dans Authorization.

**Guard ou intercepteur ?** Le guard décide de la navigation. L'intercepteur agit sur les requêtes HTTP. Seul le backend peut réellement autoriser ou refuser une suppression.

**Que se passe-t-il si l'API tombe ?** Un toast explique le problème et les profils fictifs sont affichés. Un id inconnu ne montre pas le CV d'une autre personne.

**Pourquoi isAuthenticated ne déconnecte-t-il plus directement ?** C'est une lecture utilisée par les templates. Elle ne modifie aucun signal ni stockage. Les guards et l'intercepteur appellent explicitement le nettoyage d'une session expirée.

**Comment fonctionne l'avatar ?** Un composant partagé affiche path comme image et revient aux initiales si l'URL est vide ou si le chargement échoue. Il est réutilisé dans la liste et le détail.

**Pourquoi distinguer un 404 d'une panne réseau ?** Un CV absent n'indique pas une panne de l'API : on affiche « CV introuvable ». Un profil fictif connu conserve son détail de secours.

**Pourquoi la route supprimer réutilise-t-elle le détail ?** Les informations et le bouton sont identiques ; authGuard protège le point d'entrée destiné à la suppression. Après login, aucune suppression n'est automatique : il faut cliquer sur le bouton. Le service vérifie la session avant le DELETE, et le serveur reste responsable de l'autorisation réelle.

**Comment tester sans supprimer les données des autres groupes ?** Avec `npm run start:demo` et le compte local indiqué dans le README. Le mock reproduit les endpoints du Swagger, mais ne contacte pas l'API partagée.

## Petite démonstration

1. `npm run start:demo`, ouvrir `/cvs`, puis un détail.
2. Essayer de supprimer sans connexion : redirection vers le login.
3. Toucher un email vide, essayer un mot de passe de trois caractères : bordures/messages et bouton désactivé.
4. Se connecter avec `equipe@cvtech.test` / `demo1234`, puis supprimer un CV : retour à la liste.
5. Essayer `/connexion` déjà connecté : redirection vers `/cvs`.
6. Arrêter, lancer `npm run start:offline` : liste et détails fictifs avec notification.
