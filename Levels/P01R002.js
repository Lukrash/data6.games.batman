const P01R002 = {
  name: 'P01R002',
  cameras: [
    { type: 'orthographic',elevation: 25, distance: 5, target: { x: 0, y: 1, z: 0 } },
    { type: 'perspective', distance: 8, target: { x: 0, y: 1, z: 0 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 35, g: 65, b: 110 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: 0, y: 6, z: 2 }, 
      target: { x: 0, y: 0, z: 2.5 }, 
      blinking: { minSeg: 5, maxSeg: 22 },
      color: { r: 65, g: 110, b: 150 },
      angle: 50 ,
      penumbra: 0.3,
      intensity: 80,
      decay: 2,
      distance: 10,
    },
    { type: 'spot', 
      position: { x: 0, y: 6, z: -3 }, 
      target: { x: 0, y: 0, z: -3 }, 
      color: { r: 65, g: 110, b: 150 },
      angle: 50 ,
      penumbra: 0.3,
      intensity: 80,
      decay: 2,
      distance: 10,
    },
    //{ type: 'point', position: { x: 0.5, y: 3, z: -5.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1  },
    //{ type: 'point', position: { x: 0.5, y: 3, z: 4.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0, y: 5, z: -1 },
    { type: 'Portal', name: 'Portal_Norte_X0.5_Z-5.25', x: 0.5, y: 0.5, z: -5.25, width: 1, depth: 0.25, height: 2, portal: { level: 'P01R003', door: 'Portal_Sur_X0.5_Z4.25' } },
    { type: 'Portal', name: 'Portal_Sur_X0.5_Z4.25', x: 0.5, y: 1, z: 4.25, width: 1, depth: 0.25, height: 2, portal: { level: 'P01R001', door: 'Portal_Norte_X-0.5_Z-1.25' } },
    //Suelo
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-4', x: -1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-3', x: -1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-2', x: -1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z-1', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z2', x: -1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X-1_Z3', x: -1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', name: 'CaveTile_X0_Z-5_Door', x: 0, y: 0, z: -5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-4', x: 0, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-3', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X0_Z4_Door', x: 0, y: 0.5, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', name: 'CaveTile_X1_Z-5_Door', x: 1, y: 0, z: -5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-4', x: 1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-3', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z4_Door', x: 1, y: 0.5, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', name: 'CaveTile_X2_Z-4', x: 2, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z-3', x: 2, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z-2', x: 2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z-1', x: 2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z2', x: 2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X2_Z3', x: 2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    //Puertas
    { type: 'CaveDoor', name: 'CaveDoor_Norte_X0.5_Z-4.75', x: 0.5, y: 0.5, z: -4.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveDoor', name: 'CaveDoor_Sur_X0.5_Z3.75', x: 0.5, y: 1, z: 3.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 90, z: 0 } }
    ,//Paredes laterales
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Oeste_X-1.5_Z-4', x: -1.5, y: 0.5, z: -4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-1.5_Z-3', x: -1.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallRiddler', name: 'CaveWall_Oeste_X-1.5_Z-2', x: -1.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Oeste_X-1.5_Z-1', x: -1.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Oeste_X-1.5_Z0', x: -1.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-1.5_Z1', x: -1.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-1.5_Z2', x: -1.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Oeste_X-1.5_Z3', x: -1.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Este_X2.5_Z-4', x: 2.5, y: 0.5, z: -4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X2.5_Z-3', x: 2.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X2.5_Z-2', x: 2.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Este_X2.5_Z-1', x: 2.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Este_X2.5_Z0', x: 2.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X2.5_Z1', x: 2.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X2.5_Z2', x: 2.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Este_X2.5_Z3', x: 2.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    // Retornos en los extremos escalonados, dejando libre el paso de los portales
    { type: 'CaveWall', name: 'CaveWall_Norte_X-1_Z-4.5', x: -1, y: 0.5, z: -4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X2_Z-4.5', x: 2, y: 0.5, z: -4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-1_Z3.5', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X2_Z3.5', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Platform
    { type: 'Platform', name: 'Platform_X1_Z1', x: 1, y: 0.5, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X0_Z-1', x: 0, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X1_Z-3', x: 1, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Cyclops
    { type: 'Cyclop', name: 'Cyclop_X2_Z0', x: 0, y: 0.5, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Cyclop', name: 'Cyclop_X0_Z-2', x: 0, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 } }
  ]

};

window.P01R002 = P01R002;
window.Levels = window.Levels || {};
window.Levels.P01R002 = P01R002;