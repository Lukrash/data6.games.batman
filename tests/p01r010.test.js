const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../thirdParty/three.js/three.cjs');
const definitions = require('../Entities/entities.json');

const context = vm.createContext({ window: {}, THREE });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R010.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R004.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Collision.js'), 'utf8'), context);
const level = context.window.Levels.P01R010;

test('P01R010 tiene suelo 8 por 6, perímetro y dos puertas centradas', function(){
  const entities = level.entities;
  const floor = entities.filter(function(e){ return e.type === 'CaveTile' && !e.name.endsWith('_Door'); });
  const coordinates = new Set(floor.map(function(e){ return e.x + ',' + e.z; }));
  assert.equal(floor.length, 48);
  assert.equal(coordinates.size, 48);
  for(let x = -3; x <= 4; x++) for(let z = -2; z <= 3; z++) assert.ok(coordinates.has(x + ',' + z));

  const thresholds = entities.filter(function(e){ return e.type === 'CaveTile' && e.name.endsWith('_Door'); });
  assert.deepEqual(Array.from(thresholds, function(e){ return e.x + ',' + e.z; }).sort(), ['-4,0', '-4,1', '5,0', '5,1']);

  const walls = entities.filter(function(e){ return e.type === 'CaveWall'; });
  assert.equal(walls.length, 24);
  for(const x of [-3.5, 4.5]){
    const sideWalls = walls.filter(function(e){ return e.x === x; });
    assert.deepEqual(Array.from(sideWalls, function(e){ return e.z; }).sort(function(a, b){ return a - b; }), [-2, -1, 2, 3]);
  }
  assert.equal(walls.filter(function(e){ return e.z === -2.5; }).length, 8);
  assert.equal(walls.filter(function(e){ return e.z === 3.5; }).length, 8);

  const doors = entities.filter(function(e){ return e.type === 'CaveDoor'; });
  assert.equal(doors.length, 2);
  assert.ok(doors.some(function(e){ return e.x === -3.75 && e.z === 0.5 && e.rotation.y === 0; }));
  assert.ok(doors.some(function(e){ return e.x === 4.75 && e.z === 0.5 && e.rotation.y === 180; }));
  const portals = entities.filter(function(e){ return e.type === 'Portal'; });
  assert.equal(portals.length, 2);
  assert.equal(portals.find(function(e){ return e.name.startsWith('Portal_Este_'); }).portal.level, undefined);
  assert.equal(portals.find(function(e){ return e.name.startsWith('Portal_Oeste_'); }).portal.level, 'P01R004');

  const batman = entities.filter(function(e){ return e.type === 'Batman'; });
  assert.equal(batman.length, 1);
  assert.deepEqual([batman[0].x, batman[0].y, batman[0].z], [0.5, 1, 0.5]);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /import '\.\/Levels\/P01R010\.js';/);
});

test('los portales entre P01R010 y P01R004 son recíprocos y tienen llegadas seguras', function(){
  const collision = context.window.CollisionCharacteristic;
  const west = level.entities.find(function(e){ return e.name.startsWith('Portal_Oeste_'); });
  const east = context.window.Levels.P01R004.entities.find(function(e){ return e.name.startsWith('Portal_Este_'); });
  for(const [source, target, destinationName, direction] of [[west, east, 'P01R004', -1], [east, west, 'P01R010', 1]]){
    assert.equal(source.portal.level, destinationName);
    assert.equal(source.portal.direction.x, direction);
    assert.equal(source.portal.direction.z, 0);
    const position = source.portal.position;
    const playerBounds = new collision(definitions.Batman.characteristics.collision).getBoundsAt({ instance: {} }, position.x, position.y, position.z);
    const portalBounds = new collision(definitions.Portal.characteristics.collision).getBoundsAt({ instance: target }, target.x, target.y, target.z);
    assert.equal(collision.overlapsAny(playerBounds, portalBounds), false);
    const gap = Math.max(playerBounds[0].minX - portalBounds[0].maxX, portalBounds[0].minX - playerBounds[0].maxX);
    assert.ok(gap >= 0.01 - 1e-9);
    const entities = context.window.Levels[destinationName].entities;
    assert.ok(entities.some(function(e){
      if(!['Tile', 'CaveTile'].includes(e.type)) return false;
      const tileBounds = new collision(definitions[e.type].characteristics.collision).getBoundsAt({ instance: e }, e.x, e.y, e.z);
      return tileBounds.some(function(b){ return collision.overlaps2d(playerBounds[0], b) && Math.abs(b.maxY - playerBounds[0].minY) < 1e-9; });
    }));
    for(const entity of entities){
      if(entity.type === 'Batman' || entity.type === 'Portal') continue;
      const definition = definitions[entity.type];
      if(!definition || !definition.characteristics.collision) continue;
      const entityBounds = new collision(definition.characteristics.collision).getBoundsAt({ instance: entity }, entity.x, entity.y, entity.z);
      assert.equal(collision.overlapsAny(playerBounds, entityBounds), false, destinationName + ': ' + entity.name);
    }
  }
});

test('la puerta oeste está elevada y EyeWall cubre el hueco hasta el suelo', function(){
  const entities = level.entities;
  const westDoor = entities.find(function(e){ return e.name.startsWith('CaveDoor_Oeste_'); });
  const eastDoor = entities.find(function(e){ return e.name.startsWith('CaveDoor_Este_'); });
  const westPortal = entities.find(function(e){ return e.name.startsWith('Portal_Oeste_'); });
  const eastPortal = entities.find(function(e){ return e.name.startsWith('Portal_Este_'); });
  const thresholds = entities.filter(function(e){ return e.type === 'CaveTile' && e.name.endsWith('_Door'); });
  const eyeWalls = entities.filter(function(e){ return e.type === 'EyeWall'; });
  const collision = context.window.CollisionCharacteristic;
  function bounds(e){
    return new collision(definitions[e.type].characteristics.collision).getBoundsAt({ instance: e }, e.x, e.y, e.z);
  }

  assert.equal(westDoor.y, 1.5);
  assert.equal(westPortal.y, 1.5);
  assert.equal(eastDoor.y, 0.5);
  assert.equal(eastPortal.y, 0.5);
  assert.ok(thresholds.every(function(e){ return e.y === (e.x === -4 ? 1 : 0); }));
  assert.equal(eyeWalls.length, 2);
  assert.deepEqual(Array.from(eyeWalls, function(e){ return e.z; }).sort(), [0, 1]);
  const floor = entities.find(function(e){ return e.type === 'CaveTile' && e.x === -3 && e.z === 0; });
  const floorTop = bounds(floor)[0].maxY;
  const doorBottom = Math.min(...bounds(westDoor).map(function(b){ return b.minY; }));
  for(const wall of eyeWalls){
    const box = bounds(wall)[0];
    assert.equal(wall.x, -3.51);
    assert.equal(wall.rotation.y, 0);
    assert.equal(box.minY, floorTop);
    assert.equal(box.maxY, doorBottom);
  }
  for(const tile of thresholds.filter(function(e){ return e.x === -4; })){
    assert.equal(bounds(tile)[0].maxY, doorBottom);
  }
});
