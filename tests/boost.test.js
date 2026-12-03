const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
for(const file of [
  'src/entities/characteristics/Collision.js',
  'src/entities/characteristics/Boost.js',
  'src/entities/characteristics/Jump.js'
]){
  load(file);
}
const CollisionCharacteristic = context.window.CollisionCharacteristic;
const BoostCharacteristic = context.window.BoostCharacteristic;
const JumpCharacteristic = context.window.JumpCharacteristic;

function makeEntity(x, y, z, width, height, boostHeight){
  const characteristics = boostHeight === undefined ? {} : { boost:new BoostCharacteristic({ height:boostHeight }) };
  return {
    group: { position: { x, y, z } },
    collision: true,
    stored: false,
    isGrounded: true,
    velocityY: 0,
    characteristics,
    instance: {},
    has: function(name){ return !!this.characteristics[name]; },
    getCharacteristic: function(name){ return this.characteristics[name]; },
    getPosition: function(){ return this.group.position; },
    getCollisionBoundsAt: function(atX, atY, atZ){
      return [{ minX:atX - width / 2, maxX:atX + width / 2, minY:atY, maxY:atY + height, minZ:atZ - width / 2, maxZ:atZ + width / 2 }];
    }
  };
}

test('boost suma su altura al salto solo cuando la entidad está encima', function(){
  const jumper = makeEntity(0, 0, 0, 1, 1, 4.5);
  const player = makeEntity(0, 1, 0, 0.8, 2);
  const jump = new JumpCharacteristic({ force:6 });
  const game = { entities:[player, jumper] };
  player.characteristics.gravity = { acceleration:18 };

  jump.jump(player, null, game);
  assert.ok(Math.abs(player.velocityY - Math.sqrt(198)) < 1e-9);
  assert.equal(player.isGrounded, false);

  player.setPosition = function(x, z, y){ this.group.position = { x, y, z }; };
  player.group.position.x = 2;
  player.isGrounded = true;
  player.velocityY = 0;
  jump.jump(player, null, game);
  assert.equal(player.velocityY, 6);
});

test('boost recalcula la duracion del salto sin aumentar su distancia maxima', function(){
  const jumper = makeEntity(0, 0, 0, 1, 1, 2);
  const player = makeEntity(0, 1, 0, 0.8, 2);
  player.characteristics.gravity = { accelerationUp:8, accelerationDown:18 };
  const jump = new JumpCharacteristic({ height:2, distance:5 });
  jump.jump(player, null, { entities:[player, jumper] });
  const duration = Math.sqrt(8 / 8) + Math.sqrt(8 / 18);
  assert.ok(Math.abs(player.velocityY - 8) < 1e-10);
  assert.ok(Math.abs(jump.horizontalSpeed - 5 / duration) < 1e-10);
});

test('boost no se aplica en el aire, desde un costado o desde debajo', function(){
  const jumper = makeEntity(0, 0, 0, 1, 1, 4);
  const player = makeEntity(0.9, 0.4, 0, 0.8, 2);
  const game = { entities:[player, jumper] };
  assert.equal(BoostCharacteristic.getExtraHeight(game, player), 0);

  player.group.position.x = 0;
  player.group.position.y = 1;
  player.isGrounded = false;
  assert.equal(BoostCharacteristic.getExtraHeight(game, player), 0);

  player.isGrounded = true;
  player.group.position.y = -2;
  assert.equal(BoostCharacteristic.getExtraHeight(game, player), 0);
});

test('la altura de boost se configura y se puede sobrescribir por instancia', function(){
  assert.throws(function(){ new BoostCharacteristic({ height:-1 }); }, /Altura invalida/);
  assert.throws(function(){ new BoostCharacteristic({ height:'infinito' }); }, /Altura invalida/);
  const options = BoostCharacteristic.getOptions({ height:2 }, { boost:{ height:5 } });
  assert.equal(new BoostCharacteristic(options).height, 5);

  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  assert.equal(definitions.Jumper.characteristics.boost.height, 2);
  const jump = new JumpCharacteristic(definitions.Batman.characteristics.jump);
  const player = makeEntity(0, 1, 0, 0.8, 2);
  player.characteristics.gravity = { acceleration:15 };
  const jumper = makeEntity(0, 0, 0, 1, 1, 2);
  jump.jump(player, null, { entities:[player, jumper] });
  assert.ok(Math.abs(player.velocityY - Math.sqrt(2 * 15 * (1.2813333333 + 2))) < 1e-9);
});

test('la altura base del salto se configura en el fichero de entidades', function(){
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const jump = new JumpCharacteristic(definitions.Batman.characteristics.jump);
  assert.equal(jump.height, 1.2813333333);
  const player = makeEntity(0, 1, 0, 0.8, 2);
  player.characteristics.gravity = { acceleration:15 };
  jump.jump(player, null, { entities:[] });
  assert.ok(Math.abs(player.velocityY - 6.2) < 1e-9);
  assert.equal(new JumpCharacteristic({ height:2 }).height, 2);
  assert.throws(function(){ new JumpCharacteristic({ height:0 }); }, /Altura invalida/);
});
