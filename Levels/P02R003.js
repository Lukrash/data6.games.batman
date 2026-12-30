const P02R003 = {
  name: 'P02R003',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 10, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 35, g: 65, b: 110 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: 0, y: 6, z: 0 }, 
      target: { x: -0.5, y: 0, z: 0.5 },
      blinking: { minSeg: 2, maxSeg: 15 },
      color: { r: 65, g: 110, b: 150 },
      angle: 60 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 10,
    },
    { type: 'point', position: { x: -4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.5, decay: 0.5 },
    { type: 'point', position: { x: 0.5, y: 3, z: -4.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.5, decay: 0.5 },
    //{ type: 'point', position: { x: 4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: 0.5, y: 3, z: -3.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: 0.5, y: 3, z: 4.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0.5, y: 0.5, z: -2 },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z-2', x: -2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z-1', x: -2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z0', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z1', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z2', x: -2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-2_Z3', x: -2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z-2', x: -1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z-1', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z2', x: -1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X-1_Z3', x: -1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z-2', x: 2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z-1', x: 2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z2', x: 2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X2_Z3', x: 2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z-2', x: 3, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z-1', x: 3, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z0', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z1', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z2', x: 3, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z3', x: 3, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'CircleTile', name: 'CaveTile_X0_Z-3', x: -2, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-3', x: -1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z-3', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-3', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z-3', x: 2, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-3', x: 3, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'CircleTile', name: 'CaveTile_X3_Z0', x: -3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z1', x: -3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z2', x: -3, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z3', x: -3, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z3', x: -4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X3_Z3', x: -4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X4_Z-1', x: -3, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X4_Z-2', x: -3, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'CircleTile', name: 'CaveTile_X0_Z-3_Door', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-3_Door', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X0_Z-3_Door', x: 0, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CircleTile', name: 'CaveTile_X1_Z-3_Door', x: 1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    

    { type: 'AsylumWall01', name: 'CaveWall_Sur_X-2_Z3.5', x: -3, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Sur_X-2_Z3.5', x: -2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall02', name: 'CaveWall_Sur_X-1_Z3.5', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Sur_X0_Z3.5', x: -0, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Sur_X1_Z3.5', x: 1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall02', name: 'CaveWall_Sur_X2_Z3.5', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Sur_X3_Z3.5', x: 3, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'AsylumWall01', name: 'CaveWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'AsylumWall02', name: 'CaveWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'AsylumWall02', name: 'CaveWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'AsylumWall01', name: 'CaveWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'AsylumWall01', name: 'CaveWall_Norte_X3_Z3.5', x: -3, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    
    { type: 'AsylumWall01', name: 'CaveWall_Oeste_X3_Z3.5', x: -2.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    

    //Doors
    { type: 'HornsDoor', name: 'CaveDoor_Norte_X0.5_Z-2.75', x: 3.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'Portal', name: 'Portal_Norte_X0.5_Z-3.25', x: 4.5, y: 0.5, z: 0.5, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 90, z: 0 }, portal: { level: 'P02R001', door: 'Portal_Sur_X0.5_Z5.25' } },
    
    { type: 'Portal', name: 'Portal_Oeste_X-3.5_Z0.5', x: -3.5, y: 0.5, z: 0.5, width: 2, depth: 0.25, height: 2, rotation: { x: 0, y: 90, z: 0 }, portal: { level: 'P02R002', door: 'Portal_Este_X0.5_Z-3.25' } },
    { type: 'Portal', name: 'Portal_Norte_X-3.5_Z0.5', x: 0.5, y: 0.5, z: -3.5, width: 2, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P02R004', door: 'Portal_Sur_X0.5_Z-3.25' } },
    

    //DeadCake
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: 3, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: 2, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: 3, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: -3, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: -3, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    { type: 'DeadSphere', name: 'DeadCake_NorOesteX2_Z1', x: 3, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorOesteX2_Z1', x: 2, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorOesteX2_Z1', x: 3, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorOesteX2_Z1', x: 3, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorOesteX2_Z1', x: 2, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    
    
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: -3, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurOesteX2_Z1', x: -3, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    

    { type: 'DeadSphere', name: 'DeadCake_SurEsteX2_Z1', x: -2, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurEsteX2_Z1', x: -2, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_SurEsteX2_Z1', x: -1, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -1, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -2, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'DeadSphere', name: 'DeadCake_NorEsteaX2_Z1', x: -1, y: 0.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    //Sphere
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: 3, y: 1.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: 3, y: 1.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -2, y: 1.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -2, y: 1.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -3, y: 1.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -3, y: 1.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: -2, y: 1.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Sphere', name: 'Sphere_SurOesteX2_Z1', x: 3, y: 1.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    //Lion
    { type: 'Lion', name: 'Lion_X2_Z2', x: 2, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
  
]
};

window.P02R003 = P02R003;
window.Levels = window.Levels || {};
window.Levels.P02R003 = P02R003;