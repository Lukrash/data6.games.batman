const LevelExample = {
  name: 'RoomDummy',
  cameras: { distance: 12 },
  entities: [
    { type: 'ModelObj', x: 0, y: 10, z: 0 },
    { type: 'ModelGlb', x: 5, y: 10, z: 0 },
    { type: 'Enemy', x: -6, y: 0, z: -6 }, 
    { type: 'Enemy', x: 2, y: 0, z: -6 }, 
    { type: 'Enemy', x: 6, y: 0, z: -1 }, 
    { type: 'Enemy', x: -6, y: 0, z: 4 }, 
    { type: 'Enemy', x: 2, y: 0, z: 6 }, 
    { type: 'Enemy', x: 6, y: 0, z: 6 },
  ]
};

window.LevelExample = LevelExample;
