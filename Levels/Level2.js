const Level2 = {
  name: 'Room02',
  cameras: { orthographicDistance: 5, perspectiveDistance: 8 },
  lights: [
    { type: 'ambient', color: { r: 255, g: 220, b: 180 } },
    { type: 'hemisphere' },
    { type: 'directional', position: { x: 0, y: 3, z: 0 }, color: { r: 255, g: 220, b: 180 } }
  ],
  entities: [
    { type: 'Batman', x: 0, y: 1, z: 0 },
    { type: 'Portal', x: 0.5, y: 0.5, z: -5.25, width: 1, depth: 0.25, height: 2, portal: { level: 'Level4', position: { x: 0.5, y: 0.55, z: 3.25 }, direction: { x: 0, z: -1 } } },
    { type: 'Portal', x: 0.5, y: 1, z: 4.25, width: 1, depth: 0.25, height: 2, portal: { level: 'Level1', position: { x: -0.45, y: 0.55, z: -0.50 }, direction: { x: 0, z: 1 } } },
    //Suelo
    { type: 'CaveTile', x: -1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', x: 0, y: 0, z: -5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0.5, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', x: 1, y: 0, z: -5, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0.5, z: 4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    { type: 'CaveTile', x: 2, y: 0, z: -4, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: -3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: -2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 2, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 3, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },

    //Puertas
    { type: 'CaveDoor', x: 0.5, y: 0.5, z: -4.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveDoor', x: 0.5, y: 1, z: 3.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 90, z: 0 } }
    ,//Paredes laterales
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: -4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: -4, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: -3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: -2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: -1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: 2, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2.5, y: 0.5, z: 3, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 180, z: 0 } },
    // Retornos en los extremos escalonados, dejando libre el paso de los portales
    { type: 'CaveWallPlaneSimple', x: -1, y: 0.5, z: -4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2, y: 0.5, z: -4.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2, y: 0.5, z: 3.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } }
  ]
};

window.Level2 = Level2;
window.Levels = window.Levels || {};
window.Levels.Level2 = Level2;