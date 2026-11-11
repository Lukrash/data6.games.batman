const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({
  window: { addEventListener: function(){} },
  THREE,
  document: {
    createElement: function(){ throw new Error('No renderer in tests'); },
    getElementById: function(){ return { style: {} }; }
  },
  SmokeEffect: function(){
    this.group = new THREE.Group();
  },
  console: { error: function(){}, warn: function(){} }
});
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  Object.assign(context, context.window);
}
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Carry', 'Storable', 'PowerUp', 'Checkpoint']){
  load('src/entities/characteristics/' + name + '.js');
}
context.View3dCharacteristic = function(){};
context.View3dCharacteristic.prototype.load = function(){ return Promise.resolve(); };
load('src/entities/Entity.js');
load('src/entities/EntityFactory.js');
load('src/Game.js');

const box = [{ boundingBox: { width: 1, height: 1, depth: 1 } }];
function entity(characteristics, type){
  return new context.Entity({
    type: type || 'entity',
    characteristics: Object.assign({ collision: box }, characteristics),
    visual: {}
  });
}
function gameWith(player, other){
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    controlledEntity: player,
    entities: [player, other],
    dying: false,
    gameOver: false,
    scene: new THREE.Scene(),
  });
  return game;
}

test('chase comprueba colisiones con el jugador tenga o no damage', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 } });
  player.setPosition(0, -1, 0);
  function chaser(extra){
    const e = entity(Object.assign({ movement: { speed: 1 }, chase: { direction: 'north', directions: 2 } }, extra));
    e.setPosition(0, 0, 0);
    return e;
  }
  const solid = chaser({});
  const solidGame = gameWith(player, solid);
  solidGame._entityCollides = function(x, z, e, excluded){ return e.collision && excluded !== player && Math.abs(z - -1) < 1; };
  const solidMove = solid.getCharacteristic('chase').getMove(solidGame, solid, 0.1);
  assert.notEqual(solidMove.z, -1);

  const harmful = chaser({ damage: true });
  const harmfulGame = gameWith(player, harmful);
  harmfulGame._entityCollides = solidGame._entityCollides;
  assert.notEqual(harmful.getCharacteristic('chase').getMove(harmfulGame, harmful, 0.1).z, -1);
});

test('solo las entidades con damage quitan una vida al tocar al jugador', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 } });
  const enemyWithoutDamage = entity({}, 'enemy');
  const game = gameWith(player, enemyWithoutDamage);
  game._updateEntities(0.016);
  assert.equal(player.getCharacteristic('life').currentLives, 3);
  assert.notEqual(enemyWithoutDamage.alive, false);

  const disabledDamage = entity({ damage: false });
  const disabledGame = gameWith(player, disabledDamage);
  disabledGame._updateEntities(0.016);
  assert.equal(player.getCharacteristic('life').currentLives, 3);

  const damagingEntity = entity({ damage: true });
  const damagingGame = gameWith(player, damagingEntity);
  damagingGame._updateEntities(0.016);
  assert.equal(player.getCharacteristic('life').currentLives, 2);
  assert.notEqual(damagingEntity.alive, false);
});

test('el jugador con hurt pierde aguante y una vida cuando se agota', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, hurt: { stamina: 3 } });
  const firstLion = entity({ damage: { stamina: 1 } }, 'enemy');
  const secondLion = entity({ damage: { stamina: 1 } }, 'enemy');
  const thirdLion = entity({ damage: { stamina: 1 } }, 'enemy');
  secondLion.setPosition(5, 5, 0);
  thirdLion.setPosition(6, 6, 0);
  const game = gameWith(player, firstLion);
  game.entities.push(secondLion, thirdLion);

  game._updateEntities(0.016);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 2);
  assert.equal(player.getCharacteristic('life').currentLives, 3);
  assert.notEqual(firstLion.alive, false);

  secondLion.setPosition(0, 0, 0);
  game._updateEntities(0.016);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 1);
  assert.equal(player.getCharacteristic('life').currentLives, 3);

  thirdLion.setPosition(0, 0, 0);
  game._updateEntities(0.016);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 0);
  assert.equal(player.getCharacteristic('life').currentLives, 2);
  assert.equal(game.dying, true);
});

test('damage reduce el aguante de una entidad con hurt y la elimina al agotarlo', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 } });
  player.setPosition(10, 10, 0);
  const target = entity({ hurt: { stamina: 3 } }, 'enemy');
  const firstAttacker = entity({ damage: { stamina: 2 } });
  const secondAttacker = entity({ damage: true });
  secondAttacker.setPosition(5, 5, 0);
  const game = gameWith(player, target);
  game.entities.push(firstAttacker, secondAttacker);

  game._updateEntities(0.016);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 1);
  assert.notEqual(target.alive, false);
  assert.notEqual(firstAttacker.alive, false);

  secondAttacker.setPosition(0, 0, 0);
  game._updateEntities(0.016);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 0);
  assert.equal(target.alive, false);
  assert.notEqual(secondAttacker.alive, false);

  target.reset();
  assert.equal(target.getCharacteristic('hurt').currentStamina, 3);
  assert.equal(target.alive, true);
});

test('damage no cambia el movimiento de chase y solo daña una vez por contacto', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, hurt: { stamina: 3 } });
  const attacker = entity({
    damage: true,
    movement: { speed: 1 },
    chase: { direction: 'north', directions: 2 }
  }, 'enemy');
  const game = gameWith(player, attacker);
  game._entityCollides = function(){ return false; };
  const damage = attacker.getCharacteristic('damage');
  const chase = attacker.getCharacteristic('chase');

  damage.update(game, attacker);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 2);
  assert.notEqual(attacker.alive, false);
  assert.equal(chase.current, 'north');
  assert.equal(chase.getMove(game, attacker, 0.1).z < 0, true);

  damage.update(game, attacker);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 2);

  attacker.setPosition(0, 5, 0);
  damage.update(game, attacker);
  attacker.setPosition(0, 0, 0);
  damage.update(game, attacker);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 1);
  assert.equal(chase.current, 'north');
  assert.notEqual(attacker.alive, false);
});

test('hurt usa un aguante por defecto de uno', function(){
  const target = entity({ hurt: true });
  assert.equal(target.getCharacteristic('hurt').maxStamina, 1);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 1);
});
