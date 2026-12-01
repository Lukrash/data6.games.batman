const P01R023 = {
    name: 'P01R023',
    cameras: [
        { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 2, z: 0.5 } },
        { type: 'perspective', distance: 11, target: { x: 0.5, y: 2, z: 0.5 } }
    ],
    lights: [
        { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.3 },
        { type: 'point', position: { x: -4.5, y: 7, z: 0.5 }, color: { r: 255, g: 255, b: 255 } },
        { type: 'point', position: { x: 5.5, y: 5, z: 0.5 }, color: { r: 255, g: 255, b: 255 } }
    ],
    entities: [
        { type: 'Batman', name: 'Batman', x: 0.5, y: 5, z: 0.5, width: 1, depth: 1, height: 2, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-3_Z0', x: -3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-3_Z1', x: -3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-2_Z0', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-2_Z1', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X3_Z0', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X3_Z1', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X4_Z0', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X4_Z1', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-4_Z0_Door', x: -4, y: 4, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X-4_Z1_Door', x: -4, y: 4, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y0.5_Z0', x: -3.51, y: 0.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y0.5_Z1', x: -3.51, y: 0.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y1.5_Z0', x: -3.51, y: 1.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y1.5_Z1', x: -3.51, y: 1.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y2.5_Z0', x: -3.51, y: 2.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y2.5_Z1', x: -3.51, y: 2.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y3.5_Z0', x: -3.51, y: 3.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Oeste_Door_X-3.51_Y3.5_Z1', x: -3.51, y: 3.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveDoor', name: 'CaveDoor_Oeste_X-3.75_Z0.5', x: -3.75, y: 4.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'Portal', name: 'Portal_Oeste_X-4.25_Z0.5', x: -4.25, y: 4.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R022', door: 'Portal_Este_X5.25_Z0.5' } },
        { type: 'CaveTile', name: 'CaveTile_X5_Z0_Door', x: 5, y: 2, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'CaveTile', name: 'CaveTile_X5_Z1_Door', x: 5, y: 2, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y0.5_Z0', x: 4.51, y: 0.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y0.5_Z1', x: 4.51, y: 0.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y1.5_Z0', x: 4.51, y: 1.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y1.5_Z1', x: 4.51, y: 1.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveDoor', name: 'CaveDoor_Este_X4.75_Z0.5', x: 4.75, y: 2.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'Portal', name: 'Portal_Este_X5.25_Z0.5', x: 5.25, y: 2.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 180, z: 0 }, portal: {} },
        { type: 'CaveWallWindow', name: 'CaveWall_Norte_X-3_Z-0.5', x: -3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Norte_X-2_Z-0.5', x: -2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Norte_X-1_Z-0.5', x: -1, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Norte_X0_Z-0.5', x: 0, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Norte_X1_Z-0.5', x: 1, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Norte_X2_Z-0.5', x: 2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Norte_X3_Z-0.5', x: 3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Norte_X4_Z-0.5', x: 4, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Sur_X-3_Z1.5', x: -3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Sur_X-2_Z1.5', x: -2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Sur_X-1_Z1.5', x: -1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Sur_X0_Z1.5', x: 0, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Sur_X1_Z1.5', x: 1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Sur_X2_Z1.5', x: 2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWall', name: 'CaveWall_Sur_X3_Z1.5', x: 3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        { type: 'CaveWallWindow', name: 'CaveWall_Sur_X4_Z1.5', x: 4, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        //PowerUps
        { type: 'BatPowerUp', name: 'PowerUp_X1_Y1_Z1', x: 3, y: 0.5, z: 1, width: 1, depth: 1, height: 1, powerUp: { characteristic: 'speed', steps: 99 } },
        //ElephantFoot
        { type: 'ElephantFoot', name: 'ElephantFoot_X0_Z0', x: 0, y: 0.6, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 45, z: 0 } },
        //BatBelt
        { type: 'BatBelt', name: 'BatBelt_X2_Y1_Z1', x: -2, y: 0.5, z: 1, width: 1, depth: 1, height: 1, powerUp: { characteristic: 'planning', steps: null } },
        //SugarBowl
        { type: 'SugarBowl', name: 'SugarBowl_X1_Z1', x: 1, y: 0.51, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
        //Teapot
        { type: 'Teapot', name: 'Teapot_X-1_Z1', x: -1, y: 0.51, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: -90, z: 0 } }
    ]
};
window.P01R023 = P01R023;
window.Levels = window.Levels || {};
window.Levels.P01R023 = P01R023;
