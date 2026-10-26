# PDFly — Kit d’identité visuelle

Version 1.0 · 26 octobre 2026

Le signe associe un **P**, une feuille au coin replié et une ouverture orientée vers la droite. Il accompagne la promesse « Vos PDF, simplement. » Le bleu porte les actions, le bleu nuit la lisibilité et la menthe souligne le pli.

**Source modifiable :** [PDFly — Identité visuelle dans Figma](https://www.figma.com/design/oKwWPWDJpijGcwrIrkBTEx). Les SVG de ce dossier sont exportés de ce fichier ; les PNG et l’ICO sont produits à partir de ces SVG. Le logotype est vectorisé : aucune installation de police n’est nécessaire pour l’afficher.

## Livrables

| Dossier / fichier | Contenu et destination |
| --- | --- |
| `PDFly-charte-graphique.pdf` | Charte visuelle : identité, variantes, couleurs, typographies et règles d’utilisation. |
| `svg/pdfly-logo.svg` | Logo horizontal principal, transparent, 219 × 68 unités. |
| `svg/pdfly-stacked.svg` | Logo empilé, transparent, 117 × 164 unités. |
| `svg/pdfly-mark.svg` | Symbole seul, transparent, 64 × 64 unités. |
| `svg/*-reverse.svg` | Versions blanches avec accent menthe, pour les fonds sombres. |
| `svg/*-black.svg` | Versions noires monochromes, pour les usages en une couleur. |
| `svg/*-white.svg` | Versions blanches monochromes, pour les usages en une couleur sur fond sombre. |
| `png/` | Les douze variantes en PNG transparent : horizontal 2190 × 680 px ; empilé 702 × 984 px ; symbole 1024 × 1024 px. |
| `svg/app-icon.svg` | Icône carrée sur fond bleu ; composition compatible avec le recadrage des icônes d’application. |
| `web/icon-192.png`, `web/icon-512.png` | Icônes web 192 et 512 px, fond opaque, adaptées aux formes de masque des lanceurs. |
| `web/apple-touch-icon.png` | Icône Apple 180 × 180 px, fond opaque. |
| `svg/favicon.svg`, `web/favicon.svg` | Petit symbole optimisé pour l’onglet du navigateur. |
| `web/favicon.ico` | Favicon contenant trois images : 16, 32 et 48 px. |
| `web/favicon-16.png`, `web/favicon-32.png`, `web/favicon-48.png` | Les trois tailles du favicon en fichiers séparés. |
| `svg/social-preview.svg`, `web/social-preview.png` | Visuel de partage 1200 × 630 px. |
| `colors.json`, `tokens.json` | Valeurs colorimétriques et typographiques pour les intégrations. |
| `figma-source.json` | Traçabilité des composants et du fichier Figma. |
| `fonts/` | Police Inter variable utilisée par l’application, avec source et licence SIL OFL. |
| `scripts/` | Script et dépendances verrouillées pour régénérer les exports bitmap et les assets web. |

Le SVG est le format à privilégier pour le web, la mise en page et les grands formats. Utiliser les PNG lorsque l’outil destinataire ne prend pas en charge le SVG. L’ICO complète le favicon SVG pour les navigateurs qui en ont besoin.

## Couleurs

| Couleur | HEX | RVB | Usage |
| --- | --- | --- | --- |
| Bleu PDFly | `#2457E6` | 36, 87, 230 | Identité, actions principales, liens. |
| Bleu nuit | `#152447` | 21, 36, 71 | Logotype, titres, textes, fonds sombres. |
| Menthe | `#45D6B0` | 69, 214, 176 | Accent du pli et détails graphiques. |
| Papier | `#F6F8FC` | 246, 248, 252 | Fond clair de l’interface. |
| Ardoise | `#52617A` | 82, 97, 122 | Textes secondaires. |
| Blanc | `#FFFFFF` | 255, 255, 255 | Surfaces et version inversée. |
| Noir | `#000000` | 0, 0, 0 | Version monochrome. |

Le texte blanc sur le bleu PDFly présente un contraste d’environ **5,86:1**. Le bleu nuit sur Papier atteint environ **14,36:1**. La menthe sert d’accent ; les petits textes utilisent le bleu nuit. Les fichiers sont en RVB/sRGB ; pour l’impression, transmettre les SVG à l’imprimeur afin qu’il applique le profil colorimétrique de son procédé.

## Typographies

- **Manrope ExtraBold** : base du mot « PDFly », livré sous forme de tracés dans tous les logos. Conserver ce dessin sans recomposer le mot avec une autre police. Référence : [Manrope sur Google Fonts](https://fonts.google.com/specimen/Manrope).
- **Inter** : interface, textes et documentation. L’application auto-héberge la version variable 4.1 ; les graisses usuelles sont Regular 400, Medium 500, SemiBold 600 et Bold 700. La copie incluse et ses conditions se trouvent dans `fonts/`.

## Règles d’utilisation

Conserver les proportions d’origine. Réserver autour du logo une zone libre minimale égale à **H/4**, où H est la hauteur du cadre du symbole seul : 64 unités dans le master, ajustées proportionnellement à la taille utilisée. Cette marge est externe au fichier : elle doit être ajoutée dans la mise en page.

- Logo horizontal : largeur minimale **120 px** à l’écran ou **30 mm** imprimés.
- Symbole seul : largeur minimale **24 px** à l’écran ou **6 mm** imprimés.
- En dessous de 24 px, utiliser le favicon dédié ; sa taille minimale est **16 px**.
- Sur fond clair : version principale. Sur fond bleu nuit ou autre fond sombre uni : version inversée. En une couleur : version noire sur fond clair ou version blanche sur fond sombre. Les versions `reverse` gardent le pli menthe ; les versions `white` sont entièrement blanches.
- Ne pas étirer, tourner, incliner, ajouter une ombre, recolorer isolément le symbole ou déplacer le mot. Éviter les fonds chargés et les couleurs trop proches du logo.
- Les icônes Apple et web sont volontairement carrées et opaques ; le système applique lui-même les coins et les masques. Conserver leur marge interne.

## Régénérer les fichiers

Les sources du kit sont versionnées dans le dépôt frontend, sous `PDFly_vue/brand/`. Depuis ce dépôt, ouvrir `brand/scripts/`, puis exécuter :

```sh
npm ci --ignore-scripts
npm run export
```

Le moteur vectoriel `@resvg/resvg-js` 2.6.2 lit les masters dans `brand/svg/`. Le script produit `brand/png/`, `brand/web/` et, si le dossier voisin `public/` existe dans le dépôt frontend, y copie les assets utilisés par l’application. Le kit extrait seul peut donc être régénéré indépendamment de l’application. Les trois tailles de l’ICO sont rendues séparément depuis le SVG pour éviter les redimensionnements successifs. Après une modification dans Figma, remplacer d’abord le SVG correspondant dans `svg/`, puis régénérer les fichiers.

La charte PDF est exportée séparément depuis Figma. Après mise à jour de tous les livrables, `python3 package-kit.py` depuis `scripts/` crée une archive vérifiée et un manifeste SHA-256. Il recopie aussi le ZIP et la charte dans `public/brand/` lorsque ce dossier est présent. Les fichiers du kit constituent les éléments de livraison ; le dossier `node_modules` et les captures de vérification ne font pas partie de l’archive finale.

Dans l’espace de travail contenant les deux dépôts, le lien symbolique `PDFly/brand` pointe vers `PDFly/PDFly_vue/brand` pour préserver les anciens liens locaux. Les sources de marque sont exclues du contexte Docker ; les assets prêts à servir restent inclus via `public/`.
