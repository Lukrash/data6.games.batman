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
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Pushable', 'Animation', 'Navigation', 'Portal', 'Life', 'Damage', 'Carry', 'Storable', 'PowerUp']){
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
  assert.equal(damagingEntity.alive, false);
});
