---
name: level-walls
description: "Create or update walls in this game's JavaScript level files. Use when building, filling, replacing, moving, rotating, or correcting level walls, perimeter walls, wall segments, or door openings."
argument-hint: "Level file, wall type, sides or coordinates, and openings if known"
---

# Creating and Updating Level Walls

Use this workflow for walls in `Levels/*.js`. Limit changes to the requested walls; preserve unrelated entities, level settings, doors, portals, floors, and existing user changes. Do not invent a complete level when only walls are requested.

## 1. Inspect the level and confirm the layout

1. Read the requested level's `entities` array, floor footprint, existing walls, doors and portals. If the level is missing, clarify whether a complete level or only a wall layout is wanted.
2. Read `Entities/entities.json` and use definition names whose top-level `type` is `wall` as instance `type` values. Check the actual collision boxes and model orientation; instance dimensions alone do not necessarily describe the collision volume.
3. Determine the requested wall type, sides or exact segments, elevation, and intended openings. Reuse an unambiguous existing wall type and local settings unless instructed otherwise; ask if multiple types or the layout are ambiguous. Preserve existing window-wall variants unless changing them is requested.
4. For a perimeter, derive the boundary from the main floor footprint, excluding doorway threshold tiles. For an irregular or incomplete footprint, ask for the intended boundaries rather than filling gaps by assumption. Consult `.github/agents/levelCreator.agent.md` for the project's level-layout conventions.

## 2. Place or update wall segments

- For the standard unit-tile grid, position each perimeter wall center half a tile beyond the outermost tile center: west/east at `minX - 0.5` / `maxX + 0.5`, north/south at `minZ - 0.5` / `maxZ + 0.5`. Along each side, use the corresponding perimeter tile centers as segment positions. Adapt this to the actual floor dimensions and any explicit coordinates supplied by the user.
- Follow the existing level's wall dimensions, height, elevation and `rotation` when consistent. Standard instances often use `width: 1`, `depth: 0.1`, `height: 1`, and `y: 0.5`, but collision boxes and levels can differ. Existing levels and documented rotation conventions are not always identical: verify the chosen model's orientation and local examples instead of applying an unverified universal rotation.
- Leave existing door openings unobstructed. A standard doorway replaces two perimeter segments, but check the actual door geometry and existing layout rather than assuming every opening is standard. Do not remove doors, portals or threshold tiles.
- Write one explicit entity object per segment in the level's `entities` array, following the surrounding format and names such as `LabWall04_Este_X4.5_Z-1`. Do not add runtime loops, generated spreads or duplicate segments. Preserve intentionally different wall types and heights outside the requested change.
- Preserve existing openings, irregular boundaries and partial wall layouts unless the request explicitly asks to change them. If completing a perimeter would close an unexplained opening, ask first.

## 3. Validate

- Verify each requested side or coordinate is covered exactly as specified, with no duplicate or unintended segments, gaps, obstructed doorways or overlapping wall corners. For a complete perimeter, compare each side against its floor-edge segments, excluding intended openings.
- Confirm each instance's definition, coordinates, rotation, dimensions and elevation against the requested layout and local conventions. Check actual collision boxes when assessing door clearance and wall alignment; do not silently normalize differing collision heights.
- Run `node --check` on each modified level file. Run relevant existing tests when the change affects collision or gameplay, and inspect visually if feasible.
- Report the modified level, wall types, affected sides or coordinates, segment count, preserved openings and validation results. State any assumptions or validation limitations.
