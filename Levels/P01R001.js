const P01R001 = {
  name: 'P01R001',
  cameras: [
    { type: 'orthographic',elevation: 25, distance: 5, target: { x: 0, y: 1, z: 0 } },
    { type: 'perspective', distance: 11, target: { x: 0, y: 1, z: 0 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 35, g: 65, b: 110 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: -3.95, y: 7, z: 0.5 }, 
      target: { x: -3.95, y: 0, z: 0.5 }, 
      color: { r: 98, g: 98, b: 64 },
      angle: 15 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 10,
    },
    { type: 'spot', 
      position: { x: 0.5, y: 8, z: 0.5 }, 
      target: { x: -0.5, y: 0, z: 0.5 }, 
      blinking: { minSeg: 3, maxSeg: 10 },
      color: { r: 65, g: 110, b: 150 },
      angle: 40 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 15,
    },
    //{ type: 'point', position: { x: 4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: -0.5, y: 3, z: -1.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: -3.75, y: 5, z: 0.5, width: 1, depth: 1, height: 2 ,rotation: { x: 0, y: -90, z: 0 } },
    //Portales
    { type: 'Portal', name: 'Portal_Este_X4.25_Z0.5', x: 4.25, y: 0.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 180, z: 0 }, portal: { level: 'P01R006', door: 'Portal_Oeste_X-3.25_Z0.5' } },
    { type: 'Portal', name: 'Portal_Norte_X-0.5_Z-1.25', x: -0.5, y: 0.5, z: -1.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R002', door: 'Portal_Sur_X0.5_Z4.25' } },
    //Puertas
    { type: 'CaveDoor', name: 'CaveDoor_Este_X3.75_Z0.5', x: 3.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveDoor', name: 'CaveDoor_Norte_X-0.5_Z-0.75', x: -0.5, y: 0.5, z: -0.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: -90, z: 0 } },
    //Suelo
    { type: 'Tile', name: 'Tile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-2_Z1', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-3_Z1', x: -3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-4_Z1', x: -4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X3_Z1', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X4_Z1_Door', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-2_Z0', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-3_Z0', x: -3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-4_Z0', x: -4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X3_Z0', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X4_Z0_Door', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X-1_Z-1_Door', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X0_Z-1_Door', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    // Pared Sur
    { type: 'CaveWall', name: 'CaveWall_Sur_X-4_Z1.5', x: -4, y: 0.5, z: 1.5, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-3_Z1.5', x: -3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-2_Z1.5', x: -2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-1_Z1.5', x: -1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallFik', name: 'CaveWall_Sur_X0_Z1.5', x: 0, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X1_Z1.5', x: 1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X2_Z1.5', x: 2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X3_Z1.5', x: 3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    // Pared Oeste
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-4.5_Z1', x: -4.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-4.5_Z0', x: -4.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation:{ x:0, y: -90, z:0 } },
    // Pared Norte
    { type: 'CaveWall', name: 'CaveWall_Norte_X-4_Z-0.5', x: -4, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Norte_X-3_Z-0.5', x: -3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -180, z: 0 } },
    { type: 'CaveWallJoker', name: 'CaveWall_Norte_X-2_Z-0.5', x: -2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X1_Z-0.5', x: 1, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWallWindow_Norte_X2_Z-0.5', x: 2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X3_Z-0.5', x: 3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    // Ladrillos
    { type: 'Bricks', name: 'Bricks_Norte_X4_Z1', x: -3, y: 4.5, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Bricks', name: 'Bricks_Norte_X4_Z0', x: -3, y: 4.5, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Bricks', name: 'Bricks_Norte_X4_Z1', x: -3, y: 5.5, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Bricks', name: 'Bricks_Norte_X4_Z0', x: -3, y: 5.5, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Barras
    { type: 'Bar', name: 'Bar_Norte_X4_Z0', x: -4.4, y: 0.5, z: 0, width: 1, depth: 0.2, height: 4, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Bar', name: 'Bar_Norte_X4_Z1', x: -4.4, y: 0.5, z: 1, width: 1, depth: 0.2, height: 4, rotation: { x: 0, y: 0, z: 0 } },
    //tutorial
    { type: 'ShowTutorial', name: 'ShowTutorial_X0_Y0_Z0',  x: -2.75, y: 0.5, z: 0.5, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } , showMenu: { menu: 'TutorialInGame', dynamicTitle: 'THE BEGINNING', dynamicText: 'Remember to collect the batbag to pick up objects and batboots to jump.\nBe careful of enemies and traps.\nGood luck!' } }
  ]
};

window.P01R001 = P01R001;
window.Levels = window.Levels || {};
window.Levels.P01R001 = P01R001;
