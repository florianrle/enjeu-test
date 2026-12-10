# Enjeu, version d'essai

Copie de test de l'appli Enjeu : on choisit un sujet d'actualité et on fait défiler des cartes, une question et sa réponse juste en dessous.

- Les textes sont écrits et vérifiés par une intelligence artificielle, pas relus par un journaliste : une erreur reste possible.
- Rien n'est envoyé : la progression reste sur le téléphone de chaque personne.
- Pas de question ni de sujet à la demande dans cette copie.

## Modifier

1. Changer les fichiers de `docs/`.
2. `python3 publie.py` (sinon les téléphones gardent l'ancien code).
3. Enregistrer et pousser sur GitHub : la page se met à jour en une minute environ.

Contrôle (Playwright et Edge) : `python verif_test.py` pour la copie locale, `python verif_test.py <adresse>` pour la version en ligne. Doit finir par `TOUT BON`.
