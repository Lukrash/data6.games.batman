const Level1 = {
  name: 'Room01',
  mapSize: 16,
  entities: [
    { type: 'Player', x: 0.5, y: 0, z: 0.5 },
    { type: 'Floor', x: -1, y: 0, z: -1, width: 1, depth: 1, height: 1 }, 
    { type: 'Floor', x: -1, y: 0, z: -2, width: 1, depth: 1, height: 1 }, 
    { type: 'Floor', x: -1, y: 0, z: -3, width: 1, depth: 1, height: 1 }, 
    { type: 'Floor', x: -1, y: 0, z: -4, width: 1, depth: 1, height: 1 }
  ]
};

window.Level1 = Level1;
