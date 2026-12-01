---
name: deploy-pro
description: "Generate a clean pro folder containing the complete, validated static production release for this game. Use when preparing or regenerating files for deployment to a web host."
argument-hint: "Run to regenerate the production folder, optionally after updating source files"
---

# Generating the production deployment

Create `pro/` at the repository root. The contents of this folder must be ready to copy as-is into the public root of a static web host.

## 1. Confirm the release source

1. Work from the repository root.
2. Check that `index.html`, `styles.css`, `build/`, `Levels/`, `Assets/`, `Models/`, `Entities/`, `Hud/`, `Menus/`, and `thirdParty/` exist.
3. If TypeScript or level source files changed since the existing `build/` output, regenerate the JavaScript build first using the commands documented in `README.md`. Do not package stale build files.
4. Preserve existing unrelated worktree changes.

## 2. Generate `pro/`

Run:

```powershell
node .github/skills/deploy-pro/scripts/build-pro.mjs
```

The script performs the complete packaging workflow:

- Removes only the existing repository-root `pro/` directory.
- Copies `index.html` and `styles.css`.
- Copies `build/`, `Levels/`, `Assets/`, `Models/`, `Entities/`, `Hud/`, `Menus/`, and `thirdParty/` recursively, preserving names and capitalization.
- Includes model binaries, textures, fonts, SVG controls, images, JSON manifests, and JavaScript modules.
- Excludes source TypeScript, tests, repository metadata, dependency metadata, and development-only files.
- Adds MIME configuration files for Apache, Netlify, and IIS.
- Validates all active JSON assets and every GLTF buffer reference in the generated folder.

Do not replace this script with a manually maintained copy list unless the deployed resource structure changes.

## 3. Validate the generated release

1. Require the script to finish with exit code 0.
2. Confirm `pro/index.html` exists and that the generated directories retain the same names and case as the repository originals.
3. Serve `pro/` over HTTP, not `file://`, and verify representative requests for:
   - `index.html` and `styles.css`
   - JavaScript modules under `build/` and `thirdParty/`
   - level modules under `Levels/`
   - JSON under `Entities/`, `Hud/`, and `Menus/`
   - a GLTF, its `.bin`, and its configured texture under `Models/`
   - a font, HUD image, and mobile-control SVG under `Assets/`
4. Open the release in a browser when available and check the console for 404, module-loading, CORS, JSON, model, texture, or font errors.

## 4. Report

Report the generated folder, copied top-level entries, validation result, and any limitation of the local check. Instruct the user to upload the **contents** of `pro/` directly into the hosting public root.
