const P01R014 = {
  name: 'P01R014',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 10, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.3 },
    { type: 'point', position: { x: -3.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 } },
    { type: 'point', position: { x: 4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 } },
    { type: 'point', position: { x: 0.5, y: 3, z: -3.5 }, color: { r: 255, g: 255, b: 255 } }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0.5, y: 1, z: -2.2 },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z-2', x: -2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z-1', x: -2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z0', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z1', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z2', x: -2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-2_Z3', x: -2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-2', x: -1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-1', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z2', x: -1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z3', x: -1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z-2', x: 2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z-1', x: 2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z2', x: 2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z3', x: 2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z-2', x: 3, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z-1', x: 3, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z0', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z1', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z2', x: 3, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X3_Z3', x: 3, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-3_Z0_Door', x: -3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-3_Z1_Door', x: -3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-3_Door', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-3_Door', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z4_Door', x: 0, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z4_Door', x: 1, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-2.5_Z-2', x: -2.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-2.5_Z-1', x: -2.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-2.5_Z2', x: -2.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-2.5_Z3', x: -2.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Este_X3.5_Z-2', x: 3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z-1', x: 3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z0', x: 3.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z1', x: 3.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z2', x: 3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Este_X3.5_Z3', x: 3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Norte_X-2_Z-2.5', x: -2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X-1_Z-2.5', x: -1, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X2_Z-2.5', x: 2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Norte_X3_Z-2.5', x: 3, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Sur_X-2_Z3.5', x: -2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-1_Z3.5', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X2_Z3.5', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Sur_X3_Z3.5', x: 3, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Doors
    { type: 'CaveDoor', name: 'CaveDoor_Oeste_X-2.75_Z0.5', x: -2.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Portal', name: 'Portal_Oeste_X-3.25_Z0.5', x: -3.25, y: 0.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R011', door: 'Portal_Este_X5.25_Z0.5' } },
    { type: 'CaveDoor', name: 'CaveDoor_Norte_X0.5_Z-2.75', x: 0.5, y: 0.5, z: -2.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'Portal', name: 'Portal_Norte_X0.5_Z-3.25', x: 0.5, y: 0.5, z: -3.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R013', door: 'Portal_Sur_X0.5_Z5.25' } },
    { type: 'CaveDoor', name: 'CaveDoor_Sur_X0.5_Z3.75', x: 0.5, y: 0.5, z: 3.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Portal', name: 'Portal_Sur_X0.5_Z4.25', x: 0.5, y: 0.5, z: 4.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R015', door: 'Portal_Norte_X0.5_Z-4.25' } },
    //DeadCake
    { type: 'DeadCake', name: 'DeadCake_SurOesteX2_Z1', x: 3, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_SurOesteX2_Z1', x: 2, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_SurOesteX2_Z1', x: 3, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    { type: 'DeadCake', name: 'DeadCake_NorOesteX2_Z1', x: 3, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorOesteX2_Z1', x: 2, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorOesteX2_Z1', x: 3, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    { type: 'DeadCake', name: 'DeadCake_SurEsteX2_Z1', x: -2, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_SurEsteX2_Z1', x: -2, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_SurEsteX2_Z1', x: -1, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: -1, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: 0, y: 0.5, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: 0, y: 0.5, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: 1, y: 0.5, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadCake', name: 'DeadCake_NorEsteaX2_Z1', x: 1, y: 0.5, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    //Sphere
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: 3, y: 1.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: 3, y: 1.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -2, y: 1.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -2, y: 1.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    //Dog
    { type: 'Dog', name: 'Dog_X-1_Y0.5_Z-0.5', x: -1, y: 0.5, z: 0.5, width: 1, depth: 1, height: 1,  rotation: { x: 0, y: 0, z: 0 }, patrol: { direction: 'north', turn: 'right' } },
    { type: 'Dog', name: 'Dog_X2_Y0.5_Z2', x: 2, y: 0.5, z: 0.5, width: 1, depth: 1, height: 1,  rotation: { x: 0, y: 0, z: 0 }, patrol: { direction: 'south', turn: 'right' } }
  ]
};

window.P01R014 = P01R014;
window.Levels = window.Levels || {};
window.Levels.P01R014 = P01R014;