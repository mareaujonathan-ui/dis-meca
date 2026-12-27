# Dis Méca

Assistant vocal de mécanique, relié à l'IA de votre choix. Projet personnel de Jonathan Mareau.

- `index.html` : l'application
- `ia.js` : les liaisons avec Claude, Gemini, OpenRouter (ChatGPT, Mistral et autres) ou un serveur compatible
- `sw.js` et `manifest.webmanifest` : installation sur le téléphone et réception des captures partagées
- `guide.json` : cours, méthodes, signaux et pannes repris de Guide diag

À chaque version : augmenter le numéro `dis-meca-12` au début de `sw.js`.

Ne jamais écrire de clé d'accès dans ces fichiers : elle se saisit dans l'application et reste sur le téléphone.
