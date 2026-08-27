const LevelExample = {
  name: 'RoomDummy',
  mapSize: 16,
  entities: [
    { type: 'Player', x: 0.5, y: 0, z: 0.5 },
    { type: 'ModelObj', x: 0, y: 10, z: 0 },
    { type: 'ModelGlb', x: 5, y: 10, z: 0 },
    { type: 'Enemy', x: -6, y: 0, z: -6 }, 
    { type: 'Enemy', x: 2, y: 0, z: -6 }, 
    { type: 'Enemy', x: 6, y: 0, z: -1 }, 
    { type: 'Enemy', x: -6, y: 0, z: 4 }, 
    { type: 'Enemy', x: 2, y: 0, z: 6 }, 
    { type: 'Enemy', x: 6, y: 0, z: 6 },
    { type: 'Building', x: -5, y: 0, z: -4, width: 2, depth: 2, height: 2 }, 
    { type: 'Building', x: 0, y: 0, z: -5, width: 3, depth: 2, height: 3 }, 
    { type: 'Building', x: 5, y: 0, z: -3, width: 2, depth: 3, height: 1.5 }, 
    { type: 'Building', x: -4, y: 0, z: 1, width: 2.5, depth: 2, height: 2.5 }, 
    { type: 'Building', x: 4, y: 0, z: 1, width: 2, depth: 2, height: 2 }, 
    { type: 'Building', x: -1, y: 0, z: 5, width: 3, depth: 2, height: 1.5 }, 
    { type: 'Building', x: 5, y: 0, z: 5, width: 2, depth: 2, height: 3 }
  ]
};

window.LevelExample = LevelExample;
