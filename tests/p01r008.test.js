const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../thirdParty/three.js/three.cjs');
const definitions = require('../Entities/entities.json');
const context = vm.createContext({ window: {}, THREE });
for(const file of ['Levels/P01R007.js', 'Levels/P01R008.js', 'src/entities/characteristics/Collision.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
}
const levels = context.window.Levels;
const Collision = context.window.CollisionCharacteristic;
function bounds(definition, instance, position){
  return new Collision(definition.characteristics.collision).getBoundsAt({ instance }, position.x, position.y, position.z);
}

test('cada portal de P01R008 tiene una luz justo detras a altura 3', function(){
  const level = levels.P01R008;
  const lights = level.lights.filter(function(light){ return light.type === 'point'; });
  assert.equal(lights.length, 3);
  for(const [side, axis, otherAxis, direction, size] of [
    ['Norte', 'z', 'x', -1, 'depth'],
    ['Sur', 'z', 'x', 1, 'depth'],
    ['Este', 'x', 'z', 1, 'width']
  ]){
    const portal = level.entities.find(function(e){ return e.name.startsWith('Portal_' + side + '_'); });
    const matches = lights.filter(function(light){
      const offset = (light.position[axis] - portal[axis]) * direction;
      return light.position.y === 3 && light.position[otherAxis] === portal[otherAxis] &&
        offset > portal[size] / 2 && offset <= 0.25;
    });
    assert.equal(matches.length, 1, side);
  }
});

test('P01R008 tiene suelo 6 por 6, paredes y tres puertas centradas', function(){
  const entities = levels.P01R008.entities;
  const floor = entities.filter(function(e){ return e.type === 'CaveTile' && !e.name.endsWith('_Door'); });
  const coordinates = new Set(floor.map(function(e){ return e.x + ',' + e.z; }));
  assert.equal(floor.length, 36);
  assert.equal(coordinates.size, 36);
  for(let x = -2; x <= 3; x++) for(let z = -2; z <= 3; z++) assert.ok(coordinates.has(x + ',' + z));
  const thresholds = entities.filter(function(e){ return e.type === 'CaveTile' && e.name.endsWith('_Door'); });
  assert.equal(thresholds.length, 6);
  for(const x of [0, 1]){
    assert.ok(thresholds.some(function(e){ return e.x === x && e.z === -3 && e.y === 0; }));
    assert.ok(thresholds.some(function(e){ return e.x === x && e.z === 4 && e.y === 1; }));
  }
  for(const z of [0, 1]) assert.ok(thresholds.some(function(e){ return e.x === 4 && e.z === z && e.y === 0; }));
  const walls = entities.filter(function(e){ return e.type === 'CaveWall'; });
  assert.equal(walls.length, 18);
  for(let i = -2; i <= 3; i++){
    assert.equal(walls.filter(function(e){ return e.x === -2.5 && e.z === i; }).length, 1);
    for(const side of ['Norte', 'Sur', 'Este']){
      const count = walls.filter(function(e){ return e.name.startsWith('CaveWall_' + side + '_') && (side === 'Este' ? e.z : e.x) === i; }).length;
      assert.equal(count, i === 0 || i === 1 ? 0 : 1);
    }
  }
  const doors = entities.filter(function(e){ return e.type === 'CaveDoor'; });
  assert.equal(doors.length, 3);
  assert.ok(doors.some(function(e){ return e.x === 0.5 && e.z === -2.75 && e.y === 0.5; }));
  assert.ok(doors.some(function(e){ return e.x === 0.5 && e.z === 3.75 && e.y === 1.5; }));
  assert.ok(doors.some(function(e){ return e.x === 3.75 && e.z === 0.5 && e.y === 0.5 && e.rotation.y === 180; }));
  for(const side of ['Sur', 'Este']){
    const portal = entities.find(function(e){ return e.name.startsWith('Portal_' + side + '_'); });
    assert.equal(portal.portal.level, undefined);
    assert.equal(portal.y, side === 'Sur' ? 1.5 : 0.5);
  }
  const eastPortal = entities.find(function(e){ return e.name.startsWith('Portal_Este_'); });
  assert.deepEqual([eastPortal.x, eastPortal.z, eastPortal.rotation.y, eastPortal.width, eastPortal.depth], [4.25, 0.5, 180, 0.25, 1]);
  const players = entities.filter(function(e){ return e.type === 'Batman'; });
  assert.equal(players.length, 1);
  assert.deepEqual([players[0].x, players[0].y, players[0].z], [0.5, 1, 0.5]);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), /import '\.\/Levels\/P01R008\.js';/);
});

test('los portales entre P01R007 y P01R008 son reciprocos y tienen llegadas seguras', function(){
  const south = levels.P01R007.entities.find(function(e){ return e.name.startsWith('Portal_Sur_'); });
  const north = levels.P01R008.entities.find(function(e){ return e.name.startsWith('Portal_Norte_'); });
  assert.equal(south.portal.level, 'P01R008');
  assert.equal(north.portal.level, 'P01R007');
  for(const [source, destination] of [[south, north], [north, south]]){
    const playerBounds = bounds(definitions.Batman, {}, source.portal.position);
    const portalBounds = bounds(definitions.Portal, destination, destination);
    assert.equal(Collision.overlapsAny(playerBounds, portalBounds), false);
    const gap = Math.max(playerBounds[0].minZ - portalBounds[0].maxZ, portalBounds[0].minZ - playerBounds[0].maxZ);
    assert.ok(gap >= 0.01 - 1e-9);
    assert.ok(levels[source.portal.level].entities.some(function(tile){
      return tile.type === 'CaveTile' && bounds(definitions.CaveTile, tile, tile).some(function(bound){
        return Collision.overlaps2d(playerBounds[0], bound) && Math.abs(bound.maxY - playerBounds[0].minY) < 1e-9;
      });
    }));
    assert.equal(source.portal.direction.x, 0);
    assert.equal(source.portal.direction.z, destination.z < 0 ? 1 : -1);
  }
});
