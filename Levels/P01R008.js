const P01R008 = {
  name: 'P01R008',
  cameras: [
    { type: 'orthographic', distance: 5, elevation: 25, target: { x: 0.5, y: 1, z: 0.5 } },
    { type: 'perspective', distance: 11, target: { x: 0.5, y: 1, z: 0.5 } }
  ],
  lights: [
    { type: 'ambient', color: { r: 35, g: 65, b: 110 }, intensity: 0.5 },
    { type: 'spot', 
      position: { x: 0, y: 6, z: 0 }, 
      target: { x: -0.5, y: 0, z: 0.5 }, 
      blinking: { minSeg: 2, maxSeg: 15 },
      color: { r: 65, g: 110, b: 150 },
      angle: 70 ,
      penumbra: 0.3,
      intensity: 70,
      decay: 2,
      distance: 10,
    }
    //{ type: 'point', position: { x: 0.5, y: 3, z: -3.5 }, color: { r: 255, g: 255, b: 255 } }, //Puerta Norte
    //{ type: 'point', position: { x: 0.5, y: 3, z: 4.5 }, color: { r: 255, g: 255, b: 255 } }, //Puerta Sur
    //{ type: 'point', position: { x: 4.5, y: 3, z: 0.5 }, color: { r: 255, g: 255, b: 255 } } //Puerta Este
  ],
  entities: [
    { type: 'Batman', name: 'Batman', x: 0.5, y: 5, z: 0.5 },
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
    { type: 'CaveTile', name: 'CaveTile_X0_Z-3_Door', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //{ type: 'CaveTile', name: 'CaveTile_X0_Z4_Door', x: 0, y: 1, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X1_Z-3_Door', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //{ type: 'CaveTile', name: 'CaveTile_X1_Z4_Door', x: 1, y: 1, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X4_Z0_Door', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', name: 'CaveTile_X4_Z1_Door', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveDoor', name: 'CaveDoor_Norte_X0.5_Z-2.75', x: 0.5, y: 0.5, z: -2.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'Portal', name: 'Portal_Norte_X0.5_Z-3.25', x: 0.5, y: 0.5, z: -3.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { level: 'P01R007', door: 'Portal_Sur_X0.5_Z5.25' } },
    //{ type: 'CaveDoor', name: 'CaveDoor_Sur_X0.5_Z3.75', x: 0.5, y: 1.5, z: 3.75, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //{ type: 'Portal', name: 'Portal_Sur_X0.5_Z4.25', x: 0.5, y: 1.5, z: 4.25, width: 1, depth: 0.25, height: 2, rotation: { x: 0, y: 0, z: 0 }, portal: { } },
    { type: 'CaveDoor', name: 'CaveDoor_Este_X3.75_Z0.5', x: 3.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'Portal', name: 'Portal_Este_X4.25_Z0.5', x: 4.25, y: 0.5, z: 0.5, width: 0.25, depth: 1, height: 2, rotation: { x: 0, y: 180, z: 0 }, portal: { level: 'P01R016', door: 'Portal_Oeste_X-4.25_Z0.5' } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-2.5_Z-2', x: -2.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Este_X3.5_Z-2', x: 3.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-2.5_Z-1', x: -2.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z-1', x: 3.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallJoker', name: 'CaveWall_Oeste_X-2.5_Z0', x: -2.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-2.5_Z1', x: -2.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Oeste_X-2.5_Z2', x: -2.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Este_X3.5_Z2', x: 3.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Oeste_X-2.5_Z3', x: -2.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Este_X3.5_Z3', x: 3.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Norte_X-2_Z-2.5', x: -2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Sur_X-2_Z3.5', x: -2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X-1_Z-2.5', x: -1, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallFik', name: 'CaveWall_Sur_X-1_Z3.5', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Norte_X2_Z-2.5', x: 2, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X2_Z3.5', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Norte_X3_Z-2.5', x: 3, y: 0.5, z: -2.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallWindow', name: 'CaveWall_Sur_X3_Z3.5', x: 3, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-2_Z3.5', x: 0, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWall', name: 'CaveWall_Sur_X-2_Z3.5', x: 1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //CylinderBricks
    { type: 'CylinderBricks', name: 'CylinderBricks_X0_Z4', x: 0, y: 0.5, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CylinderBricks', name: 'CylinderBricks_X0_Z4', x: 0, y: 1.5, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    //EyeWall
    //{ type: 'EyeWall', name: 'EyeWall_X0_Z4', x: 0, y: 0.49, z: 3.6, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //{ type: 'EyeWall', name: 'EyeWall_X0_Z4', x: 1, y: 0.49, z: 3.6, width: 0.1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //BatPowerUp
    { type: 'BatPowerUp', name: 'BatPowerUp_X1_Y0_Z0', x: -2, y: 0.5, z: -1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 }, 
      powerUp: { hudId: 'hud-spring-count', fixed: false, jumps: 1, characteristics: [{ name: 'jump', active: true, height: 2.2}] },
      showMenu: { menu: 'TutorialInGame', messageType: 'extrapower', dynamicTitle: 'EXTRA POWER', dynamicText: 'Batman is able to collect extra powers on his journey.\nThese powers are not everlasting but will help Batman do battle with the Henchmen.\nThe extra powers status is displayed on the bottom left hand side of the screen. There are four extra powers and a fifth neutralizing power which Batman must try and avoid.' } 
    },
    //JokerHead
    { type: 'JokerHead', name: 'JokerHead_X0_Y0_Z0', x: 0, y: 2.5, z: 1, width: 1, depth: 1, height: 1, rotation: { x: 0, y: 90, z: 0 },
      showMenu: { menu: 'TutorialInGame', messageType: 'easterEgg', dynamicTitle: 'EASTER EGG', dynamicText: 'You have discovered an Easter Egg!\nMaybe there are more hidden throughout the game, collect all of them to obtain the 100% completion.\nGood luck!' } 
     }
  ]
};

window.P01R008 = P01R008;
window.Levels = window.Levels || {};
window.Levels.P01R008 = P01R008;
