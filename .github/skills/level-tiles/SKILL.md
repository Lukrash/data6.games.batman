---
name: level-tiles
description: "Create or update floor tiles in this game's JavaScript level files. Use when laying out, filling, counting, or correcting level tiles, floors, tile grids, or tile coordinates."
argument-hint: "Level file or name, tile dimensions or coordinates, and tile type if known"
---

# Creating Level Floor Tiles

Use this workflow to add or correct floor-tile entities in the game's `Levels/*.js` files. Keep the change limited to the requested floor layout; do not generate walls, doors, portals, characters, or other level content unless asked.

## 1. Inspect the level and available tile types

1. Locate and read the requested level file and inspect its `entities` array before editing. If the level does not exist, clarify whether the user wants a complete new level module or only a tile layout; do not invent the rest of a level.
2. Read `Entities/entities.json` to confirm which entity definitions have top-level `"type": "tile"` and use their definition names as instance `type` values.
3. If the level already has floor tiles of one consistent type, use that type unless the user requests another. If the type is not clear, ask the user to choose from the available tile definitions; do not guess.
4. Preserve all existing entities and level settings outside the requested tile changes.

## 2. Confirm the layout inputs

- For a rectangular floor, obtain its positive integer width in X and depth in Z. If either is missing, ask before generating tiles.
- For an irregular floor, use the exact coordinates or shape supplied by the user. Ask for the missing footprint details rather than filling gaps by assumption.
- If the user supplies explicit coordinates, preserve them. Otherwise center each rectangular dimension independently on the origin: for `n` tiles, use integer centers from `-Math.floor((n - 1) / 2)` through that start plus `n - 1`. For example, six tiles occupy `-2` through `3`.
- Keep any existing doorway thresholds or other specially named tiles intact unless the user asks to change them. Do not count threshold tiles as part of the requested main-floor dimensions.

## 3. Write tile instances

Follow the project's level-file format and nearby tile entries. A standard floor tile uses:

```js
{ type: 'Tile', name: 'Tile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
```

Replace `Tile` in both `type` and `name` with the selected definition name, such as `CaveTile`, when appropriate. For each floor coordinate, write one explicit object inside the level's `entities` array. Use the `X` and `Z` coordinate values in the name, matching nearby naming conventions. Do not use loops, generated spreads, or runtime code to create tile entities.

## 4. Validate the result

- Check that every requested coordinate has exactly one tile and that no tile was added outside the requested footprint.
- For a rectangle, verify the main floor has exactly `width * depth` unique X/Z positions and covers the complete grid.
- Verify tile `type`, position, and dimensions/rotation match the selected type and the surrounding project convention.
- Run `node --check` on every modified level file.
- Report the level file, tile type, dimensions or footprint, and tile count. Call out any assumptions or validation issue.
