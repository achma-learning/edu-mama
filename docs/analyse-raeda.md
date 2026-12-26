# Analyse de raeda.alistic.net

Ce document décrit comment fonctionne la page d'accueil de Raeda et ce qu'Edu-Mama en retient. Edu-Mama ne reprend ni le code, ni les leçons, ni l'identité visuelle de Raeda.

## Sources et limites

- **Lu :** le code source de la page d'accueil (`view-source.html`, 12 084 lignes), à la main et avec l'analyse statique de [REA](https://rea.tools/) 7.2.0.
- **Exécuté :** uniquement le script du calendrier, isolé, pour vérifier l'incohérence décrite plus bas.
- **Non vu :** les pages `cockpit.php` (pupitre) et `eleve.php` (écran élève), `raeda-shield.js`, `morajaa-catalog.js`, `sw.js` et tout le code serveur. Le site refuse les accès automatisés (403) et ce refus n'a pas été contourné.

## Comment c'est construit

Un serveur PHP derrière Cloudflare envoie une seule page, en JavaScript sans framework. Le catalogue entier y est inscrit : 1 495 leçons, soit les trois quarts du poids de la page.

| Élément | Ce qu'on observe |
|---|---|
| Leçon | Une suite d'images WebP numérotées (`/<id>/slides/slide-001.webp`), avec sons et vidéos par diapositive. Médiane : 62 diapositives ; environ 92 000 au total. |
| Classement | Niveau (1 à 6, ou 1+2, 3+4, 5+6) → période → semaine → jour → matière (français, maths, sciences, arabe). |
| Hors ligne | Un service worker télécharge une leçon à la demande, ou automatiquement celles de la semaine selon le profil. |
| Mémoire locale | Profil, niveau, semaine, thème et dates dans `localStorage` et des cookies. |
| Appels serveur | `sync.php` (calendrier), `track.php` (statistiques), `cockpit.php` (profil), `push_subscribe.php`, `contact.php`, `upload_pptx.php`, `azerarux.php` (carte mentale). |

## Ce qui est bien pensé

- La date du jour mène directement à la bonne leçon.
- Une fois le profil rempli, l'enseignant ne voit que ce qui le concerne.
- Tout existe en français et en arabe, et le hors-ligne est traité comme un besoin réel.
- Des objectifs portent un seuil de maîtrise (« 80 % » dans 162 leçons sur 1 495).

## Ce qui manque sur cette page, et la réponse d'Edu-Mama

Le pupitre de Raeda n'a pas été vu : il contient peut-être une partie de ces fonctions.

| Constat dans Raeda | Edu-Mama |
|---|---|
| L'enseignant consomme des leçons ; déposer la sienne exige un mot de passe d'équipe. | L'enseignant crée, importe un PowerPoint, modifie et partage un fichier. |
| Une diapositive est une image : on ne peut pas la corriger. | Une diapositive est du texte et une image, modifiables à tout moment. |
| Le seuil de maîtrise est écrit, mais la page d'accueil n'offre rien pour le mesurer. | On compte les réussites en classe ; l'outil dit s'il faut avancer, guider encore ou reprendre le modelage. |
| Le « cahier journal » de l'accueil règle des dates. | Le cahier journal se remplit avec le prévu et le fait, puis s'imprime en A4. |
| `track.php` reçoit le nom, le code, l'école, la direction et l'académie avec chaque ouverture de leçon. | Aucun envoi, aucun compte, aucune statistique. |
| Les fêtes religieuses sont absentes du calendrier. | Présentes, signalées comme estimées, modifiables. |

### Une incohérence du calendrier

Le script calcule les dates de deux façons : l'une saute les jours fériés, l'autre les compte. Autour du samedi 31 octobre 2026 (férié) :

| Jour | Sans réglage | Après avoir enregistré la semaine 1 |
|---|---|---|
| Sam. 31 oct. | « Férié – Lundi S1-J6 » | « Férié – Lundi S1-J6 » |
| Lun. 2 nov. | S2 · J1 (contredit la veille) | S1 · J6 |
| Mar. 3 nov. | S2 · J2 | S2 · J2 : la séance S2 · J1 n'apparaît jamais |

Edu-Mama utilise un seul générateur (`js/calendar.js`), que tous les écrans lisent. L'enseignant choisit : séance perdue, ou reportée.
