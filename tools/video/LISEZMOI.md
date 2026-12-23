# Vidéos des règles

Scripts qui ont produit `static/videos/regles-*.mp4` (720×1280, environ 18 s, voix off + musique).

- `render.py` : dessine les animations image par image (Python + cairocffi) et les encode avec ffmpeg.
  Une fonction par jeu (`feu`, `hexa`, `moulin`, `unique`) ; les sous-titres et leur minutage sont dans l'appel `caption(...)` de chaque fonction.
- `make_clips.py` : génère la musique (numpy, composée par le script, libre de droits), la voix off (espeak-ng + voix MBROLA `mb-fr1`),
  mixe le tout (la musique baisse quand la voix parle) et écrit `clips/regles-<jeu>.mp4`.

Prérequis : Python 3 avec `cairocffi` et `numpy`, ffmpeg, espeak-ng et la voix MBROLA fr1 (Linux : `apt install espeak-ng mbrola mbrola-fr1`).

Lancer depuis ce dossier : `python3 make_clips.py`, puis copier `clips/regles-feu.mp4`, `regles-hexa.mp4` (→ `regles-hexagone.mp4`),
`regles-moulin.mp4`, `regles-unique.mp4` dans `static/videos/`.

Si une phrase de voix off est rallongée, vérifier qu'elle tient avant l'étape suivante (sinon décaler les temps de l'animation).
