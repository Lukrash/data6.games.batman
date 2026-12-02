const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');
const context = vm.createContext({ window:{}, Math, THREE });
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
load('src/entities/characteristics/Collision.js');
context.CollisionCharacteristic = context.window.CollisionCharacteristic;
load('src/entities/characteristics/RepulsionTrap.js');
context.RepulsionTrapCharacteristic = context.window.RepulsionTrapCharacteristic;
const RepulsionTrapCharacteristic = context.window.RepulsionTrapCharacteristic;
for(const name of [
  'MovementCharacteristic', 'GravityCharacteristic', 'JumpCharacteristic', 'ChaseCharacteristic',
  'PatrolCharacteristic', 'PushableCharacteristic', 'AnimationCharacteristic', 'View3dCharacteristic',
  'NavigationCharacteristic', 'PortalCharacteristic', 'LifeCharacteristic', 'DamageCharacteristic',
  'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic', 'StorableCharacteristic',
  'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
]) context[name] = function(){};
context.window.ConveyorCharacteristic = null;
context.window.DisappearTrapsCharacteristic = null;
load('src/entities/Entity.js');

function entity(x, y, z, width, height, depth, characteristics){
  const collision = new context.CollisionCharacteristic([
    { boundingBox:{ width:width, height:height, depth:depth } }
  ]);
  const group = { position:{ x:x, y:y, z:z } };
  return {
    definition:{ characteristics:{} },
    instance:{},
    group:group,
    characteristics:characteristics || { collision:collision },
    collision:true,
    stored:false,
    alive:true,
    velocityY:0,
    isGrounded:true,
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(x, y, z){ return collision.getBoundsAt(this, x, y, z); }
  };
}
function fixture(direction, speed, boundingBox){
  const trap = entity(0, 0, 0, 1, 1, 1);
  trap.instance.repulsionTrap = {
    direction:direction,
    speed:speed,
    boundingBox:boundingBox || { width:1, height:1, depth:1, offset:{ y:1 } }
  };
  context.window.Entity.prototype._addCharacteristics.call(trap);
  const rider = entity(-0.1, 1, 0, 0.8, 1, 0.8);
  const game = {
    entities:[rider, trap],
    _entityCollides:function(){ return false; }
  };
  return { trap:trap, rider:rider, game:game };
}

test('la instancia del nivel configura RepulsionTrap y empuja al colisionar con su caja', function(){
  const { trap, rider, game } = fixture('east', 2);
  rider.isGrounded = false;

  assert.equal(trap.has('repulsionTrap'), true);
  RepulsionTrapCharacteristic.updateAll(game, 0.5);

  assert.equal(rider.getPosition().x, 0.9);
  assert.equal(rider.getPosition().z, 0);
  assert.equal(trap.getPosition().x, 0);
});

test('RepulsionTrap se añade al crear una instancia configurada en el nivel', function(){
  const levelConfigured = entity(0, 0, 0, 1, 1, 1);
  levelConfigured.instance.repulsionTrap = { direction:'east' };
  context.window.Entity.prototype._addCharacteristics.call(levelConfigured);
  assert.equal(levelConfigured.has('repulsionTrap'), true);
  assert.equal(levelConfigured.getCharacteristic('repulsionTrap').direction, 'east');
});

test('normaliza direcciones diagonales y valida la configuración', function(){
  const trap = new RepulsionTrapCharacteristic({ direction:'southeast', speed:2 });
  assert.ok(Math.abs(trap.getDirection().x - Math.SQRT1_2) < 1e-12);
  assert.ok(Math.abs(trap.getDirection().z - Math.SQRT1_2) < 1e-12);
  assert.equal(trap.speed, 2);
  assert.throws(function(){ new RepulsionTrapCharacteristic({ direction:'up' }); }, /Direccion invalida/);
  assert.throws(function(){ new RepulsionTrapCharacteristic({ speed:0 }); }, /Velocidad invalida/);
});

test('la boundingBox configurada determina la zona de activacion', function(){
  const { rider, game } = fixture('east', 1, {
    width:0.5, height:0.5, depth:0.5, offset:{ x:2, y:1 }
  });

  RepulsionTrapCharacteristic.updateAll(game, 0.5);

  assert.equal(rider.getPosition().x, -0.1);
});

test('expulsa hasta dejar el apoyo aunque la entidad salga de la boundingBox', function(){
  const { rider, game } = fixture('east', 2, {
    width:0.1, height:1, depth:1, offset:{ y:1 }
  });

  RepulsionTrapCharacteristic.updateAll(game, 0.2);
  assert.ok(Math.abs(rider.getPosition().x - 0.3) < 1e-12);
  RepulsionTrapCharacteristic.updateAll(game, 0.2);
  assert.ok(Math.abs(rider.getPosition().x - 0.7) < 1e-12);
  RepulsionTrapCharacteristic.updateAll(game, 0.2);
  assert.ok(Math.abs(rider.getPosition().x - 1.1) < 1e-12);
  RepulsionTrapCharacteristic.updateAll(game, 0.2);
  assert.ok(Math.abs(rider.getPosition().x - 1.1) < 1e-12);
});

test('puede activar la repulsion al colisionar desde un lateral y en el aire', function(){
  const { rider, game } = fixture('east', 1, {
    width:1, height:1, depth:1, offset:{ y:0 }
  });
  rider.getPosition().y = 0.2;
  rider.isGrounded = false;

  RepulsionTrapCharacteristic.updateAll(game, 0.1);

  assert.equal(rider.getPosition().x, 0);
});

test('las colisiones bloquean el desplazamiento de repulsión', function(){
  const { rider, game } = fixture('east');
  game._entityCollides = function(){ return true; };

  RepulsionTrapCharacteristic.updateAll(game, 1);

  assert.equal(rider.getPosition().x, -0.1);
});

test('la repulsión termina al entrar en un portal', function(){
  const { rider, game } = fixture('southeast', 1);
  let collisions = 0;
  game._entityCollides = function(){ collisions += 1; this.levelTransitioned = true; return false; };
  RepulsionTrapCharacteristic.updateAll(game, 1);
  assert.equal(collisions, 1);
  assert.equal(rider.getPosition().x, -0.1);
  assert.equal(rider.getPosition().z, 0);
});
