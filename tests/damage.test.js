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
    this.remaining = 1;
    this.update = function(dt){ this.remaining -= dt; return this.remaining > 0; };
    this.dispose = function(){ this.group.removeFromParent(); };
  },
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
load('src/entities/EntityFactory.js');
load('src/Game.js');
for(const name of ['GameLifecycle', 'GameInput', 'GameEffects', 'GamePowerUps', 'GamePhysics', 'GameLoop']){
  load('src/' + name + '.js');
}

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

function animatedPlayer(lives){
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8')).Batman.characteristics.animation;
  const player = entity({ life: { lives }, animation: config });
  const animation = player.getCharacteristic('animation');
  animation.play(player.group, [
    new THREE.AnimationClip('Idle', 1, []),
    new THREE.AnimationClip('Dead', 2, [])
  ]);
  return player;
}

test('la muerte reproduce Dead antes del humo y reinicia al terminar el humo', function(){
  const player = animatedPlayer(2);
  const game = gameWith(player, entity({}));
  let resets = 0;
  game.resetLevel = function(){ resets++; };
  game.onControlledEntityHit();
  game.onControlledEntityHit();
  assert.equal(player.getCharacteristic('life').currentLives, 1);
  assert.equal(player.getCharacteristic('animation').currentState, 'dead');
  assert.equal(player.group.visible, true);
  assert.equal(game.smoke, undefined);
  game._updateAnimations(1.9);
  assert.equal(game.smoke, undefined);
  assert.equal(game.dying, true);
  game._updateAnimations(0.1);
  assert.ok(game.smoke);
  assert.equal(player.group.visible, false);
  assert.equal(resets, 0);
  game._updateSmoke(1);
  assert.equal(player.group.visible, true);
  assert.equal(game.dying, false);
  assert.equal(resets, 1);
});

test('la muerte reproduce el FX dead del jugador', function(){
  const player = animatedPlayer(2);
  const states = [];
  player.characteristics.fxSound = {
    onState: function(state, loop){ states.push([state, loop]); }
  };
  const game = gameWith(player, entity({}));
  game.onControlledEntityHit();
  assert.deepEqual(states, [['dead', false]]);
});

test('la ultima vida muestra Game Over despues de Dead y del humo', function(){
  const player = animatedPlayer(1);
  const game = gameWith(player, entity({}));
  let unloaded = 0;
  let shown = 0;
  game.levelManager = { unloadAllLevels: function(){ unloaded++; } };
  game.cameraManager = { controls: {} };
  game._setNavigationEnabled = function(){};
  game.mainMenu = { hide: function(){} };
  game.gameOverMenu = { show: function(){ shown++; } };
  game.onControlledEntityHit();
  game._updateAnimations(2);
  assert.equal(shown, 0);
  game._updateSmoke(1);
  assert.equal(game.gameOver, true);
  assert.equal(unloaded, 1);
  assert.equal(shown, 1);
});

test('sin animacion Dead el humo comienza inmediatamente', function(){
  const player = entity({ life: { lives: 2 } });
  const game = gameWith(player, entity({}));
  game.onControlledEntityHit();
  assert.equal(player.group.visible, false);
  assert.ok(game.smoke);
});

test('la pausa detiene Dead y su duracion respeta la velocidad configurada', function(){
  const player = animatedPlayer(2);
  const animation = player.getCharacteristic('animation');
  animation.states.dead.speed = 2;
  const game = gameWith(player, entity({}));
  game.paused = true;
  game._last = 0;
  game._scheduleTick = function(){};
  game.onControlledEntityHit();
  game._tick(1000);
  assert.equal(animation.currentAction.time, 0);
  assert.equal(game.smoke, undefined);
  game._updateAnimations(0.9);
  assert.equal(game.smoke, undefined);
  game._updateAnimations(0.1);
  assert.ok(game.smoke);
});

test('no se puede saltar durante la animacion de muerte', function(){
  const player = animatedPlayer(2);
  const game = gameWith(player, entity({}));
  const handlers = {};
  const addEventListener = context.window.addEventListener;
  context.window.addEventListener = function(type, handler){ handlers[type] = handler; };
  try {
    game.started = true;
    let jumps = 0;
    game._jumpControlledEntity = function(){ jumps++; };
    game._registerInputHandlers();
    game.onControlledEntityHit();
    handlers.keydown({ key: ' ', preventDefault: function(){} });
    assert.equal(jumps, 0);
  } finally {
    context.window.addEventListener = addEventListener;
  }
});

