# Restaurant City 3D

This repository starts from the supplied Phase 2 single-file prototype. The original is preserved at `legacy/restaurant-game.html`; `index.html` is the runnable copy with the wall visibility and collision fix. The repository began with an empty Initial commit, so the supplied prototype could not be verified against a previously tracked release.

Serve the game from the repository root (the prototype loads Three.js r128 from cdnjs):

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/`. Run the focused wall-physics tests with Node.js:

```sh
npm test
```

The supplied engineering brief remains the roadmap reference. This change does not perform the broader module migration or the later visual/content upgrades.
