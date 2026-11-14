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
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R012.js'), 'utf8'), context);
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
  assert.equal(portals.find(function(e){ return e.name.startsWith('Portal_Este_'); }).portal.level, 'P01R012');
  assert.equal(portals.find(function(e){ return e.name.startsWith('Portal_Oeste_'); }).portal.level, 'P01R004');

  const batman = entities.filter(function(e){ return e.type === 'Batman'; });
  assert.equal(batman.length, 1);
  assert.deepEqual([batman[0].x, batman[0].y, batman[0].z], [0.5, 1, 0.5]);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /import '\.\/Levels\/P01R010\.js';/);
});

test('P01R012 tiene suelo SkewerTile de 6 por 8', function(){
  const floor = context.window.Levels.P01R012.entities.filter(function(e){ return e.type === 'SkewerTile'; });
  const positions = new Set(floor.map(function(e){ return e.x + ',' + e.z; }));
  assert.equal(floor.length, 48);
  assert.equal(positions.size, 48);
  for(let x = -2; x <= 3; x++) for(let z = -3; z <= 4; z++) assert.ok(positions.has(x + ',' + z));
});

test('P01R012 tiene puertas elevadas y enlace recíproco con P01R010', function(){
  const next = context.window.Levels.P01R012;
  const collision = context.window.CollisionCharacteristic;
  function bounds(e){
    return new collision(definitions[e.type].characteristics.collision).getBoundsAt({ instance: e }, e.x, e.y, e.z);
  }
  for(const [side, x, y, z, rotation, portalX, portalZ, tileX, tileZ] of [
    ['Oeste', -2.75, 3, 0.5, 0, -3.25, 0.5, -3, null],
    ['Sur', 0.5, 2.5, 4.75, 90, 0.5, 5.25, null, 5]
  ]){
    const door = next.entities.find(function(e){ return e.type === 'LabDoor' && e.name.startsWith('LabDoor_' + side + '_'); });
    const portal = next.entities.find(function(e){ return e.name.startsWith('Portal_' + side + '_'); });
    assert.deepEqual([door.x, door.y, door.z, door.rotation.y], [x, y, z, rotation]);
    assert.deepEqual([portal.x, portal.y, portal.z], [portalX, y, portalZ]);
    const tiles = next.entities.filter(function(e){ return e.type === 'Tile' && e.name.endsWith('_Door') && (tileX === null ? e.z === tileZ : e.x === tileX); });
    assert.equal(tiles.length, 2);
    assert.deepEqual(Array.from(tiles, function(e){ return tileX === null ? e.x : e.z; }).sort(), [0, 1]);
    for(const tile of tiles) assert.equal(bounds(tile)[0].maxY, y);
    const lightX = side === 'Oeste' ? portalX - 0.25 : portalX;
    const lightZ = side === 'Sur' ? portalZ + 0.25 : portalZ;
    assert.equal(next.lights.filter(function(light){ return light.type === 'point' && light.position.x === lightX && light.position.y === y + 2.5 && light.position.z === lightZ && light.color.r === 255 && light.color.g === 255 && light.color.b === 255; }).length, 1);
  }
  assert.equal(next.entities.filter(function(e){ return e.type === 'SkewerTile' && e.name.endsWith('_Door'); }).length, 0);
  assert.equal(next.entities.find(function(e){ return e.name.startsWith('Portal_Sur_'); }).portal.level, undefined);
  const west = next.entities.find(function(e){ return e.name.startsWith('Portal_Oeste_'); });
  const east = level.entities.find(function(e){ return e.name.startsWith('Portal_Este_'); });
  for(const [source, target, destination, x, y, direction] of [
    [west, east, level, 4.69, 0.5, -1],
    [east, west, next, -2.69, 3, 1]
  ]){
    assert.equal(source.portal.level, destination.name);
    assert.deepEqual([source.portal.position.x, source.portal.position.y, source.portal.position.z], [x, y, 0.5]);
    assert.deepEqual([source.portal.direction.x, source.portal.direction.z], [direction, 0]);
    const player = new collision(definitions.Batman.characteristics.collision).getBoundsAt({ instance: {} }, x, y, 0.5);
    assert.equal(collision.overlapsAny(player, bounds(target)), false);
    assert.ok(destination.entities.some(function(e){
      return e.name.endsWith('_Door') && bounds(e).some(function(b){ return collision.overlaps2d(player[0], b) && b.maxY === y; });
    }));
    for(const entity of destination.entities){
      if(entity.type === 'Batman' || entity.type === 'Portal' || !definitions[entity.type].characteristics.collision) continue;
      assert.equal(collision.overlapsAny(player, bounds(entity)), false, destination.name + ': ' + entity.name);
    }
  }
});

