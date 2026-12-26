# Edu-Mama

Un outil pour les enseignants du primaire : préparer une leçon d'enseignement explicite, la projeter, et tenir son cahier journal. En français et en arabe, sans connexion, sans compte.

## L'utiliser

- **Sans rien installer :** téléchargez le dépôt (Code → Download ZIP), décompressez-le, puis double-cliquez sur `index.html`.
- **En un seul fichier :** `npm run build` crée `dist/edu-mama.html`, à copier sur une clé USB ou à envoyer.
- **En ligne :** publiez le dossier sur n'importe quel hébergement statique en HTTPS. Après la première visite, l'application marche hors ligne et peut s'installer.

## Ce qu'il fait

- **Aujourd'hui** : la date donne la période, la semaine et le jour, donc les leçons à faire.
- **Mes leçons** : cinq phases (ouverture, modelage, pratique guidée, pratique autonome, clôture), avec réponse cachée, image et notes. Import de PowerPoint : textes, notes et première image de chaque diapositive, sans la mise en page.
- **Faire classe** : un pupitre pour vous, une fenêtre pour les élèves. Vos notes et les réponses non révélées n'y sont jamais envoyées. Temps par phase, tirage au sort, vérification de la compréhension.
- **Cahier journal** : le prévu, le fait, les résultats et vos remarques, imprimables par jour ou par semaine.
- **Réglages** : classe, langue, calendrier scolaire modifiable, sauvegarde.

## À savoir

- **Vos données restent dans ce navigateur.** Le vider efface tout : exportez une sauvegarde régulièrement.
- **Vérifiez le calendrier 2026-2027.** Les vacances viennent de la presse ; les dates des fêtes religieuses sont des estimations.
- Le conseil donné après une vérification (avancer au seuil, reprendre le modelage sous la moitié) est une règle simple, pas un avis officiel.

## Développer

Aucune dépendance. Node 20 ou plus.

```bash
npm start
```

```bash
npm test
```

| Fichier | Rôle |
|---|---|
| `js/calendar.js` | Date ↔ période, semaine, jour |
| `js/model.js` | Leçon, conseils, import et export |
| `js/pptx.js` | Lecture des PowerPoint dans le navigateur |
| `js/store.js` | Stockage local (IndexedDB) |
| `js/views-*.js`, `js/slide.js`, `js/ui.js` | Écrans |
| `sw.js` | Hors ligne ; changer `VERSION` à chaque publication |

L'analyse du site qui a servi de point de départ est dans [docs/analyse-raeda.md](docs/analyse-raeda.md). Police : Readex Pro, licence OFL (`fonts/OFL.txt`).
