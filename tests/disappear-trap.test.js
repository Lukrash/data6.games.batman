const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
context.window.Game = function Game(){};
context.PortalCharacteristic = { checkEntry: function(){ return false; } };
const spawnedSmokes = [];
context.SmokeEffect = function SmokeEffect(position){
  this.group = new THREE.Group();
  this.group.position.copy(position);
  spawnedSmokes.push(this);
};
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
load('src/entities/characteristics/Collision.js');
context.CollisionCharacteristic = context.window.CollisionCharacteristic;
load('src/entities/characteristics/Gravity.js');
context.GravityCharacteristic = context.window.GravityCharacteristic;
load('src/entities/characteristics/Jump.js');
const JumpCharacteristic = context.window.JumpCharacteristic;
context.JumpCharacteristic = JumpCharacteristic;
load('src/entities/characteristics/DisappearTraps.js');
context.DisappearTrapsCharacteristic = context.window.DisappearTrapsCharacteristic;
load('src/GameEffects.js');

function entity(x, instance){
  const collision = new context.CollisionCharacteristic([
    { boundingBox: { width:1, height:1, depth:1 } }
  ]);
  const group = new THREE.Group();
  group.position.x = x || 0;
  const characteristics = { collision:collision };
  if(instance && context.DisappearTrapsCharacteristic.isEnabled(instance.disappearTrap)){
    const options = instance.disappearTrap === true ? {} : instance.disappearTrap;
    characteristics.disappearTraps = new context.DisappearTrapsCharacteristic(options);
  }
  return {
    instance: instance || {},
    group: group,
    characteristics: characteristics,
    collision:true,
    stored:false,
    velocityY:0,
    isGrounded:true,
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(x, y, z){ return collision.getBoundsAt(this, x, y, z); }
  };
}

test('la instancia de nivel añade DisappearTraps aunque no exista en la definición de entidades', function(){
  const characteristicNames = [
    'MovementCharacteristic', 'JumpCharacteristic',
    'ChaseCharacteristic', 'PatrolCharacteristic', 'PushableCharacteristic', 'AnimationCharacteristic',
    'View3dCharacteristic', 'NavigationCharacteristic', 'LifeCharacteristic',
    'DamageCharacteristic', 'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic',
    'StorableCharacteristic', 'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
  ];
  for(const name of characteristicNames) context[name] = function(){};
  load('src/entities/Entity.js');
  const entity = {
    definition: { characteristics:{} },
    instance: { disappearTrap:{ boundingBox:{ width:2, height:1, depth:2 } } },
    characteristics: {}
  };

  context.window.Entity.prototype._addCharacteristics.call(entity);

  const bounds = entity.characteristics.disappearTraps.getTriggerBoundsAt(entity, 0, 0, 0);
  assert.deepEqual(
    { minX:bounds[0].minX, maxX:bounds[0].maxX, minY:bounds[0].minY, maxY:bounds[0].maxY },
    { minX:-1, maxX:1, minY:0, maxY:1 }
  );
});
test('el delay se configura por instancia y admite desaparecer sin espera', function(){
  const delayedTrap = entity(0, { disappearTrap:{ delay:1.25 } });
  const immediateTrap = entity(1, { disappearTrap:{ delay:0 } });
  const delayedPlayer = entity();
  const immediatePlayer = entity(1);
  const delayedGame = gameWith(delayedPlayer, delayedTrap);
  const immediateGame = gameWith(immediatePlayer, immediateTrap);

  delayedGame._collectDisappearTraps(0);
  delayedGame._collectDisappearTraps(1.24);
  assert.equal(delayedTrap.stored, false);
  delayedGame._collectDisappearTraps(0.01);
  assert.equal(delayedTrap.stored, true);

  immediateGame._collectDisappearTraps(0);
  immediateGame._collectDisappearTraps(0);
  assert.equal(immediateTrap.stored, true);
});
test('rechaza delays inválidos', function(){
  assert.throws(function(){ entity(0, { disappearTrap:{ delay:-1 } }); }, /Delay invalido/);
  assert.throws(function(){ entity(0, { disappearTrap:{ delay:'inmediato' } }); }, /Delay invalido/);
});
function gameWith(player, trap){
  const game = Object.create(context.window.Game.prototype);
  game.controlledEntity = player;
  game.entities = [player, trap];
  game.scene = new THREE.Scene();
  game.scene.add(player.group, trap.group);
  game.pickupSmokes = [];
  return game;
}

