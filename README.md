# Xion Race

A browser-based 3D racing game built with Three.js.

## Play

Once GitHub Pages finishes deploying, the game will be available at:

https://xiondevelopment.github.io/xion-race/

## Run locally

Open `index.html` in a modern browser. An internet connection is required for the Three.js CDN dependency.

## Deployment

Every push to `main` automatically deploys the site to GitHub Pages using GitHub Actions.

## Engine 2.0 source layout

- `index.html`: interface and startup configuration.
- `game.js`: shared gameplay, rendering, physics and networking code.
- `xion-crew.css`: character presentation.
- `XionWiFi.py`: local room host. Run from the full repository checkout to serve the same current game as GitHub Pages. A standalone copy retains its legacy embedded fallback.
- `sw.js` and `manifest.webmanifest`: installable browser app and offline cache.

Run `python XionWiFi.py` from the extracted repository on the host laptop, then scan the room QR code from devices on the same private Wi-Fi. GitHub Pages cannot run the Python host.

Deployment validates JavaScript syntax, Python syntax and the manifest before publishing. These checks do not replace real-device gameplay testing.
