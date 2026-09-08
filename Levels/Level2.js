const Level2 = {
  name: 'Room02',
  mapSize: 16,
  entities: [
    //El Player debe estar definido siempre en todos los niveles aunque se colocara donde indique el Portal del que provenga
    { type: 'Player', x: -3, y: 0, z: 0 },
    { type: 'Portal', x: 3, y: 0, z: 0, width: 1, depth: 1, height: 2, portal: { level: 'Level1', position: { x: 2, y: 2, z: 0.5 } } },
    { type: 'Building', x: 0, y: 0, z: -3, width: 2, depth: 2, height: 1.5 },
    { type: 'Building', x: 3, y: 0, z: 3, width: 2, depth: 2, height: 2 }
  ]
};

window.Level2 = Level2;
window.Levels = window.Levels || {};
window.Levels.Level2 = Level2;