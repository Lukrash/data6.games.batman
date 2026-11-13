const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({
  window: { addEventListener: function(){} },
  THREE,
  document: { createElement: function(){ throw new Error('No renderer in tests'); }, getElementById: function(){ return { style: {} }; } },
  SmokeEffect: function(){ this.group = new THREE.Group(); },
  console: { error: function(){}, warn: function(){} }
});
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  Object.assign(context, context.window);
}
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Shield', 'Carry', 'Storable', 'PowerUp', 'Checkpoint']){
  load('src/entities/characteristics/' + name + '.js');
}
context.View3dCharacteristic = function(){};
context.View3dCharacteristic.prototype.load = function(){ return Promise.resolve(); };
load('src/entities/Entity.js');

const box = [{ boundingBox: { width: 1, height: 1, depth: 1 } }];
function patroller(options, instance){
  return new context.Entity({ type: 'p', characteristics: { collision: box, movement: { speed: 1 }, patrol: options }, visual: {} }, instance);
}
// Bloquea las direcciones indicadas por su vector "x,z".
function gameBlocking(blocked){
  return {
    _entityCollides: function(x, z, e){
      const dx = Math.sign(Math.round((x - e.group.position.x) * 1000)), dz = Math.sign(Math.round((z - e.group.position.z) * 1000));
      return blocked.includes(dx + ',' + dz);
    }
  };
}

test('patrol avanza recto en la direccion inicial', function(){
  const e = patroller({ direction: 'east' });
  const move = e.getCharacteristic('patrol').getMove(gameBlocking([]), e, 0.1);
  assert.equal(move.x, 1);
  assert.equal(move.z, 0);
});

test('patrol gira 45 grados a la derecha o a la izquierda al colisionar', function(){
  const right = patroller({ direction: 'north', turn: 'right' });
  const rightMove = right.getCharacteristic('patrol').getMove(gameBlocking(['0,-1']), right, 0.1);
  assert.equal(right.getCharacteristic('patrol').index, 1);
  assert.ok(rightMove.x > 0 && rightMove.z < 0);

  const left = patroller({ direction: 'north', turn: 'left' });
  const leftMove = left.getCharacteristic('patrol').getMove(gameBlocking(['0,-1']), left, 0.1);
  assert.equal(left.getCharacteristic('patrol').index, 7);
  assert.ok(leftMove.x < 0 && leftMove.z < 0);
});

test('patrol sigue girando hasta encontrar paso libre y se queda quieto si esta rodeado', function(){
  const e = patroller({ direction: 'north', turn: 'right' });
  const move = e.getCharacteristic('patrol').getMove(gameBlocking(['0,-1', '1,-1', '1,0']), e, 0.1);
  assert.ok(move.x > 0 && move.z > 0);
  const trapped = patroller({});
  const none = trapped.getCharacteristic('patrol').getMove({ _entityCollides: function(){ return true; } }, trapped, 0.1);
  assert.equal(none.length(), 0);
});

test('patrol toma direccion y giro de la instancia del nivel y resetState los restaura', function(){
  const e = patroller({ direction: 'north', turn: 'right' }, { patrol: { direction: 'west', turn: 'left' } });
  const patrol = e.getCharacteristic('patrol');
  assert.equal(patrol.index, 6);
  patrol.getMove(gameBlocking(['-1,0']), e, 0.1);
  assert.equal(patrol.index, 5);
  e.reset();
  assert.equal(patrol.index, 6);
});

test('patrol valida opciones y exige movement', function(){
  assert.throws(function(){ patroller({ direction: 'up' }); });
  assert.throws(function(){ patroller({ turn: 'back' }); });
  assert.throws(function(){ new context.Entity({ type: 'p', characteristics: { patrol: true }, visual: {} }); }, /movement/);
});
