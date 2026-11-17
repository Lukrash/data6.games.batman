---
name: level-doors
description: "Create or update doors in this game's JavaScript level files. Use when placing, moving, rotating, linking, or correcting level doors, doorways, thresholds, or their portals."
argument-hint: "Level file, door and threshold tile types, wall side and position, and destination level and Portal_* name if applicable"
---

# Creating and Updating Level Doors

Use this workflow for doors in `Levels/*.js`. Preserve unrelated entities, level settings, and existing user changes. Do not create a complete level or change another level unless the request requires it.

## 1. Ask for the level, sides and types

1. As the first step, read `Entities/entities.json` and list the names of all definitions whose top-level `type` is `"door"` and those whose top-level `type` is `"tile"`. Use those names as the available door and threshold tile types; do not rely on hard-coded lists.
2. Before inspecting or editing the level, ask the user together which level to modify, on which sides (`oeste`, `este`, `norte`, or `sur`) doors are needed, which listed door type to use, and which listed tile type to use for the thresholds. Allow a common tile type or a selection for each door. Ask even when these values were already supplied, offering them for confirmation. Use the question tool when available.
3. Proceed only after the user confirms a level, valid sides, an available door type, and an available threshold tile type for every requested door. If the user declines or the answer is invalid, do not choose defaults or modify files; explain what is needed.

## 2. Inspect and confirm the request

1. Read the confirmed level, its floor and perimeter walls, and any existing doors and portals. Check the chosen definition's dimensions and collision behavior. Consult `.github/agents/levelCreator.agent.md` for the project's level layout conventions.
2. Identify each door's transverse center coordinate, elevation, and whether it should have a functional destination or remain unlinked. Reuse an existing door's settings when updating it; ask for missing details that cannot be inferred. Do not assume a door is centered or overwrite an existing destination.
3. If a link is requested, inspect the destination level and identify the exact destination `Portal_*` instance by name. Obtain the destination level name and portal name. Ask before inventing a destination, destination portal, or reciprocal doorway; entry coordinates and facing are inferred by the game and should not be configured in the level.

## 3. Place the doorway

- Follow the existing level's elevation, floor and wall layout; levels can use different heights and door dimensions. Do not blindly replace existing instance dimensions or collision definitions.
- For a new standard ground-level doorway, place the door center `0.25` units outside the floor boundary. Use door `rotation.y`: west `0`, east `180`, north `-90`, south `90`. Use the project's neighboring entries for the other dimensions and position values.
- A standard doorway spans two perimeter wall segments. Remove only walls that obstruct the requested opening and avoid duplicate or floating wall segments. Preserve other walls and doors.
- Where needed for a new doorway, add two threshold tiles of the confirmed type for that door, immediately outside the boundary under the door, at transverse coordinates `center - 0.5` and `center + 0.5`. Follow the existing tile format and `_Door` naming convention; position the tile surfaces at the doorway's lower edge using their actual collision geometry. Do not duplicate existing threshold tiles or change the main floor layout. Preserve existing thresholds when updating a door unless the user explicitly requests their replacement; ask how to resolve a conflict with the confirmed type rather than adding overlapping tiles.
- Whenever creating a door elevated above the main floor, fill the entire gap under it across the doorway width with `EyeWall` segments, from the floor's upper surface to the door's lower edge. Follow the elevated-door placement conventions in [level-walls](../level-walls/SKILL.md) without creating unrelated perimeter walls. Align each `EyeWall` with the threshold's edge nearest the center of the level, using the actual rotated collision bounds of both entities rather than their instance centers. This threshold-relative position replaces the wall-relative offset in `level-walls`. Reuse existing correctly placed segments and preserve the doorway and portal clearance.
- Calculate the fill using the actual collision geometry of the floor, door, and `EyeWall`; changing an instance's `height` does not necessarily change its collision box. If the gap cannot be filled exactly with the available geometry without overlap or obstruction, ask the user how to resolve it instead of leaving a gap or silently changing the door elevation.
- Name instances consistently with the level, such as `CaveDoor_Oeste_X-2.75_Z0.5`. When moving or replacing an existing door, update its related doorway elements as needed without leaving duplicates.

## 4. Configure the portal

- Preserve the existing portal when it is already correct. When a portal is needed, place it `0.5` units outward from the door center. Standard portal dimensions are `width: 0.25, depth: 1` for west/east and `width: 1, depth: 0.25` for north/south; use the existing level's height and elevation. Portal `rotation.y` is west `0`, east `180`, north/south `0`. Follow the level's instance format and `Portal_<Borde>_X..._Z...` naming.
- A configured destination uses only `portal: { level: '...', door: 'Portal_<Borde>_X..._Z...' }`. `door` is the exact name of the destination portal instance (`Portal_*`), not the physical `CaveDoor`/`LabDoor` instance.
- Do not configure arrival `position` or `direction`. On transition, the game resolves the named portal in the destination level, places the player just inside it using its position and normal dimension plus the player's collision extent and a small clearance, and faces the player inward according to the portal's side (`Oeste`, `Este`, `Norte`, `Sur`).
- `portal: {}` is an unlinked portal, not a working transition. Preserve intentionally unlinked portals unless linking is requested. For a requested two-way connection, configure and verify the reciprocal destination in the other level; do not silently alter unrelated links.
- For each door added, add a white point light behind its portal, whether linked or unlinked, to the level's `lights` array. Use `{ type: 'point', position: { x, y, z }, color: { r: 255, g: 255, b: 255 } }`. Align it with the portal's transverse coordinate and place it `0.25` units farther outward: west `x - 0.25`, east `x + 0.25`, north `z - 0.25`, south `z + 0.25`. Use `y: 3` as in `P01R008`, adjusting for the doorway's elevation where necessary. Reuse an existing matching light instead of duplicating it, and preserve unrelated lights.

## 5. Validate

- Check the door side, position, rotation, elevation, opening, thresholds and portal against the requested layout. Verify that every created instance has a valid type and that no doorway elements overlap or are duplicated.
- Verify new threshold tiles use the confirmed type for each door and their collision surfaces meet the doorway's lower edge.
- For each newly created elevated door, verify using collision bounds that `EyeWall` covers the full doorway width and the vertical gap from the floor surface to the door's lower edge, with each segment aligned to the threshold edge nearest the level center. Check for vertical gaps, duplicates, and overlap with the threshold, doorway, or portal.
- Verify that each added door's portal has one white point light in the correct outward position and at the appropriate elevation, without duplicate lights.
- For each functional link, verify that the destination level and named `Portal_*` instance exist. Verify the computed arrival is clear of the destination portal, supported at the portal's elevation, faces inward, and any requested return link leads back correctly.
- Run `node --check` on every modified level file. Run relevant existing tests when the change affects gameplay or transitions.
- Report the modified levels, door placement, link status and validation results. Explicitly identify any remaining unlinked portal or limitation.
