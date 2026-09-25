const Level2 = {
  name: 'Room02',
  cameras: { orthographicDistance: 5, perspectiveDistance: 8 },
  lights: [
    { type: 'ambient' },
    { type: 'hemisphere' },
    { type: 'directional', position: { x: 0, y: 3, z: 0 }, color: { r: 255, g: 220, b: 180 } }
  ],
  entities: [
    { type: 'Batman', x: 0, y: 1, z: 0 },
    { type: 'Portal', x: 3, y: 0, z: 0, width: 1, depth: 1, height: 2, portal: { level: 'Level1', position: { x: 2, y: 2, z: 0.5 } } },
    //Suelo
    { type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
    //Puertas
    { type: 'CaveDoor', x: 3.5, y: 0.5, z: 4.5, width: 1, depth: 0.1, height: 2, rotation: { x: 0, y: 90, z: 0 } },
    
  ]
};

window.Level2 = Level2;
window.Levels = window.Levels || {};
window.Levels.Level2 = Level2;