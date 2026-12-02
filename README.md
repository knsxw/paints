# Klaus's Gallery — Citrus Season

A Vite + vanilla JavaScript + Three.js recreation of the supplied Citrus Season brief.

## Run

```sh
npm install
npm run dev
```

## Validate and build

```sh
npm test
npm run build
npm run preview
```

Vite outputs the production site to `dist/`. Three.js is pinned to 0.160.0 through npm instead of an import map. Fonts are self-hosted under `public/fonts`, with their OFL licenses. The artwork remains at the original Higgs proxy URL and is cropped in CSS and WebGL; network access to that image is required.

## Features

- Curved WebGL corridor, scroll/drag navigation, arrow-key stepping, focus glides, and image-to-product transitions.
- Nine print pages, paper/size/signature/frame options, quantity controls, collection cards, and policy accordions.
- Searchable list, saved prints, and persistent bag stored on the current browser/device.
- Responsive layouts, reduced-motion support, keyboard-accessible controls, and bag focus trapping.

This is a fictional storefront demo. Checkout and account controls explain that payments, order fulfillment, and authentication are not connected. All configurations retain the price supplied in the brief, which provides no option-specific surcharges.

## Structure

- `src/room.js`: Three.js scene, raycasting, camera navigation, and animation.
- `src/main.js`: storefront UI and state.
- `src/data.js`: print catalog, source crop calculations, and bag merging.
- `src/style.css`: fonts, layout, responsive styling, and transitions.
