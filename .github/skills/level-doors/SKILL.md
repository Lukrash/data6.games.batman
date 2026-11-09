---
name: level-doors
description: "Create or update doors in this game's JavaScript level files. Use when placing, moving, rotating, linking, or correcting level doors, doorways, thresholds, or their portals."
argument-hint: "Level file, door type, wall side and position, and destination if applicable"
---

# Creating and Updating Level Doors

Use this workflow for doors in `Levels/*.js`. Preserve unrelated entities, level settings, and existing user changes. Do not create a complete level or change another level unless the request requires it.

## 1. Ask for the level, sides and door type

1. As the first step, read `Entities/entities.json` and list the names of all definitions whose top-level `type` is `"door"`. Use those names as the available door types; do not rely on a hard-coded list.
2. Before inspecting or editing the level, ask the user together which level to modify, on which sides (`oeste`, `este`, `norte`, or `sur`) doors are needed, and which of the listed door types to use. Ask even when these values were already supplied, offering them for confirmation. Use the question tool when available.
3. Proceed only after the user confirms a level, valid sides and an available door type. If the user declines or the answer is invalid, do not choose defaults or modify files; explain what is needed.

## 2. Inspect and confirm the request

1. Read the confirmed level, its floor and perimeter walls, and any existing doors and portals. Check the chosen definition's dimensions and collision behavior. Consult `.github/agents/levelCreator.agent.md` for the project's level layout conventions.
2. Identify each door's transverse center coordinate, elevation, and whether it should have a functional destination or remain unlinked. Reuse an existing door's settings when updating it; ask for missing details that cannot be inferred. Do not assume a door is centered or overwrite an existing destination.
3. If a link is requested, inspect the destination level and door. Obtain the destination level name, entry position, and facing direction. Ask before inventing a destination, its entry point, or a reciprocal doorway.

## 3. Place the doorway

- Follow the existing level's elevation, floor and wall layout; levels can use different heights and door dimensions. Do not blindly replace existing instance dimensions or collision definitions.
- For a new standard ground-level doorway, place the door center `0.25` units outside the floor boundary. Use door `rotation.y`: west `0`, east `180`, north `-90`, south `90`. Use the project's neighboring entries for the other dimensions and position values.
- A standard doorway spans two perimeter wall segments. Remove only walls that obstruct the requested opening and avoid duplicate or floating wall segments. Preserve other walls and doors.
- Where needed for a new doorway, add two threshold tiles of the existing floor type, immediately outside the boundary under the door, at transverse coordinates `center - 0.5` and `center + 0.5`. Follow the existing floor height, tile format and `_Door` naming convention. Do not duplicate existing threshold tiles or change the main floor layout.
- Name instances consistently with the level, such as `CaveDoor_Oeste_X-2.75_Z0.5`. When moving or replacing an existing door, update its related doorway elements as needed without leaving duplicates.

## 4. Configure the portal

- Preserve the existing portal when it is already correct. When a portal is needed, place it `0.5` units outward from the door center. Standard portal dimensions are `width: 0.25, depth: 1` for west/east and `width: 1, depth: 0.25` for north/south; use the existing level's height and elevation. Portal `rotation.y` is west `0`, east `180`, north/south `0`. Follow the level's instance format and `Portal_<Borde>_X..._Z...` naming.
- A configured destination uses `portal: { level: '...', position: { x, y, z }, direction: { x, z } }`. Position the arrival inside the destination room at floor level, clear of the destination portal, and face toward the interior. Confirm values against the actual destination layout.
- `portal: {}` is an unlinked portal, not a working transition. Preserve intentionally unlinked portals unless linking is requested. For a requested two-way connection, configure and verify the reciprocal destination in the other level; do not silently alter unrelated links.

## 5. Validate

- Check the door side, position, rotation, elevation, opening, thresholds and portal against the requested layout. Verify that every created instance has a valid type and that no doorway elements overlap or are duplicated.
- For each functional link, verify that the destination exists, the arrival is clear of the destination portal, the facing points inward, and any requested return link leads back correctly.
- Run `node --check` on every modified level file. Run relevant existing tests when the change affects gameplay or transitions.
- Report the modified levels, door placement, link status and validation results. Explicitly identify any remaining unlinked portal or limitation.
