const Level1 = {
  name: 'Room01',
  cameras: { orthographicDistance: 5, perspectiveDistance: 8 },
  lights: [
    { type: 'ambient' },
    { type: 'hemisphere' },
    { type: 'directional', position: { x: 0, y: 3, z: 0 }, color: { r: 255, g: 0, b: 0 } }
  ],
  entities: [
    { type: 'Batman', x: 0, y: 5, z: 0.5, width: 1, depth: 1, height: 2 ,rotation: { x: 0, y: 90, z: 0 } },
    //Portales
    { type: 'Portal', x: 4, y: 0.5, z: 0.5, width: 0.5, depth: 1, height: 2, portal: { level: 'Level2', position: { x: 0, y: 0.5, z: 0 } } },
    { type: 'Portal', x: -0.45, y: 0.5, z: -1.2, width: 1, depth: 0.5, height: 2, portal: { level: 'Level2', position: { x: 0, y: 0.5, z: 0 } } },
    //Puertas
    { type: 'CaveDoor', x: 3.75, y: 0.5, z: 0.5, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveDoor', x: -0.5, y: 0.5, z: -0.75, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 90, z: 0 } },
    //Suelo
    { type: 'CaveTile', x: 0, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 3, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 4, y: 0, z: 1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 1, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 2, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 3, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 4, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: -1, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveTile', x: 0, y: 0, z: -1, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    // Pared Oeste
    { type: 'CaveWallPlaneSimple', x: -4, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 0, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 1, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 3, y: 0.5, z: 1.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    // Pared Norte
    { type: 'CaveWallPlaneSimple', x: -4.5, y: 0.5, z: 1, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: 0, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -4.5, y: 0.5, z: 0, width: 1, depth: 0.1, height: 1, rotation:{ x:0, y: 0, z:0 } },
    // Pared Este
    { type: 'CaveWallPlaneSimple', x: -4, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: -2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 1, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 2, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },
    { type: 'CaveWallPlaneSimple', x: 3, y: 0.5, z: -0.5, width: 1, depth: 0.1, height: 1, rotation: { x: 0, y: -90, z: 0 } },

  ]
};

window.Level1 = Level1;
window.Levels = window.Levels || {};
window.Levels.Level1 = Level1;
