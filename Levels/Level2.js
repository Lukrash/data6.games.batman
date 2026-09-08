const Level2 = {
  name: 'Room02',
  cameraDistance: 12,
  entities: [
    //El Player debe estar definido siempre en todos los niveles aunque se colocara donde indique el Portal del que provenga
    { type: 'Player', x: 0, y: 1, z: 0 },
    { type: 'Portal', x: 3, y: 0, z: 0, width: 1, depth: 1, height: 2, portal: { level: 'Level1', position: { x: 2, y: 2, z: 0.5 } } },
    { type: 'CaveTile', x: 0, y: 0, z: 0, width: 1, depth: 0.5, height: 1, rotation: { x: 0, y: 90, z: 0 } },
  ]
};

window.Level2 = Level2;
window.Levels = window.Levels || {};
window.Levels.Level2 = Level2;