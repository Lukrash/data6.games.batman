const P02R001 = {
  name: 'P02R001',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 11, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 35, g: 65, b: 110 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: 0, y: 6, z: 2 }, 
      target: { x: 0, y: 0, z: 2.5 }, 
      blinking: { minSeg: 2, maxSeg: 15 },
      color: { r: 65, g: 110, b: 150 },
      angle: 50 ,
      penumbra: 0.3,
      intensity: 80,
      decay: 2,
      distance: 10,
    },
    { type: 'spot', 
      position: { x: 0, y: 6, z: -3 }, 
      target: { x: 0, y: 0, z: -3.5 },
      color: { r: 65, g: 110, b: 150 },
      angle: 50 ,
      penumbra: 0.3,
      intensity: 80,
      decay: 2,
      distance: 10,
    }
    //{ type: 'point', position: { x: 0.5, y: 3, z: -4.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 },
    //{ type: 'point', position: { x: 0.5, y: 3, z: 5.5 }, color: { r: 255, g: 255, b: 255 }, intensity: 1, decay:1 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0, y: 1, z: 0 },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-3', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-2', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-1', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z0', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z1', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z2', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z3', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z4', x: 0, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-3', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-2', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-1', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z0', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z1', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z2', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z3', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z4', x: 1, y: 0, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z-4_Door', x: 0, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z-4_Door', x: 1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z5_Door', x: 0, y: 0, z: 5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z5_Door', x: 1, y: 0, z: 5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'TeethDoor', name: 'TeethDoor_Oeste_X0.5_Z-3.75', x: -0.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Portal', name: 'Portal_Oeste_X0.5_Z-4.25', x: -1.5, y: 0.5, z: 0, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: -90, z: 0 }, portal: { } },
    { type: 'CobblestoneTile', name: 'CaveTile_X0_Z5_Door', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CobblestoneTile', name: 'CaveTile_X1_Z5_Door', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'TeethDoor', name: 'TeethDoor_Norte_X0.5_Z-3.75', x: 0.5, y: 0.5, z: -3.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'Portal', name: 'Portal_Norte_X0.5_Z-4.25', x: 0.5, y: 0.5, z: -4.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: {level: 'P02R005', door: 'Portal_Sur_X0.5_Z-3.25'  } },
    
    { type: 'TeethDoor', name: 'TeethDoor_Sur_X0.5_Z4.75', x: 0.5, y: 0.5, z: 4.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'Portal', name: 'Portal_Sur_X0.5_Z5.25', x: 0.5, y: 0.5, z: 5.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P02R002', door: 'Portal_Norte_X0.5_Z-3.25' } },
    
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z-3', x: -0.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z-2', x: -0.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z-1', x: -0.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z2', x: -0.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z3', x: -0.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Oeste_X-0.5_Z4', x: -0.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z-3', x: 1.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z-2', x: 1.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z-1', x: 1.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z0', x: 1.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z1', x: 1.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z2', x: 1.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z3', x: 1.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'FenceWall', name: 'CaveWall_Este_X1.5_Z4', x: 1.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
  ]
};

window.P02R001 = P02R001;
window.Levels = window.Levels || {};
window.Levels.P02R001 = P02R001;
