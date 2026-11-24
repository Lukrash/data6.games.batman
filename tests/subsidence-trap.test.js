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
load('src/entities/characteristics/SubsidenceTrap.js');
context.SubsidenceTrapCharacteristic = context.window.SubsidenceTrapCharacteristic;
for(const name of [
  'MovementCharacteristic', 'GravityCharacteristic', 'JumpCharacteristic', 'ChaseCharacteristic',
  'PatrolCharacteristic', 'PushableCharacteristic', 'AnimationCharacteristic', 'View3dCharacteristic',
  'NavigationCharacteristic', 'PortalCharacteristic', 'LifeCharacteristic', 'DamageCharacteristic',
  'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic', 'StorableCharacteristic',
  'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
]) context[name] = function(){};
context.window.ConveyorCharacteristic = null;
context.window.DisappearTrapsCharacteristic = null;
context.window.RepulsionTrapCharacteristic = null;
load('src/entities/Entity.js');

function entity(x, y, z, options){
  const collision = new context.CollisionCharacteristic([
    { boundingBox:{ width:1, height:1, depth:1 } }
  ]);
  const group = new THREE.Group();
  group.position.set(x || 0, y || 0, z || 0);
  const result = {
    definition:{ characteristics:{} },
    instance:options || {},
    group:group,
    characteristics:{ collision:collision },
    collision:true,
    stored:false,
    alive:true,
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(targetX, targetY, targetZ){ return collision.getBoundsAt(this, targetX, targetY, targetZ); }
  };
  if(options && options.subsidenceTrap){
    context.window.Entity.prototype._addCharacteristics.call(result);
  }
  return result;
}

test('la instancia configura SubsidenceTrap con delay, cantidad y caja', function(){
  const trap = entity(0, 0, 0, {
    subsidenceTrap:{
      delay:1.25,
      amount:0.3,
      boundingBox:{ width:2, height:0.2, depth:2, offset:{ y:1 } }
    }
  });
  const characteristic = trap.getCharacteristic('subsidenceTrap');
  const bounds = characteristic.getTriggerBoundsAt(trap, 0, 0, 0);

  assert.equal(characteristic.delay, 1.25);
  assert.equal(characteristic.amount, 0.3);
  assert.deepEqual(
    { minX:bounds[0].minX, maxX:bounds[0].maxX, minY:bounds[0].minY },
    { minX:-1, maxX:1, minY:1 }
  );
  assert.ok(Math.abs(bounds[0].maxY - 1.2) < 1e-12);
});

test('cada entrada en la zona de activacion hunde la entidad tras el delay', function(){
  const trap = entity(0, 0, 0, {
    subsidenceTrap:{
      delay:0.5,
      amount:0.2,
      boundingBox:{ width:1, height:0.2, depth:1, offset:{ y:1 } }
    }
  });
  const activator = entity();
  activator.group.position.y = 1;
  const game = { entities:[trap, activator] };

  context.SubsidenceTrapCharacteristic.updateAll(game, 0);
  context.SubsidenceTrapCharacteristic.updateAll(game, 0.49);
  assert.equal(trap.getPosition().y, 0);
  context.SubsidenceTrapCharacteristic.updateAll(game, 0.01);
  assert.equal(trap.getPosition().y, -0.2);

  activator.group.position.y = 4;
  context.SubsidenceTrapCharacteristic.updateAll(game, 0);
  activator.group.position.y = 0.8;
  context.SubsidenceTrapCharacteristic.updateAll(game, 0);
  context.SubsidenceTrapCharacteristic.updateAll(game, 0.5);
  assert.ok(Math.abs(trap.getPosition().y - -0.4) < 1e-12);
});

test('no se hunde cuando el siguiente movimiento colisiona con otra entidad', function(){
  const trap = entity(0, 0, 0, {
    subsidenceTrap:{ delay:0, amount:0.25, boundingBox:{ width:1, height:0.2, depth:1, offset:{ y:1 } } }
  });
  const activator = entity(0, 1, 0);
  const obstacle = entity(0, -1.1, 0);
  const game = { entities:[trap, activator, obstacle] };

  context.SubsidenceTrapCharacteristic.updateAll(game, 0);
  context.SubsidenceTrapCharacteristic.updateAll(game, 0);

  assert.equal(trap.getPosition().y, 0);
});

test('rechaza delays y cantidades invalidos y permite reiniciar su estado', function(){
  assert.throws(function(){ new context.SubsidenceTrapCharacteristic({ delay:-1 }); }, /Delay invalido/);
  assert.throws(function(){ new context.SubsidenceTrapCharacteristic({ amount:0 }); }, /Cantidad invalida/);
  const characteristic = new context.SubsidenceTrapCharacteristic({});
  const activator = {};
  characteristic.arm(activator);
  characteristic.resetState();
  assert.equal(characteristic.activeEntities.size, 0);
  assert.equal(characteristic.pendingEntities.size, 0);
});
