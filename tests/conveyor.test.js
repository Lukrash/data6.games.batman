const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
for(const file of ['Collision.js', 'Conveyor.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', file), 'utf8'), context, { filename:file });
  if(file === 'Collision.js') context.CollisionCharacteristic = context.window.CollisionCharacteristic;
}
const ConveyorCharacteristic = context.window.ConveyorCharacteristic;
const characteristicNames = [
  'MovementCharacteristic', 'GravityCharacteristic', 'JumpCharacteristic', 'ChaseCharacteristic',
  'PatrolCharacteristic', 'PushableCharacteristic', 'AnimationCharacteristic', 'View3dCharacteristic',
  'NavigationCharacteristic', 'PortalCharacteristic', 'LifeCharacteristic', 'DamageCharacteristic',
  'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic', 'StorableCharacteristic',
  'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
];
for(const name of characteristicNames) context[name] = function(){};
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'Entity.js'), 'utf8'), context, { filename:'Entity.js' });

function makeEntity(x, y, z, width, height, characteristics){
  return {
    group: { position: { x, y, z } },
    collision: true,
    isGrounded: true,
    velocityY: 0,
    stored: false,
    characteristics: characteristics || {},
    has: function(name){ return !!this.characteristics[name]; },
    getCharacteristic: function(name){ return this.characteristics[name]; },
    getPosition: function(){ return this.group.position; },
    getCollisionBoundsAt: function(x, y, z){
      return [{ minX:x - width / 2, maxX:x + width / 2, minY:y, maxY:y + height, minZ:z - width / 2, maxZ:z + width / 2 }];
    }
  };
}
function fixture(direction, options){
  const conveyor = makeEntity(0, 0, 0, 1, 1, {
    conveyor: new ConveyorCharacteristic(Object.assign({ direction:direction, speed:1 }, options))
  });
  const rider = makeEntity(0, 1, 0, 0.8, 1);
  const game = {
    entities: [rider, conveyor],
    _entityCollides: function(){ return false; }
  };
  return { conveyor, rider, game };
}

test('una entidad activa y aplica conveyor configurado solo en la instancia del nivel', function(){
  const platform = makeEntity(0, 0, 0, 1, 1);
  platform.definition = { characteristics:{} };
  platform.instance = { conveyor:{ direction:'east', speed:2 } };
  context.window.Entity.prototype._addCharacteristics.call(platform);
  const rider = makeEntity(0, 1, 0, 0.8, 1);
  const game = { entities:[rider, platform], _entityCollides:function(){ return false; } };

  assert.equal(platform.has('conveyor'), true);
  ConveyorCharacteristic.updateAll(game, 0.5);
  assert.equal(rider.getPosition().x, 1);
});

test('la direccion y velocidad se pueden sobrescribir desde la instancia del nivel', function(){
  const options = ConveyorCharacteristic.getOptions({}, { conveyor: { direction:'east', speed:2 } });
  const conveyor = new ConveyorCharacteristic(options);
  assert.equal(conveyor.getDirection().x, 1);
  assert.equal(conveyor.getDirection().z, 0);
  assert.equal(conveyor.speed, 2);
  assert.throws(function(){ new ConveyorCharacteristic({ direction:'up' }); }, /Direccion invalida/);
});

test('el conveyor mueve a todas las entidades apoyadas en su direccion', function(){
  const { conveyor, rider, game } = fixture('southeast');
  const secondRider = makeEntity(0.1, 1, 0, 0.5, 0.5);
  game.entities.push(secondRider);
  ConveyorCharacteristic.updateAll(game, 0.5);
  const distance = 0.5 / Math.sqrt(2);
  assert.ok(Math.abs(rider.getPosition().x - distance) < 1e-9);
  assert.ok(Math.abs(rider.getPosition().z - distance) < 1e-9);
  assert.ok(Math.abs(secondRider.getPosition().x - 0.1 - distance) < 1e-9);
  assert.ok(Math.abs(secondRider.getPosition().z - distance) < 1e-9);
  assert.equal(conveyor.getPosition().x, 0);
});

test('no mueve entidades que no están apoyadas ni a las que están en el aire', function(){
  const { rider, game } = fixture('east');
  const offTile = makeEntity(3, 1, 0, 0.5, 0.5);
  const airborne = makeEntity(0, 1.1, 0, 0.5, 0.5);
  airborne.isGrounded = false;
  game.entities.push(offTile, airborne);
  ConveyorCharacteristic.updateAll(game, 1);
  assert.equal(offTile.getPosition().x, 3);
  assert.equal(airborne.getPosition().x, 0);
  assert.equal(rider.getPosition().x, 1);
});

test('las colisiones bloquean el transporte en el eje correspondiente', function(){
  const { rider, game } = fixture('east');
  game._entityCollides = function(){ return true; };
  ConveyorCharacteristic.updateAll(game, 1);
  assert.equal(rider.getPosition().x, 0);
});

test('el transporte termina al entrar en un portal', function(){
  const { rider, game } = fixture('southeast');
  const second = makeEntity(0, 1, 0, 0.5, 0.5);
  game.entities.push(second);
  let collisions = 0;
  game._entityCollides = function(){ collisions += 1; this.levelTransitioned = true; return false; };
  ConveyorCharacteristic.updateAll(game, 1);
  assert.equal(collisions, 1);
  assert.equal(rider.getPosition().x, 0);
  assert.equal(rider.getPosition().z, 0);
  assert.equal(second.getPosition().x, 0);
});

