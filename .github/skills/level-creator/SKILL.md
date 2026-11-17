---
name: level-creator
description: "Create a new level module for this game with default cameras, an ambient light, and the player at its center. Use when creating or scaffolding a new level."
argument-hint: "Level name, width in X and depth in Z"
---

# Creating a Game Level

Create a new base level in `Levels/*.js`. This skill is responsible for the level module, default cameras, ambient light, and initial player only. Use the existing level-building skills for floor tiles, walls, and doors.

## 1. Ask for the level details

Before creating or editing files, ask the user together for:

- The level name.
- The width along X and depth along Z, as positive integer tile counts.
- Whether they also want floor tiles, doors, and walls, asking yes/no for each independently.

Ask even if values were supplied, offering them for confirmation. Use the question tool when available. Do not select defaults or modify files if the user declines or the name or dimensions are invalid. The level name must be a valid JavaScript identifier because it is used as the module variable and global level key; ask for a corrected name if needed.

A declined optional feature means leave that feature out; it does not prevent creating the requested base level. A yes answer only opts into that feature's workflow; it does not supply missing layout, type, or placement details.

## 2. Check the project conventions

1. Read `Entities/entities.json` and identify the player definition by its top-level `type: "player"`. Use its definition name as the player's instance `type`. If there is not exactly one player definition, ask which to use.
2. Check that `Levels/<level-name>.js` does not already exist. Never overwrite an existing level; if it exists, ask whether the user intended to update it instead.
3. Check `index.html` for the level module import list and confirm it does not already reference `./Levels/<level-name>.js`.
4. Use the format in nearby `Levels/*.js` files. Keep this change to the new level's base structure.

## 3. Create the base level

Use the requested name for the level's `name`, JavaScript variable, filename, and `window.Levels` key. Add:

- A `cameras` array containing an orthographic camera with `distance: 5` and `elevation: 25`, and a perspective camera with `distance: 11`. Set both cameras' `target` to `{ x: centerX, y: 1, z: centerZ }`, using the calculated footprint center.
- A white ambient light: `{ type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.3 }`.
- Exactly one player instance, with `y: 5`, centered in the level footprint, and the dimensions/rotation used by the existing player instance format (`width: 1`, `depth: 1`, `height: 2`, zero rotation).

Center the footprint consistently with the tile grid: for each dimension of `n` tiles, use tile-center coordinates from `-Math.floor((n - 1) / 2)` through that start plus `n - 1`. Place the player at the arithmetic midpoint of those coordinates in X and Z. This centers the player for both odd and even dimensions. Do not add tiles, walls, doors, portals, or other entities in this step.

Follow the level module registration pattern:

```js
window.LevelName = LevelName;
window.Levels = window.Levels || {};
window.Levels.LevelName = LevelName;
```

Replace `LevelName` with the confirmed identifier.

## 4. Register the level in `index.html`

Add `import './Levels/<level-name>.js';` to the level imports in `index.html`, alongside the other `Levels/*.js` imports and in the same ordering convention. Add exactly one reference; preserve existing imports and unrelated content. If the level is already imported, do not add a duplicate.

## 5. Use the entity-specific skills

Do not implement tile, wall, or door placement in this skill. For each feature the user accepted in step 1, invoke the corresponding skill after creating and validating the base level. Follow its full workflow, including its own required questions, confirmations, and validation; do not guess missing types, layouts, sides, or destinations:

- [level-tiles](../level-tiles/SKILL.md) for floor tiles.
- [level-doors](../level-doors/SKILL.md) for doors, thresholds, portals, and door lights.
- [level-walls](../level-walls/SKILL.md) for walls.

Apply requested features in this order: floor tiles, doors, then walls, so the wall workflow can account for any requested door openings. Do not run a feature skill for a feature the user declined. If a feature is accepted but its skill's required details are not confirmed, pause that feature and ask rather than making assumptions.

## 6. Validate and report

- Run `node --check` on the new level file.
- Verify the level name and global registration match the file name.
- Verify `index.html` imports `./Levels/<level-name>.js` exactly once.
- Verify both default camera configurations and their targets match the footprint center.
- Verify there is exactly one ambient light and one player, with the player at the calculated center and `y: 5`.
- Include the validations and results reported by each entity-specific skill that was used.
- Report the file, dimensions, player coordinates, and validation result. State which optional features were created and mention any declined or unconfirmed feature that was left out.