test('el contacto del jugador rebota en la trampa, la retira y muestra humo una sola vez', function(){
  const player = entity();
  player.characteristics.navigation = true;
  const trap = entity(0.75, { disappearTrap:true });
  const game = gameWith(player, trap);

  const blocked = player.getCharacteristic('collision').collidesAt(game, player, 0.75, 0);

  assert.equal(blocked, true);
  assert.equal(trap.stored, false);
  game._collectDisappearTraps(0.49);
  assert.equal(trap.stored, false);
  game._collectDisappearTraps(0.01);
  assert.equal(trap.stored, true);
  assert.equal(trap.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
  assert.deepEqual(Array.from(spawnedSmokes[spawnedSmokes.length - 1].group.position.toArray()), [0.75, 0, 0]);
  assert.equal(game._triggerDisappearTrap(trap), false);
  assert.equal(game.pickupSmokes.length, 1);
});

test('el contacto que ya existe también se recoge en el ciclo de actualización', function(){
  const player = entity();
  const trap = entity(0.25, { disappearTrap:true });
  const game = gameWith(player, trap);

  game._collectDisappearTraps(0);
  game._collectDisappearTraps(0.5);

  assert.equal(trap.stored, true);
  assert.equal(trap.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
});

test('aterrizar permite saltar inmediatamente antes de desaparecer', function(){
  const player = entity();
  player.group.position.y = 1.5;
  player.isGrounded = true;
  player.characteristics.gravity = { acceleration:18 };
  player.characteristics.jump = new JumpCharacteristic({ force:6.2 });
  const trap = entity(0, { disappearTrap:true });
  trap.group.position.y = 0.5;
  const game = gameWith(player, trap);

  game._collectDisappearTraps(0);

  assert.equal(trap.stored, false);
  player.getCharacteristic('jump').jump(player, new THREE.Vector3(), game);
  assert.ok(player.velocityY > 0);
  assert.equal(player.isGrounded, false);

  game._collectDisappearTraps(0.49);
  assert.equal(trap.stored, false);
  game._collectDisappearTraps(0.01);
  assert.equal(trap.stored, true);
  assert.equal(trap.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
});

test('golpear la cara inferior al saltar rebota antes de hacer desaparecer la trampa', function(){
  const player = entity();
  player.characteristics.navigation = true;
  player.characteristics.gravity = { acceleration:18 };
  player.velocityY = 10;
  const trap = entity(0, { disappearTrap:true });
  trap.group.position.y = 1.5;
  const game = gameWith(player, trap);

  context.GravityCharacteristic.applyCeiling(game, player, 0.1, 0, 0);

  game._collectDisappearTraps(0.5);
  assert.equal(trap.stored, true);
  assert.equal(trap.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
  assert.equal(player.velocityY, 0);
  assert.ok(Math.abs(player.group.position.y - 0.5) < 1e-12);
});

test('una entidad distinta al jugador activa la trampa al entrar en su boundingBox', function(){
  const player = entity(8);
  const other = entity();
  const trap = entity(0, { disappearTrap:{ boundingBox:{ width:3, height:1, depth:1 } } });
  const game = gameWith(player, trap);
  game.entities.push(other);

  const blocked = other.getCharacteristic('collision').collidesAt(game, other, 1.25, 0);

  assert.equal(blocked, false);
  assert.equal(trap.stored, false);
  game._collectDisappearTraps(0.5);
  assert.equal(trap.stored, true);
  assert.equal(game.pickupSmokes.length, 1);
});

test('la caja configurada define el área de activación en vez de la colisión física', function(){
  const player = entity(8);
  const other = entity();
  const trap = entity(0, { disappearTrap:{ boundingBox:{ width:0.5, height:1, depth:1 } } });
  const game = gameWith(player, trap);
  game.entities.push(other);

  const blocked = other.getCharacteristic('collision').collidesAt(game, other, 0.75, 0);

  assert.equal(blocked, true);
  assert.equal(trap.stored, false);
  assert.equal(game.pickupSmokes.length, 0);
});
