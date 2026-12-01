const P01R007 = {
    name: 'P01R007',
    cameras: [
        { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
        { type: 'perspective', distance: 11, target: { x: 0.5, y: 1, z: 0.5 } }
    ],
    lights: [
        { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.3 },
        { type: 'point', position: { x: 0.5, y: 3, z: -4.5 }, color: { r: 255, g: 255, b: 255 } },
        { type: 'point', position: { x: 0.5, y: 3, z: 5.5 }, color: { r: 255, g: 255, b: 255 } }
    ],
    entities: [
        { type: 'Batman', name: 'Batman', x: 0.5, y: 1, z: 0.5 },
        { type: 'CaveTile', name: 'CaveTile_X0_Z-3', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z4', x: 0, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z-3', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z4', x: 1, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z-4_Door', x: 0, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z-4_Door', x: 1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z5_Door', x: 0, y: 0, z: 5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z5_Door', x: 1, y: 0, z: 5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveDoor', name: 'CaveDoor_Norte_X0.5_Z-3.75', x: 0.5, y: 0.5, z: -3.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'Portal', name: 'Portal_Norte_X0.5_Z-4.25', x: 0.5, y: 0.5, z: -4.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R006', door: 'Portal_Sur_X0.5_Z4.25' } },
        { type: 'CaveDoor', name: 'CaveDoor_Sur_X0.5_Z4.75', x: 0.5, y: 0.5, z: 4.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'Portal', name: 'Portal_Sur_X0.5_Z5.25', x: 0.5, y: 0.5, z: 5.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R008', door: 'Portal_Norte_X0.5_Z-3.25' } },
        { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-0.5_Z-3', x: -0.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Oeste_X-0.5_Z-2', x: -0.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Oeste_X-0.5_Z-1', x: -0.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-0.5_Z0', x: -0.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-0.5_Z1', x: -0.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Oeste_X-0.5_Z2', x: -0.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Oeste_X-0.5_Z3', x: -0.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-0.5_Z4', x: -0.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Este_X1.5_Z-3', x: 1.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Este_X1.5_Z-2', x: 1.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Este_X1.5_Z-1', x: 1.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Este_X1.5_Z0', x: 1.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Este_X1.5_Z1', x: 1.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Este_X1.5_Z2', x: 1.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Este_X1.5_Z3', x: 1.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Este_X1.5_Z4', x: 1.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        //Dog
        { type: 'Dog', name: 'Dog_X2_Y0.5_Z2', x: 0, y: 0.5, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }, patrol: { direction: 'north', turn: 'right' } }
    ]
};
window.P01R007 = P01R007;
window.Levels = window.Levels || {};
window.Levels.P01R007 = P01R007;
