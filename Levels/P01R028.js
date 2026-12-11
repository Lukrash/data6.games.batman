const P01R028 = {
  name: 'P01R028',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 11, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.3 }
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 4, y: 5, z: -3, width: 1, depth: 1, height: 2, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z-3', x: -3.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z-2', x: -3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z-1', x: -3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z0', x: -3.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z1', x: -3.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z2', x: -3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z3', x: -3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Oeste_X-3.5_Z4', x: -3.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z-3', x: 4.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z-2', x: 4.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z-1', x: 4.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z0', x: 4.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z1', x: 4.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z2', x: 4.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z3', x: 4.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Este_X4.5_Z4', x: 4.5, y: 0.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-3', x: 4.5, y: 4.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-2', x: 4.5, y: 4.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z-1', x: 4.5, y: 4.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z0', x: 4.5, y: 4.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z1', x: 4.5, y: 4.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z2', x: 4.5, y: 4.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z3', x: 4.5, y: 4.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'InvisibleWall', name: 'InvisibleWall_Este_X4.5_Z4', x: 4.5, y: 4.5, z: 4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    
    { type: 'LabWall01', name: 'LabWall01_Norte_X-3_Z-3.5', x: -3, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X-2_Z-3.5', x: -2, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X-1_Z-3.5', x: -1, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X0_Z-3.5', x: 0, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X1_Z-3.5', x: 1, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X2_Z-3.5', x: 2, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X3_Z-3.5', x: 3, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Norte_X4_Z-3.5', x: 4, y: 0.5, z: -3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X-3_Z4.5', x: -3, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X-2_Z4.5', x: -2, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X-1_Z4.5', x: -1, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X0_Z4.5', x: 0, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X1_Z4.5', x: 1, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X2_Z4.5', x: 2, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X3_Z4.5', x: 3, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'LabWall01', name: 'LabWall01_Sur_X4_Z4.5', x: 4, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Portal inferior
    { type: 'Portal', name: 'Portal_X-4.25_Z0.5', x: 0, y: -1, z: 0, width: 8, depth: 8, height: 0.25, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R027', coordY: 8 } },
    //Platform
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: -3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: -2, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: -1, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: 0, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: 1, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: 2, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: 3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},
    { type: 'Platform', name: 'Platform_X0_Z0', x: 4, y: 0.5, z: 4, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 }},

    { type: 'Platform', name: 'Platform_X0_Z0', x: -1, y: 0.5, z: -0, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X0_Z0', x: -2, y: 0.5, z: 0, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X0_Z0', x: -2, y: 0.5, z: -3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'Platform', name: 'Platform_X0_Z0', x: -3, y: 0.5, z: -3, width: 0.95, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //SugarBowl
    { type: 'SugarBowl', name: 'SugarBowl_X1_Z1', x: 4, y: 1.51, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //Teapot
    { type: 'Teapot', name: 'Teapot_X-1_Z1', x: 4, y: 1.51, z: -0, width: 1, depth: 1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    //JokerHead
    { type: 'JokerHead', name: 'JokerHead_X0_Y0_Z0', x: -3, y: 1.5, z: -3, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 },
      showMenu: { menu: 'TutorialInGame', messageType: 'easterEgg', dynamicTitle: 'EASTER EGG', dynamicText: 'You have discovered an Easter Egg!\nMaybe there are more hidden throughout the game, collect all of them to obtain the 100% completion.\nGood luck!' } 
    }
  ]
};

window.P01R028 = P01R028;
window.Levels = window.Levels || {};
window.Levels.P01R028 = P01R028;
