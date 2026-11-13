const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../thirdParty/three.js/three.cjs');
const definitions = require('../Entities/entities.json');

const context = vm.createContext({ window: {}, THREE });
for(const file of ['Levels/P01R011.js', 'Levels/P01R006.js', 'src/entities/characteristics/Collision.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
}
const level = context.window.Levels.P01R011;
const collision = context.window.CollisionCharacteristic;
function bounds(entity){
  return new collision(definitions[entity.type].characteristics.collision).getBoundsAt({ instance: entity }, entity.x, entity.y, entity.z);
}

test('P01R011 tiene suelo de 8 por 4 y perímetro completo con dos huecos', function(){
  const floor = level.entities.filter(function(e){ return e.type === 'CaveTile' && !e.name.endsWith('_Door'); });
  const coordinates = new Set(floor.map(function(e){ return e.x + ',' + e.z; }));
  assert.equal(floor.length, 32);
  assert.equal(coordinates.size, 32);
  for(let x = -3; x <= 4; x++) for(let z = -1; z <= 2; z++) assert.ok(coordinates.has(x + ',' + z));

  const walls = level.entities.filter(function(e){ return e.type === 'CaveWall'; });
  assert.equal(walls.length, 20);
  for(const x of [-3.5, 4.5]){
    assert.deepEqual(Array.from(walls.filter(function(e){ return e.x === x; }), function(e){ return e.z; }).sort(function(a, b){ return a - b; }), [-1, 2]);
  }
  for(const z of [-1.5, 2.5]){
    assert.deepEqual(Array.from(walls.filter(function(e){ return e.z === z; }), function(e){ return e.x; }).sort(function(a, b){ return a - b; }), [-3, -2, -1, 0, 1, 2, 3, 4]);
  }
  assert.equal(level.entities.filter(function(e){ return e.type === 'Batman'; }).length, 1);
  assert.equal(level.entities.filter(function(e){ return e.type === 'Platform'; }).length, 0);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /import '\.\/Levels\/P01R011\.js';/);
});

test('las puertas tienen umbrales y solo la puerta elevada tiene paredes inferiores', function(){
  const entities = level.entities;
  const floorTop = bounds(entities.find(function(e){ return e.type === 'CaveTile' && e.y === 0; }))[0].maxY;
  assert.equal(floorTop, 0.5);
  const thresholds = entities.filter(function(e){ return e.type === 'CaveTile' && e.name.endsWith('_Door'); });
  assert.equal(thresholds.length, 4);
  const eyes = entities.filter(function(e){ return e.type === 'EyeWall'; });
  assert.equal(eyes.length, 4);
  for(const [side, doorX, portalX, thresholdX, wallX, rotation, doorY] of [
    ['Oeste', -3.75, -4.25, -4, -3.51, 0, 2.5],
    ['Este', 4.75, 5.25, 5, 4.51, 180, 0.5]
  ]){
    const door = entities.find(function(e){ return e.type === 'CaveDoor' && e.name.includes(side); });
    const portal = entities.find(function(e){ return e.type === 'Portal' && e.name.includes(side); });
    assert.deepEqual([door.x, door.y, door.z, door.rotation.y], [doorX, doorY, 0.5, rotation]);
    assert.deepEqual([portal.x, portal.y, portal.z], [portalX, doorY, 0.5]);
    const sideTiles = thresholds.filter(function(e){ return e.x === thresholdX; });
    assert.deepEqual(Array.from(sideTiles, function(e){ return e.z; }).sort(), [0, 1]);
    for(const tile of sideTiles) assert.equal(bounds(tile)[0].maxY, door.y);
    const sideWalls = eyes.filter(function(e){ return e.x === wallX; });
    if(side === 'Este') assert.equal(sideWalls.length, 0);
    for(const z of [0, 1]){
      const column = sideWalls.filter(function(e){ return e.z === z; }).sort(function(a, b){ return a.y - b.y; });
      if(side === 'Este') continue;
      assert.equal(column.length, 2);
      assert.equal(bounds(column[0])[0].minY, floorTop);
      assert.equal(bounds(column[0])[0].maxY, bounds(column[1])[0].minY);
      assert.equal(bounds(column[1])[0].maxY, door.y);
    }
    for(const wall of eyes.concat(entities.filter(function(e){ return e.type === 'CaveWall'; }))){
      assert.equal(collision.overlapsAny(bounds(portal), bounds(wall)), false, portal.name + ': ' + wall.name);
    }
  }
  assert.equal(entities.find(function(e){ return e.name.startsWith('Portal_Este_'); }).portal.level, undefined);
});

test('la puerta este es accesible desde el suelo sin obstáculos', function(){
  for(const x of [4, 4.25, 4.5, 4.75, 5]){
    const player = new collision(definitions.Batman.characteristics.collision).getBoundsAt({ instance: {} }, x, 0.5, 0.5);
    for(const entity of level.entities){
      if(entity.type === 'Batman' || entity.type === 'Portal' || !definitions[entity.type].characteristics.collision) continue;
      assert.equal(collision.overlapsAny(player, bounds(entity)), false, 'x=' + x + ': ' + entity.name);
    }
    assert.ok(level.entities.some(function(e){
      return e.type === 'CaveTile' && bounds(e).some(function(b){ return collision.overlaps2d(player[0], b) && b.maxY === 0.5; });
    }));
  }
});

test('los portales con P01R006 son recíprocos y las llegadas están libres y apoyadas', function(){
  const west = level.entities.find(function(e){ return e.name.startsWith('Portal_Oeste_'); });
  const east = context.window.Levels.P01R006.entities.find(function(e){ return e.name.startsWith('Portal_Este_'); });
  for(const [source, target, destination, x, y, direction] of [
    [west, east, 'P01R006', 3.69, 0.5, -1],
    [east, west, 'P01R011', -3.69, 2.5, 1]
  ]){
    assert.equal(source.portal.level, destination);
    assert.deepEqual([source.portal.position.x, source.portal.position.y, source.portal.position.z], [x, y, 0.5]);
    assert.deepEqual([source.portal.direction.x, source.portal.direction.z], [direction, 0]);
    const player = new collision(definitions.Batman.characteristics.collision).getBoundsAt({ instance: {} }, x, y, 0.5);
    const portal = bounds(target);
    assert.equal(collision.overlapsAny(player, portal), false);
    const gap = Math.max(player[0].minX - portal[0].maxX, portal[0].minX - player[0].maxX);
    assert.ok(gap >= 0.01 - 1e-9);
    const destinationEntities = context.window.Levels[destination].entities;
    assert.ok(destinationEntities.some(function(e){
      return e.type === 'CaveTile' && bounds(e).some(function(b){ return collision.overlaps2d(player[0], b) && Math.abs(b.maxY - y) < 1e-9; });
    }));
    for(const entity of destinationEntities){
      if(entity.type === 'Batman' || entity.type === 'Portal' || !definitions[entity.type].characteristics.collision) continue;
      assert.equal(collision.overlapsAny(player, bounds(entity)), false, destination + ': ' + entity.name);
    }
  }
});
