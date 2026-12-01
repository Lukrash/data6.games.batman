const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({
  window:{},
  THREE,
  PortalCharacteristic:{ checkEntry:function(){ return false; } }
});
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
load('src/entities/characteristics/Throwable.js');
load('src/entities/characteristics/Collision.js');
load('src/entities/characteristics/Gravity.js');
context.CollisionCharacteristic = context.window.CollisionCharacteristic;
context.GravityCharacteristic = context.window.GravityCharacteristic;
const CollisionCharacteristic = context.window.CollisionCharacteristic;
const GravityCharacteristic = context.window.GravityCharacteristic;
const ThrowableCharacteristic = context.window.ThrowableCharacteristic;

function entity(x, z, width, throwable){
  const collision = new CollisionCharacteristic([
    { boundingBox:{ width:width, height:1, depth:width } }
  ]);
  const instance = {};
  const characteristics = { collision:collision };
  if(throwable) characteristics.throwable = throwable;
  return {
    instance:instance,
    group:{ position:{ x:x, y:0, z:z } },
    collision:true,
    stored:false,
    alive:true,
    velocityY:0,
    isGrounded:true,
    characteristics:characteristics,
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(nextX, nextY, nextZ){ return collision.getBoundsAt(this, nextX, nextY, nextZ); }
  };
}

test('Throwable comienza a moverse en la direccion del impacto', function(){
  const throwable = new ThrowableCharacteristic({ speed:4 });
  const target = entity(1, 0, 0.8, throwable);
  const hitter = entity(0, 0, 0.8);
  const game = { entities:[hitter, target] };

  assert.equal(hitter.getCharacteristic('collision').collidesAt(
    game, hitter, 0.3, 0, undefined, false
  ), true);
  assert.equal(throwable.active, true);
  assert.equal(throwable.directionX, 1);
  assert.equal(throwable.directionZ, 0);
});

test('las pruebas de empuje no activan Throwable', function(){
  const throwable = new ThrowableCharacteristic({ speed:4 });
  const target = entity(1, 0, 0.8, throwable);
  const hitter = entity(0, 0, 0.8);
  const game = { entities:[hitter, target] };

  hitter.getCharacteristic('collision').collidesAt(
    game, hitter, 0.3, 0, undefined, 'test'
  );

  assert.equal(throwable.active, false);
});

test('la gravedad global hace caer a Throwable y aterrizar aunque no tenga movement', function(){
  const throwable = new ThrowableCharacteristic({ speed:5 });
  const target = entity(0, 0, 0.8, throwable);
  target.group.position.y = 2;
  const gravity = new GravityCharacteristic({ acceleration:10 });
  target.characteristics.gravity = gravity;
  const floor = entity(0, 0, 2);
  floor.group.position.y = 0;
  floor.getCollisionBoundsAt = function(x, y, z){
    return [{ minX:x - 1, maxX:x + 1, minY:y, maxY:y + 0.1, minZ:z - 1, maxZ:z + 1 }];
  };
  const game = {
    entities:[target, floor],
    _entityCollides:function(){ return false; }
  };

  throwable.update(game, target, 0.1);
  GravityCharacteristic.updateAll(game, 0.1);
  assert.ok(target.getPosition().y < 2);
  assert.equal(target.isGrounded, false);

  for(let frame = 0; frame < 20; frame += 1){
    throwable.update(game, target, 0.1);
    GravityCharacteristic.updateAll(game, 0.1);
  }
  assert.equal(target.getPosition().y, 0.1);
  assert.equal(target.velocityY, 0);
  assert.equal(target.isGrounded, true);
});

test('Throwable avanza hasta que su siguiente posicion colisiona', function(){
  const throwable = new ThrowableCharacteristic({ speed:5 });
  const target = entity(0, 0, 0.8, throwable);
  const wall = entity(1.1, 0, 0.2);
  const game = {
    entities:[target, wall],
    _entityCollides:function(x, z, moving){
      const movingBounds = moving.getCollisionBoundsAt(x, moving.group.position.y, z);
      const wallPosition = wall.getPosition();
      return CollisionCharacteristic.overlapsAny(
        movingBounds,
        wall.getCollisionBoundsAt(wallPosition.x, wallPosition.y, wallPosition.z)
      );
    }
  };
  throwable.receiveImpact(wall, 1, 0);

  throwable.update(game, target, 0.1);
  assert.ok(Math.abs(target.getPosition().x - 0.5) < 1e-12);
  assert.equal(throwable.active, true);

  throwable.update(game, target, 0.1);
  assert.ok(Math.abs(target.getPosition().x - 0.5) < 1e-12);
  assert.equal(throwable.active, false);
});

test('Throwable valida velocidad y exige una colision', function(){
  assert.throws(function(){ new ThrowableCharacteristic({ speed:0 }); }, /Velocidad invalida/);
  assert.throws(function(){
    new ThrowableCharacteristic().validateEntity({ collision:false });
  }, /necesita collision/);
});
