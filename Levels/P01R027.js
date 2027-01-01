const P01R027 = {
  name: 'P01R027',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 11, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: 2.5, y: 10, z: 2.5 }, 
      target: { x: 2.5, y: 0, z: 2.5 }, 
      color: { r: 255, g: 255, b: 255 },
      angle: 40 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 20,
    },
    { type: 'spot', 
      position: { x: 2.5, y: 10, z: -1.5 }, 
      target: { x: 2.5, y: 0, z: -1.5 }, 
      color: { r: 255, g: 255, b: 255 },
      angle: 40 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 20,
      blinking: { minSeg: 5, maxSeg: 10 }
    },
    { type: 'spot', 
      position: { x: -1.5, y: 10, z: -1.5 }, 
      target: { x: -1.5, y: 0, z: -1.5 }, 
      color: { r: 255, g: 255, b: 255 },
      angle: 40 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 20,
      blinking: { minSeg: 30, maxSeg: 40 }
    },
    { type: 'spot', 
      position: { x: -1.5, y: 10, z: 2.5 }, 
      target: { x: -1.5, y: 0, z: 2.5 }, 
      color: { r: 255, g: 255, b: 255 },
      angle: 40 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 20,
      blinking: { minSeg: 20, maxSeg: 22 }
    },
    { type: 'spot', 
      position: { x: 0, y: 8.5, z: 4}, 
      target: { x: 0, y: 4.5, z: 4 }, 
      color: { r: 255, g: 255, b: 255 },
      angle: 10 ,
      penumbra: 0.2,
      intensity: 80,
      decay: 2,
      distance: 4
    }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 4, y: 3, z: -3, width: 1, depth: 1, height: 2, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Tile', name: 'Tile_X5_Z0_Door', x: 5, y: 1, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Tile', name: 'Tile_X5_Z1_Door', x: 5, y: 1, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y0.5_Z0', x: 4.51, y: 0.5, z: 0, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'EyeWall', name: 'EyeWall_Este_Door_X4.51_Y0.5_Z1', x: 4.51, y: 0.5, z: 1, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabDoor', name: 'LabDoor_Este_X4.75_Z0.5', x: 4.75, y: 1.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'Portal', name: 'Portal_Este_X5.25_Z0.5', x: 5.25, y: 1.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 180, z: 0 }, portal: { level: 'P01R029', door: 'Portal_Oeste_X-4.25_Z0.5' }  },

    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z-3', x: -3.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Oeste_X-3.5_Z-2', x: -3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Oeste_X-3.5_Z-1', x: -3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall04', name: 'LabWall01_Oeste_X-3.5_Z0', x: -3.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z1', x: -3.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Oeste_X-3.5_Z2', x: -3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Oeste_X-3.5_Z3', x: -3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall04', name: 'LabWall01_Oeste_X-3.5_Z4', x: -3.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },

    { type: 'LabWall04', name: 'LabWall01_Este_X4.5_Z-3', x: 4.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Este_X4.5_Z-2', x: 4.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Este_X4.5_Z-1', x: 4.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Este_X4.5_Z2', x: 4.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Este_X4.5_Z3', x: 4.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z4', x: 4.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-3', x: 4.5, y: 4.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-2', x: 4.5, y: 4.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-1', x: 4.5, y: 4.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z0', x: 4.5, y: 4.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z1', x: 4.5, y: 4.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z2', x: 4.5, y: 4.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z3', x: 4.5, y: 4.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z4', x: 4.5, y: 4.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'LabWall04', name: 'LabWall01_Norte_X-3_Z-3.5', x: -3, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Norte_X-2_Z-3.5', x: -2, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Norte_X-1_Z-3.5', x: -1, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X0_Z-3.5', x: 0, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall04', name: 'LabWall01_Norte_X1_Z-3.5', x: 1, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Norte_X2_Z-3.5', x: 2, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Norte_X3_Z-3.5', x: 3, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X4_Z-3.5', x: 4, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
   
    { type: 'LabWall01', name: 'LabWall01_Sur_X-3_Z4.5', x: -3, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Sur_X-2_Z4.5', x: -2, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Sur_X-1_Z4.5', x: -1, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall04', name: 'LabWall01_Sur_X0_Z4.5', x: 0, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X1_Z4.5', x: 1, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall02', name: 'LabWall01_Sur_X2_Z4.5', x: 2, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall03', name: 'LabWall01_Sur_X3_Z4.5', x: 3, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall04', name: 'LabWall01_Sur_X4_Z4.5', x: 4, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: 4, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: 3, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: 2, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: 1, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: 0, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: -1, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: -2, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'InvisibleWall', name: 'LabWall01_Sur_X4_Z4.5', x: -3, y: 4.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Portal inferior
    { type: 'Portal', name: 'Portal_X-4.25_Z0.5', x: 0, y: -3, z: 0, width: 8, depth: 8, height: 0.25, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R026', coordY: 8 } },
    //Portal superior
    { type: 'Portal', name: 'Portal_X-4.25_Z0.5', x: 0, y: 10, z: 0, width: 8, depth: 8, height: 0.25, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R028', coordY: 1.5 } },
    
    //Conveyor Tile
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: -3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: -2, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: -1, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: 0, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: 1, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: 2, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    { type: 'ConveyorTile', name: 'ConveyorTile_X0_Z0', x: 4, y: 0.5, z: 3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 180, z: 0 }, conveyor: { direction: 'south' } },
    //Platform
    { type: 'Platform', name: 'Platform_X1_Z1', x: 4, y: 0.5, z: 4, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }, elevator: { speed: 1.5, minY: 0.2, maxY: 7}},
    { type: 'Platform', name: 'Platform_X1_Z1', x: -3, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X1_Z1', x: 3, y: 3.5, z: 4, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X1_Z1', x: 2, y: 3.5, z: 4, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X1_Z1', x: 1, y: 3.5, z: 4, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }, disappearTrap: { boundingBox: { width: 0.5, height: 0.2, depth: 1, offset: { y: 1 } } } },
    { type: 'Platform', name: 'Platform_X1_Z1', x: 0, y: 3.5, z: 4, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //BatBelt
    { type: 'BatBelt', name: 'BatBelt_X2_Y1_Z1', x: 0, y: 4.5, z: 4, width: 1, depth: 1, height: 1, 
      powerUp: { hudId: 'hud-batbelt', fixed: true, characteristics: [{ name: 'gravity', active: true, accelerationDown: 3 }, { name: 'jump', active: true, height: 1.2, distance: 2 }] } ,
      showMenu: { menu: 'TutorialInGame', dynamicTitle: 'THE BATBELT', dynamicText: 'This is a low gravity device which halves the speed of descent' }  
    },
    
  ]
};

window.P01R027 = P01R027;
window.Levels = window.Levels || {};
window.Levels.P01R027 = P01R027;
