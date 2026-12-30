const P02R005 = {
  name: 'P02R005',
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
    { type: 'point', position: { x: 0.5, y: 3, z: 5.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.5, decay:0.5 },
    //{ type: 'point', position: { x: 4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: 0.5, y: 3, z: -3.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: 0.5, y: 3, z: 4.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0.5, y: 0.5, z: -2 },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z-2', x: -2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z-1', x: -2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z0', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z1', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z2', x: -2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-2_Z3', x: -2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z-2', x: -1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z-1', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z0', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z1', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z2', x: -1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X-1_Z3', x: -1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z-2', x: 2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z-1', x: 2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z0', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z1', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z2', x: 2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X2_Z3', x: 2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z-2', x: 3, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z-1', x: 3, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z0', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z1', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z2', x: 3, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X3_Z3', x: 3, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_Z-2', x: -2.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_Z-1', x: -2.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_Z0', x: -2.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_ZZ1', x: -2.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_Z2', x: -2.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Oeste_X-2.5_Z3', x: -2.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'BricksWall', name: 'BricksWall_Norte_X-2_Z-2.5', x: -2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X-1_Z-2.5', x: -1, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X0_Z-2.5', x: -0, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_XX1_Z-2.5', x: 1, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X2_Z-2.5', x: 2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X3_Z-2.5', x: 3, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'BricksWall', name: 'BricksWall_Este_X-1_Z3.5', x: 3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Este_X0_Z3.5', x: 3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Este_X3_Z3.5', x: 3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Este_X3_Z-2.5', x: 3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    
    { type: 'BricksWall', name: 'BricksWall_Norte_X-2_Z-2.5', x: -2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X-1_Z-2.5', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X2_Z-2.5', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'BricksWall', name: 'BricksWall_Norte_X3_Z-2.5', x: 3, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    
    //Doors
    { type: 'TeethDoor', name: 'TeethDoor_Sur_X0.5_Z-2.75', x: 0.5, y: 0.5, z: 3.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Portal', name: 'Portal_Sur_X0.5_Z-3.25', x: 0.5, y: 0.5, z: 4.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P02R001', door: 'Portal_Norte_X0.5_Z-4.25' } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-3_Door', x: 0, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-3_Door', x: 1, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'TeethDoor', name: 'TeethDoor_Este_X0.5_Z-2.75', x: 3.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'Portal', name: 'Portal_Este_X0.5_Z-3.25', x: 4.25, y: 0.5, z: 0.5, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P02R006', door: 'Portal_Norte_X0.5_Z-4.25' } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-3_Door', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-3_Door', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    //DeadCake
    { type: 'Zeta', name: 'Zeta_SurOesteX2_Z1', x: 2, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_SurOesteX2_Z1', x: 2, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_SurOesteX2_Z1', x: 3, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'Zeta', name: 'Zeta_NorOesteX2_Z1', x: 2, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_NorOesteX2_Z1', x: 2, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_NorOesteX2_Z1', x: 3, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    { type: 'Zeta', name: 'Zeta_SurEsteX2_Z1', x: -1, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_SurEsteX2_Z1', x: -2, y: 0.5, z: 2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_SurEsteX2_Z1', x: -1, y: 0.5, z: 3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },

    { type: 'Zeta', name: 'Zeta_NorEsteaX2_Z1', x: -1, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_NorEsteaX2_Z1', x: -1, y: 0.5, z: -2, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Zeta', name: 'Zeta_NorEsteaX2_Z1', x: -2, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    
    //Cloud
    { type: 'Cloud', name: 'Cloud_1', x: 0, y: 0.5, z: 0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
]
};

window.P02R005 = P02R005;
window.Levels = window.Levels || {};
window.Levels.P02R005 = P02R005;