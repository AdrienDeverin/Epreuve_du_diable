# Vidéos des règles

Scripts qui ont produit `static/videos/regles-*.mp4` (720×1280, de 17 à 26 s, voix off + musique).

- `render.py` : dessine les animations image par image (Python + cairocffi) et les encode avec ffmpeg.
  Une fonction par jeu (`feu`, `hexa`, `moulin`, `unique`) ; les sous-titres et leur minutage sont dans l'appel `caption(...)` de chaque fonction.
- `scenes_suite.py` : les 8 autres jeux, avec les outils de dessin de `render.py`
  (`baghchal`, `hitstay`, `enchere`, `gomoku`, `wallgo`, `pelouse`, `equation`, `gradation`).
- `partie_pelouse.json` : partie complète montrée dans la vidéo de Pelouse, jouée par l'IA du jeu contre elle-même (niveau Diable).
- `make_clips.py` : génère la musique (numpy, composée par le script, libre de droits), la voix off (voix neuronale de femme, Supertonic 3),
  mixe le tout (la musique baisse quand la voix parle) et écrit `clips/regles-<jeu>.mp4`.

## Prérequis

- Python 3 avec `cairocffi` et `numpy`, et ffmpeg.
- La voix : `pip install sherpa-onnx`, puis le modèle Supertonic 3 (environ 130 Mo, hors du dépôt), à décompresser dans `tools/video/voix/` :
  https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
  (`voice.bin` doit se trouver directement dans `voix/` ; sinon, indiquer le dossier dans la variable `VOIX_DIR`).
  Modèle de Supertone Inc., sous licence OpenRAIL-M.
- La police Fira Sans, en Medium (texte) et Bold (titres). Si elle manque, le rendu utilise une autre police sans prévenir : vérifier avec `fc-list | grep -i fira`.
  Si la graisse Regular est installée, c'est elle qui est prise pour le texte, qui paraît alors plus fin que dans les vidéos existantes.

## Utilisation

Depuis ce dossier :

- `python3 scenes_suite.py still pelouse 9.5 apercu.png` : une image, pour régler une scène (`render.py still …` pour les 4 premiers jeux) ;
- `python3 make_clips.py --minutage` : vérifie que chaque phrase de la voix off tient avant la suivante ;
- `python3 make_clips.py pelouse wallgo` : fabrique les vidéos de ces jeux (sans argument : toutes).

Copier ensuite `clips/regles-<jeu>.mp4` dans `static/videos/` (`regles-hexa.mp4` devient `regles-hexagone.mp4`).

La voix se règle en haut de la partie « Voix off » de `make_clips.py` : `SPEAKER` (0 à 4 : femmes, 5 à 9 : hommes), `SPEED`,
et `SAY` pour les mots à écrire autrement afin qu'ils soient bien prononcés. Les nombres sont écrits en lettres grâce à `NUM`.

## Règles à vérifier sur les épisodes

Ces vidéos montrent les règles de l'appli, qui sont des adaptations non vérifiées. Si une règle change, refaire la vidéo :

- **Gradation** : 7 cubes de 1 à 7, teintes clair (1 à 3), moyen (4), foncé (5 à 7), le 1 bat le 7, match en 2 parties gagnantes ;
- **Hit, Stay** : limite 15 + dé à 8 faces, 1 jeton puis jusqu'à 3 de plus, 8 manches ;
- **Équation Haut-Bas** : cibles 20 et 1, 3 chiffres puis un 4e, deux mises, « Les deux » oblige à gagner des deux côtés.