test('P01R012 tiene perímetro LabWall01 con huecos para las puertas', function(){
  const entities = context.window.Levels.P01R012.entities;
  const walls = entities.filter(function(e){ return e.type === 'LabWall01'; });
  const collision = context.window.CollisionCharacteristic;
  function bounds(e){
    return new collision(definitions[e.type].characteristics.collision).getBoundsAt({ instance: e }, e.x, e.y, e.z);
  }
  assert.equal(walls.length, 24);
  for(const [side, fixed, axis, coordinates, rotation] of [
    ['Oeste', -2.5, 'z', [-3, -2, -1, 2, 3, 4], -90],
    ['Este', 3.5, 'z', [-3, -2, -1, 0, 1, 2, 3, 4], 90],
    ['Norte', -3.5, 'x', [-2, -1, 0, 1, 2, 3], 180],
    ['Sur', 4.5, 'x', [-2, -1, 2, 3], 0]
  ]){
    const sideWalls = walls.filter(function(e){ return e.name.startsWith('LabWall01_' + side + '_'); });
    assert.deepEqual(Array.from(sideWalls, function(e){ return e[axis]; }).sort(function(a, b){ return a - b; }), coordinates);
    for(const wall of sideWalls){
      assert.equal(axis === 'z' ? wall.x : wall.z, fixed);
      assert.equal(wall.y, 0.5);
      assert.equal(wall.rotation.y, rotation);
      assert.equal(bounds(wall)[0].maxY, 4.5);
      for(const portal of entities.filter(function(e){ return e.type === 'Portal'; })){
        assert.equal(collision.overlapsAny(bounds(wall), bounds(portal)), false, wall.name);
      }
    }
  }
});

test('P01R012 coloca EyeWall al exterior de los umbrales', function(){
  const entities = context.window.Levels.P01R012.entities;
  const collision = context.window.CollisionCharacteristic;
  function bounds(e){
    return new collision(definitions[e.type].characteristics.collision).getBoundsAt({ instance: e }, e.x, e.y, e.z);
  }
  const walls = entities.filter(function(e){ return e.type === 'EyeWall'; });
  assert.equal(walls.length, 6);
  const floor = entities.find(function(e){ return e.type === 'SkewerTile'; });
  const floorTop = bounds(floor)[0].maxY;
  for(const [side, fixed, axis, levels] of [['Oeste', -3.565, 'z', 2], ['Sur', 5.565, 'x', 1]]){
    const door = entities.find(function(e){ return e.type === 'LabDoor' && e.name.startsWith('LabDoor_' + side + '_'); });
    const portal = entities.find(function(e){ return e.name.startsWith('Portal_' + side + '_'); });
    for(const coordinate of [0, 1]){
      const column = walls.filter(function(e){ return e.name.startsWith('EyeWall_' + side + '_') && e[axis] === coordinate; }).sort(function(a, b){ return a.y - b.y; });
      assert.equal(column.length, levels);
      const tile = entities.find(function(e){ return e.type === 'Tile' && e.name.endsWith('_Door') && e[axis] === coordinate && (side === 'Oeste' ? e.x === -3 : e.z === 5); });
      assert.equal(bounds(column[0])[0].minY, floorTop);
      for(let i = 0; i < column.length; i++){
        const wall = column[i];
        assert.equal(side === 'Oeste' ? wall.x : wall.z, fixed);
        assert.equal(wall.rotation.y, side === 'Oeste' ? 0 : 90);
        const wallBox = bounds(wall)[0];
        const tileBox = bounds(tile)[0];
        const gap = side === 'Oeste' ? tileBox.minX - wallBox.maxX : wallBox.minZ - tileBox.maxZ;
        assert.ok(Math.abs(gap - 0.01) < 1e-9);
        if(i) assert.equal(bounds(column[i - 1])[0].maxY, bounds(wall)[0].minY);
        for(const other of [door, portal, tile]) assert.equal(collision.overlapsAny(bounds(wall), bounds(other)), false);
      }
      assert.equal(bounds(tile)[0].minY - bounds(column[column.length - 1])[0].maxY, side === 'Oeste' ? 0 : 0.5);
      assert.equal(bounds(tile)[0].maxY, Math.min(...bounds(door).map(function(box){ return box.minY; })));
    }
  }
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