test('salir al menu durante Dead cancela la animacion y su consecuencia', function(){
  const player = animatedPlayer(2);
  const game = gameWith(player, entity({}));
  game.cameraManager = { controls: {} };
  game._setNavigationEnabled = function(){};
  game.resetLevel = function(){};
  context.window.MenuManager = { goToMenu: function(){} };
  game.onControlledEntityHit();
  game.goToMainMenu();
  game._updateAnimations(3);
  assert.equal(game.dying, false);
  assert.equal(player.group.visible, true);
  assert.equal(player.getCharacteristic('animation').currentState, 'idle');
  assert.equal(game.smoke, undefined);
});

test('una entidad conserva el fallo de carga de su modelo sin rechazar ready', async function(){
  const originalLoad = context.View3dCharacteristic.prototype.load;
  context.View3dCharacteristic.prototype.load = function(){ return Promise.reject(new Error('modelo no disponible')); };
  try {
    const instance = new context.Entity({ characteristics:{ view3d:true } });
    await instance.ready;
    assert.equal(instance.loadFailed, true);
  } finally {
    context.View3dCharacteristic.prototype.load = originalLoad;
  }
});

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

test('shield protege al jugador hasta que agota su duracion, incluso durante un contacto continuo', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, hurt: { stamina: 2 }, shield: { seconds: 1 } });
  const attacker = entity({ damage: true });
  const game = gameWith(player, attacker);

  game._updateEntities(0.5);
  assert.equal(player.getCharacteristic('shield').remaining, 0.5);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 2);
  assert.equal(player.getCharacteristic('life').currentLives, 3);
  game._updateEntities(0.5);
  assert.equal(player.getCharacteristic('shield').remaining, 0);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 1);
  game._updateEntities(0.5);
  assert.equal(player.getCharacteristic('hurt').currentStamina, 1);
});

test('shield indefinido protege al jugador sin hurt y a otras entidades con hurt', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, shield: { seconds: -1 } });
  const attacker = entity({ damage: true });
  const game = gameWith(player, attacker);
  game._updateEntities(1000);
  assert.equal(player.getCharacteristic('life').currentLives, 3);
  assert.equal(player.getCharacteristic('shield').remaining, -1);
  assert.equal(game.dying, false);

  player.setPosition(10, 10, 0);
  const target = entity({ hurt: { stamina: 2 }, shield: { seconds: -1 } });
  game.entities.push(target);
  game._updateEntities(1000);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 2);
  assert.equal(target.getCharacteristic('hurt').takeDamage(target, 2), 2);
  assert.notEqual(target.alive, false);
});

test('shield de entidades normales caduca independientemente del orden de las entidades', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 } });
  player.setPosition(10, 10, 0);
  const attacker = entity({ damage: true });
  const target = entity({ hurt: { stamina: 2 }, shield: { seconds: 1 } });
  const game = gameWith(player, attacker);
  game.entities.push(target);
  game._updateEntities(0.25);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 2);
  game._updateEntities(0.75);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 1);
  target.reset();
  assert.equal(target.getCharacteristic('shield').remaining, 1);
  assert.equal(target.getCharacteristic('hurt').currentStamina, 2);
});

test('shield valida la duracion, permite cero y puede desactivarse', function(){
  for(const seconds of [-2, NaN, Infinity, '1', null]){
    assert.throws(function(){ entity({ shield: { seconds } }); }, /Shield requiere seconds/);
  }
  const zero = entity({ hurt: true, shield: { seconds: 0 } });
  assert.equal(zero.getCharacteristic('hurt').takeDamage(zero, 1), 0);
  assert.equal(entity({ shield: false }).has('shield'), false);
});

test('shield dura 99 segundos por defecto y restablece esa duracion', function(){
  for(const options of [true, {}]){
    const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, shield: options });
    const attacker = entity({ damage: true });
    const game = gameWith(player, attacker);
    game._updateEntities(98);
    assert.equal(player.getCharacteristic('shield').remaining, 1);
    assert.equal(player.getCharacteristic('life').currentLives, 3);
    game._updateEntities(1);
    assert.equal(player.getCharacteristic('life').currentLives, 2);
    player.reset();
    assert.equal(player.getCharacteristic('shield').remaining, 99);
  }
});

test('shield no consume tiempo mientras la entidad esta almacenada o inactiva', function(){
  const player = entity({ navigation: true, movement: { speed: 1 }, life: { lives: 3 }, shield: { seconds: 3 } });
  const other = entity({ shield: { seconds: 3 } });
  const game = gameWith(player, other);
  other.stored = true;
  game._updateEntities(1);
  assert.equal(player.getCharacteristic('shield').remaining, 2);
  assert.equal(other.getCharacteristic('shield').remaining, 3);
  other.stored = false;
  other.alive = false;
  game._updateEntities(1);
  assert.equal(other.getCharacteristic('shield').remaining, 3);
});
