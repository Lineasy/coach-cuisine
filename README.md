# Nest Pulse

Ton suivi de vie sur Nest Hub 2 : https://lineasy.github.io/nest-pulse/
Avec les recettes sur le même écran : [Nest Dock](https://lineasy.github.io/nest-cooker/nest-dock/)

Écran tactile pour deux personnes, une moitié chacune. Version de test. Aucun serveur, aucun compte.

- **Objectifs du jour** : renforcement musculaire, Muay Thai, yoga, lecture, ou n'importe quel objectif à nommer. À cocher ou en durée, avec des jours prévus ou libres. 7 objectifs récurrents au maximum par personne, pour que les graphiques restent lisibles.
- **Tâches ponctuelles** : à nommer, affichées jusqu'à ce qu'elles soient cochées.
- **Bilan** : semaine, mois, YTD (depuis le 1er janvier), 12 mois ; en nombre de fois ou en durée, avec retour aux périodes passées.
- **Récupération** : nuit, forme, statut VFC Garmin (facultatif), énergie, compte à rebours du coucher.

- **Réflexes** : un test de 2 minutes le matin, comparé à sa propre normale (médiane des 14 derniers tests, après 5 tests). S'il est nettement plus lent, le feu en tient compte.
- **Labo** : une expérience à la fois, 28 jours tirés au sort. La consigne du jour modifie les objectifs ou l'heure de coucher ; l'effet est mesuré le lendemain. Un feu rouge met la journée en pause.
- **Points faibles** : l'app cherche dans quelle situation un objectif saute (nuit courte, jour de la semaine, forme, réflexes, lendemain d'oubli) et propose une version mini ou un plan « si… alors… ».

## Fichiers
- `index.html` : page du téléphone (réglages et lancement).
- `hub.html` : l'écran affiché sur la Nest Hub.
- `core.js` : les calculs. Tests : `node --test test/core.test.js`

## Lancement
Ouvrir l'adresse GitHub Pages dans Chrome Android, régler les profils, puis « Lancer sur la Nest Hub ».
Plan B avec Termux : `pip install catt`, puis `catt -d "NOM DE LA NEST HUB" cast_site "ADRESSE COPIÉE"`.
Le lancement passe par DashCast, un récepteur Cast public maintenu par un tiers. Il reçoit l'adresse de la page, qui contient les réglages (prénoms, horaires, date d'objectif), pas les objectifs ni l'historique. Les polices viennent de Google Fonts.

L'affichage est « direct » : DashCast se remplace par la page. Celle-ci se déclare alors comme récepteur Cast pour retirer la couche `<touch-controls>` de Google, qui bloque les touchers, et pour rester affichée au-delà de 10 minutes. Elle charge pour cela une image cachée hébergée par Home Assistant. Méthode reprise de [ha-catt-fix](https://github.com/swiergot/ha-catt-fix) (MIT) et de [hub-spotify-dashboard](https://github.com/drumslave-git/hub-spotify-dashboard) (MIT).

## Données et sauvegarde
Objectifs et historique (800 jours au plus) sont dans la mémoire du navigateur de la Nest Hub, qui peut l'effacer.
- **Sauvegarder** : Objectifs > Sauvegarder, puis scanner le QR code. Le téléphone garde l'historique dans Chrome et peut télécharger un fichier texte (environ 10 ko par an pour deux). Après la première fois, seuls les jours nouveaux sont dans le code.
- **Remettre** : sur le téléphone, cocher « Remettre aussi ma sauvegarde », puis lancer. Les jours manquants sont comblés, rien n'est écrasé. L'historique passe alors par DashCast, dans l'adresse.
- Le contenu du QR code est après le « # » de l'adresse : il n'est pas envoyé à GitHub. Le fichier n'est pas chiffré.

`qr.js` : bibliothèque qrcode-generator 1.4.4 de Kazuhiko Arase, licence MIT.

## Comment les bilans comptent
- « Du prévu réalisé » ne porte que sur les objectifs ayant des jours fixés. Un jour en cours n'est pas compté comme raté.
- Un objectif libre compte quand il est fait, jamais comme un oubli.
- Arrêter un objectif garde son historique.

## La règle du feu
Règle maison, **pas un score validé**. Points : sommeil sous 7 h = 1, sous 6 h = 2 ; forme moyenne = 1, vidé = 2 ; VFC basse = 1. Vert : 0 ou 1. Orange : 2. Rouge : 3 et plus, ou malade/douleur.

## Limites du labo et du test
- **Test** : inspiré du PVT-B de 3 minutes (intervalles de 2 à 5 s, vitesse moyenne 1/temps), raccourci à 2 minutes : cette version n'est pas validée. La validité de la version de 3 minutes est elle-même discutée. Le délai propre à l'écran s'ajoute à la mesure, donc seule la comparaison à soi-même a un sens.
- **Labo** : tirage par blocs de 4 jours, analyse selon la consigne tirée, test de permutation (seuil 5 %), 8 mesures minimum par côté et 70 % de respect minimum. Environ une expérience sur 20 peut conclure à tort. Pas d'insu : l'effet placebo est possible. L'effet d'un jour peut déborder sur le suivant.
- **Points faibles** : repérage exploratoire (au moins 4 jours dans la situation, 30 points d'écart), donc des pistes à vérifier. L'avant/après d'un plan n'est pas une preuve.
- Ce n'est pas un outil médical.

## Sources
- PVT-B de 3 minutes (Basner et al., 2011) : https://pmc.ncbi.nlm.nih.gov/articles/PMC3197786
- Avis contraire sur la version de 3 minutes : https://pmc.ncbi.nlm.nih.gov/articles/PMC8885985
- Essais sur une seule personne, revue : https://arxiv.org/abs/2412.15076 ; rigueur des essais existants (Shaffer et al., 2018) : https://pmc.ncbi.nlm.nih.gov/articles/PMC6128372
- Plans « si… alors… », 642 tests (Sheeran et al., 2024) : https://doi.org/10.1080/10463283.2024.2334563
- Suivi des progrès et atteinte des objectifs (Harkin et al., 2016) : https://eprints.whiterose.ac.uk/id/eprint/87431/
- Durée de sommeil, 7 h ou plus chez l'adulte (consensus AASM/SRS, 2015) : https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/
- Régularité et mortalité, étude observationnelle (Windred et al., Sleep, 2024) : https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501
- Entraînement guidé par la VFC, avantage au mieux faible (méta-analyse, 2021) : https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8507742/
