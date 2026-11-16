const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../thirdParty/three.js/three.cjs');
const definitions = require('../Entities/entities.json');

const context = vm.createContext({ window: {}, THREE });
for(const file of ['Levels/P01R006.js', 'Levels/P01R007.js', 'src/entities/characteristics/Collision.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
}
const levels = context.window.Levels;
const Collision = context.window.CollisionCharacteristic;

function bounds(definition, instance, position){
  return new Collision(definition.characteristics.collision).getBoundsAt(
    { instance }, position.x, position.y, position.z
  );
}

test('P01R007 tiene suelo de 2 por 8, dos umbrales por puerta y paredes laterales', function(){
  const level = levels.P01R007;
  const mainTiles = level.entities.filter(function(entity){ return entity.type === 'CaveTile' && !entity.name.endsWith('_Door'); });
  const coordinates = new Set(mainTiles.map(function(tile){ return tile.x + ',' + tile.z; }));
  assert.equal(mainTiles.length, 16);
  assert.equal(coordinates.size, 16);
  for(const x of [0, 1]) for(let z = -3; z <= 4; z += 1) assert.ok(coordinates.has(x + ',' + z));
  const thresholds = level.entities.filter(function(entity){ return entity.type === 'CaveTile' && entity.name.endsWith('_Door'); });
  assert.equal(thresholds.length, 4);
  for(const x of [0, 1]) for(const z of [-4, 5]) assert.ok(thresholds.some(function(tile){ return tile.x === x && tile.z === z; }));
  const walls = level.entities.filter(function(entity){ return entity.type === 'CaveWall'; });
  assert.equal(walls.length, 16);
  for(const x of [-0.5, 1.5]) for(let z = -3; z <= 4; z += 1) assert.equal(walls.filter(function(wall){ return wall.x === x && wall.z === z; }).length, 1);
  const players = level.entities.filter(function(entity){ return entity.type === 'Batman'; });
  assert.equal(players.length, 1);
  assert.deepEqual([players[0].x, players[0].y, players[0].z], [0.5, 1, 0.5]);
  const south = level.entities.find(function(entity){ return entity.name === 'Portal_Sur_X0.5_Z5.25'; });
  assert.equal(south.portal.level, 'P01R008');
  assert.equal(south.portal.door, 'Portal_Norte_X0.5_Z-3.25');
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /import '\.\/Levels\/P01R007\.js';/);
});

test('los portales P01R006 y P01R007 son reciprocos por nombre de puerta', function(){
  const south = levels.P01R006.entities.find(function(entity){ return entity.name === 'Portal_Sur_X0.5_Z4.25'; });
  const north = levels.P01R007.entities.find(function(entity){ return entity.name === 'Portal_Norte_X0.5_Z-4.25'; });
  assert.equal(south.portal.level, 'P01R007');
  assert.equal(south.portal.door, north.name);
  assert.equal(north.portal.level, 'P01R006');
  assert.equal(north.portal.door, south.name);
});
