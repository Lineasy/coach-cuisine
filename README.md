# Coach de cuisine (Nest Hub 2)

Écran tactile pour deux personnes, une moitié chacune. Version de test. Aucune dépendance, aucun serveur.

- **Matin** : heures de sommeil, forme, statut VFC Garmin (facultatif), puis un feu et la séance du jour.
- **Journée** : séance, régularité des 7 dernières nuits, objectif.
- **Soir** : bilan en trois touches, compte à rebours du coucher, préparation du lendemain.

## Fichiers
- `index.html` : page du téléphone (réglages et lancement).
- `hub.html` : l'écran affiché sur la Nest Hub.
- `core.js` : les calculs. Tests : `node --test test/core.test.js`

## Mise en ligne
La Nest Hub a besoin d'une adresse https. GitHub Pages : Settings > Pages > Deploy from a branch > `main` / root. Gratuit seulement si le dépôt est public.
Le code contient des réglages par défaut (réveil 5:00, coucher 22:00, semi-marathon du 8 mai 2027), mais aucun nom ni donnée saisie.

## Lancement
Ouvrir l'adresse GitHub Pages dans Chrome Android, régler les profils, puis « Lancer sur la Nest Hub ».
Plan B avec Termux : `pip install catt`, puis `catt -d "NOM DE LA NEST HUB" cast_site "ADRESSE COPIÉE"`.
Le lancement passe par DashCast, un récepteur Cast public maintenu par un tiers. Il reçoit l'adresse de la page, qui contient les réglages (prénoms, horaires, séances).

Les prénoms se saisissent sur la page du téléphone, ou directement sur l'écran en touchant le nom.

## Données
Les réponses restent dans la mémoire du navigateur de la Nest Hub. Pas de sauvegarde : elles peuvent être perdues si l'appareil efface cette mémoire.

## La règle du feu
Règle maison, **pas un score validé**. Points : sommeil sous 7 h = 1, sous 6 h = 2 ; forme moyenne = 1, vidé = 2 ; VFC basse = 1. Vert : 0 ou 1. Orange : 2. Rouge : 3 et plus, ou malade/douleur.
La régularité affichée (± 30 min autour des heures visées) est un repère simple, pas le Sleep Regularity Index des études.

## Sources
- Durée de sommeil, 7 h ou plus chez l'adulte (consensus AASM/SRS, 2015) : https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/
- Régularité et mortalité, étude observationnelle (Windred et al., Sleep, 2024) : https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501
- Entraînement guidé par la VFC, avantage au mieux faible (méta-analyse, 2021) : https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8507742/
- Suivi des progrès et atteinte des objectifs (Harkin et al., 2016) : https://eprints.whiterose.ac.uk/id/eprint/87431/
