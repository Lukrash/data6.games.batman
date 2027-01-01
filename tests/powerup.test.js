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
  console: { error: function(){}, warn: function(){} }
});
context.SmokeEffect = function(){
  this.group = new THREE.Group();
  this.update = function(){ return false; };
  this.dispose = function(){ if(this.group.parent) this.group.parent.remove(this.group); };
};
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  Object.assign(context, context.window);
}
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'FXSound', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Shield', 'Speed', 'Carry', 'Storable', 'PowerUp', 'Checkpoint', 'ShowMenu']){
  load('src/entities/characteristics/' + name + '.js');
}
context.View3dCharacteristic = function(){};
context.View3dCharacteristic.prototype.load = function(){ return Promise.resolve(); };
load('src/entities/Entity.js');
load('src/entities/EntityFactory.js');
load('src/StaticGeometryBatch.js');
load('src/LevelManager.js');
load('src/Game.js');
for(const name of ['GameLifecycle', 'GameInput', 'GameEffects', 'GamePowerUps', 'GamePhysics', 'GameLoop']){
  load('src/' + name + '.js');
}

function entity(characteristics, instance){
  return new context.Entity({ characteristics, visual: {} }, instance || {});
}
const box = [{ boundingBox: { width: 1, height: 1, depth: 1 } }];
function player(x, extra){
  return entity(Object.assign({ navigation: true, movement: { speed: 1 }, collision: box }, extra), { x });
}
function powerUpEntry(characteristic, steps, options){
  return Object.assign({ characteristic, active: true, fixed: steps === null }, steps === null ? {} : { steps }, options);
}
function powerUp(entries){
  return new context.PowerUpCharacteristic({ entries });
}
function timedPickup(characteristic, segs, options){
  return entity({ collision: box, powerUp: true }, { powerUp: [Object.assign({ characteristic, active: true, fixed: false, segs }, options)] });
}
function pickup(characteristic, steps, options){
  return entity({ collision: box, powerUp: true }, { powerUp: [powerUpEntry(characteristic, steps, options)] });
}
function equipmentPickup(characteristic, steps, options){
  return new context.Entity({
    type: 'equipment',
    characteristics: { collision: box, powerUp: true },
    visual: {}
  }, { powerUp: [powerUpEntry(characteristic, steps, options)] });
}
function gameFor(entities, name){
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities,
    level: { name: name || 'A' },
    currentLevelName: name || 'A',
    controlledEntity: entities[0],
    navigationEntity: entities[0],
    scene: new THREE.Scene(),
    _consumedPowerUps: new Set()
  });
  game.staticGeometryBatch = new context.StaticGeometryBatch(game.scene);
  entities.forEach(function(e){ game.scene.add(e.group); });
  return game;
}
function collectPowerUps(game){
  game._collectPowerUps(0);
  game._collectPowerUps(0.5);
}

test('al descartar un modelo se libera una sola vez el esqueleto compartido con su contorno', function(){
  const root = new THREE.Group();
  const geometry = new THREE.BoxGeometry();
  const skeleton = new THREE.Skeleton([new THREE.Bone()]);
  skeleton.computeBoneTexture();
  let disposed = 0;
  skeleton.boneTexture.addEventListener('dispose', function(){ disposed += 1; });
  const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
  const outline = new THREE.SkinnedMesh(geometry.clone(), new THREE.MeshBasicMaterial());
  mesh.bind(skeleton);
  outline.bind(skeleton);
  root.add(mesh, outline);
  context.LevelManager.disposeObject(root);
  assert.equal(disposed, 1);
  assert.equal(skeleton.boneTexture, null);
});

test('colisionar concede la habilidad configurada y consume el PowerUp', function(){
  const carrier = player(0);
  const item = pickup('jump', 2, { force: 8 });
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  assert.equal(carrier.getCharacteristic('jump').force, 8);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 2);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  collectPowerUps(game);
  assert.equal(carrier.powerUpEffects.size, 1);
});

test('el PowerUp sostiene al jugador y permite saltar antes de desaparecer', function(){
  const carrier = player(0, { gravity: true, jump: { force: 6 } });
  carrier.group.position.y = 1.5;
  const item = pickup('movement', 2, { speed: 2 });
  const game = gameFor([carrier, item]);
  const gravity = carrier.getCharacteristic('gravity');

  assert.equal(gravity.getLandingHeight(game, carrier, 0, 0, 1.5, 0.5), 1);
  carrier.group.position.y = 1;
  carrier.isGrounded = true;
  carrier.getCharacteristic('jump').jump(carrier, new THREE.Vector3(), game);
  assert.ok(carrier.velocityY > 0);
  carrier.group.position.y = 2;
  game._collectPowerUps(0.49);
  assert.equal(item.stored, false);
  assert.equal(carrier.getCharacteristic('movement').speed, 1);
  carrier.group.position.x = 5;
  game._collectPowerUps(0.01);
  assert.equal(item.stored, true);
  assert.equal(carrier.getCharacteristic('movement').speed, 2);
  assert.equal(game.pickupSmokes.length, 1);
  game._collectPowerUps(1);
  assert.equal(game.pickupSmokes.length, 1);
});

test('el impacto lateral bloquea y activa el PowerUp sin necesidad de solapamiento', function(){
  const carrier = player(-1.2);
  const item = pickup('jump', 2, { force: 8 });
  const game = gameFor([carrier, item]);
  const collision = carrier.getCharacteristic('collision');

  assert.equal(collision.collidesAt(game, carrier, -0.75, 0, null, false, true), true);
  game._collectPowerUps(1);
  assert.equal(item.stored, false);
  assert.equal(collision.collidesAt(game, carrier, -0.75, 0), true);
  game._collectPowerUps(0.5);
  assert.equal(item.stored, true);
  assert.equal(carrier.getCharacteristic('jump').force, 8);
});

test('golpear el PowerUp desde abajo detiene al jugador y activa su recogida', function(){
  const carrier = player(0, { gravity: true });
  carrier.velocityY = 10;
  const item = pickup('jump', 2, { force: 8 });
  item.group.position.y = 1.5;
  const game = gameFor([carrier, item]);

  context.GravityCharacteristic.applyCeiling(game, carrier, 0.1, 0, 0);
  assert.equal(carrier.velocityY, 0);
  assert.ok(Math.abs(carrier.group.position.y - 0.5) < 1e-12);
  game._collectPowerUps(0.5);
  assert.equal(item.stored, true);
  assert.equal(carrier.getCharacteristic('jump').force, 8);
});

test('el primer contacto conserva el destinatario y reproduce el sonido una sola vez', function(t){
  const played = [];
  const oldManager = context.window.FXManager;
  t.after(function(){ context.window.FXManager = oldManager; });
  context.window.FXManager = { has: function(){ return true; }, play: function(id){ played.push(id); } };
  const carrier = player(-1.2);
  const other = player(3);
  const item = entity({ collision: box, powerUp: true, fxSound: { collision: 'getPowerUp' } },
    { powerUp: [powerUpEntry('jump', 2, { force: 8 })] });
  const game = gameFor([carrier, other, item]);
  game._fxCollisionFrame = 1;
  carrier.getCharacteristic('collision').collidesAt(game, carrier, -0.75, 0);
  other.group.position.x = 0;
  game._collectPowerUps(0.25);
  game._fxCollisionFrame = 30;
  game._collectPowerUps(0.25);

  assert.equal(carrier.getCharacteristic('jump').force, 8);
  assert.equal(other.has('jump'), false);
  assert.deepEqual(played, ['getPowerUp']);
});

test('un PowerUp con menú no se retira mediante ShowMenu antes de su recogida', function(){
  const carrier = player(0);
  const item = pickup('jump', 2, { force: 8 });
  item.characteristics.showMenu = new context.ShowMenuCharacteristic({ menu: 'TutorialInGame' });
  const game = gameFor([carrier, item]);
  game._collectPowerUps(0);
  context.ShowMenuCharacteristic.collect(game);
  assert.equal(item.stored, false);
});

test('reiniciar cancela una recogida de PowerUp aún pendiente', function(){
  const carrier = player(0);
  const item = pickup('jump', 2, { force: 8 });
  const game = gameFor([carrier, item]);
  game._collectPowerUps(0);
  item.reset();
  carrier.group.position.x = 5;
  game._collectPowerUps(1);
  assert.equal(item.stored, false);
  assert.equal(carrier.has('jump'), false);
});

test('la recogida del BatThruster reproduce su FX una sola vez, incluso en el borde vertical', function(t){
  const levelContext = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R021.js'), 'utf8'), levelContext);
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const thruster = levelContext.window.Levels.P01R021.entities.find(function(e){ return e.type === 'BatThruster'; });
  const played = [];
  const oldManager = context.window.FXManager;
  t.after(function(){ context.window.FXManager = oldManager; });
  context.window.FXManager = { has: function(){ return true; }, play: function(...args){ played.push(args); } };

  for(const height of [thruster.y, thruster.y + 1]){
    const carrier = factory.create({ type: 'Batman', x: thruster.x, y: height, z: thruster.z });
    const item = factory.create(thruster);
    const game = gameFor([carrier, item], 'P01R021');
    game._fxCollisionFrame = 1;
    context.FXSoundCharacteristic.updateContacts(game);
    collectPowerUps(game);
    collectPowerUps(game);
    assert.equal(item.stored, true);
  }
  assert.deepEqual(played, [['getPowerUp', false, 1], ['getPowerUp', false, 1]]);
});

test('una entidad no controlada recoge un PowerUp sin reproducir el FX del jugador', function(t){
  const played = [];
  const oldManager = context.window.FXManager;
  t.after(function(){ context.window.FXManager = oldManager; });
  context.window.FXManager = { has: function(){ return true; }, play: function(...args){ played.push(args); } };
  const controlled = player(10);
  const carrier = player(0);
  const item = entity({ collision: box, powerUp: true, fxSound: { collision: 'getPowerUp' } },
    { powerUp: [powerUpEntry('jump', 2, { force: 8 })] });
  const game = gameFor([controlled, carrier, item]);
  collectPowerUps(game);
  assert.equal(item.stored, true);
  assert.equal(carrier.has('jump'), true);
  assert.equal(played.length, 0);
});

test('el BatBag muestra su menu al recogerlo y concede carry', function(t){
  const levelContext = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R004.js'), 'utf8'), levelContext);
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const instance = levelContext.window.P01R004.entities.find(function(e){ return e.type === 'BatBag'; });
  const item = new context.EntityFactory(definitions).create(instance);
  const carrier = player(instance.x);
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = gameFor([carrier, item], 'P01R004');
  const menu = {};
  let close;
  const oldManager = context.window.MenuManager;
  const oldAdd = context.window.addEventListener;
  const oldRemove = context.window.removeEventListener;
  t.after(function(){
    context.window.MenuManager = oldManager;
    context.window.addEventListener = oldAdd;
    context.window.removeEventListener = oldRemove;
  });
  context.window.MenuManager = { get: function(id){ assert.equal(id, 'TutorialInGame'); return menu; } };
  const listeners = new Map();
  context.window.addEventListener = function(type, listener){ listeners.set(type, listener); close = listener; };
  context.window.removeEventListener = function(type, listener){ assert.equal(listeners.get(type), listener); listeners.delete(type); };
  game.pauseGame = function(selected){ assert.equal(selected, menu); this.paused = true; };
  game.resumeGame = function(){ this.paused = false; };

  collectPowerUps(game);

  assert.equal(carrier.has('carry'), true);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  assert.equal(game.paused, true);
  assert.equal(game._consumedShowMenus.has(game._powerUpKey('P01R004', 1)), true);
  let prevented = false;
  close({ repeat: true });
  assert.equal(game.paused, true);
  close({ repeat: false, preventDefault: function(){ prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(game.paused, false);
  assert.equal(listeners.size, 0);
});

test('el tutorial se cierra con clic y elimina los controles de cierre', function(t){
  const carrier = player(0);
  const first = entity({ collision: box }, { showMenu: { menu: 'TutorialInGame' } });
  const second = entity({ collision: box }, { showMenu: { menu: 'TutorialInGame' } });
  const game = gameFor([carrier, first, second]);
  const oldManager = context.window.MenuManager;
  const oldAdd = context.window.addEventListener;
  const oldRemove = context.window.removeEventListener;
  t.after(function(){
    context.window.MenuManager = oldManager;
    context.window.addEventListener = oldAdd;
    context.window.removeEventListener = oldRemove;
  });
  const listeners = new Map();
  context.window.MenuManager = { get: function(){ return {}; } };
  context.window.addEventListener = function(type, listener){ listeners.set(type, listener); };
  context.window.removeEventListener = function(type, listener){
    assert.equal(listeners.get(type), listener);
    listeners.delete(type);
  };
  game.pauseGame = function(){ this.paused = true; };
  let resumes = 0;
  game.resumeGame = function(){ resumes += 1; this.paused = false; };

  for(const index of [1, 2]){
    assert.equal(context.ShowMenuCharacteristic.show(game, game.entities[index], index), true);
    assert.equal(game.paused, true);
    assert.equal(listeners.size, 2);
    let prevented = false;
    listeners.get('click')({ preventDefault: function(){ prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(game.paused, false);
    assert.equal(listeners.size, 0);
  }
  assert.equal(resumes, 2);
});

test('un menu ya mostrado no impide recuperar equipo provisional', function(t){
  const carrier = player(0);
  const item = equipmentPickup('jump', null);
  item.characteristics.showMenu = new context.ShowMenuCharacteristic({ menu: 'TutorialInGame' });
  const game = gameFor([carrier, item]);
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  context.window.MenuManager = { get: function(){ return {}; } };
  let shown = 0;
  game.pauseGame = function(){ shown += 1; };

  collectPowerUps(game);
  game._rollbackPendingEquipment();
  game._applyConsumedPowerUps('A');
  assert.equal(item.stored, false);
  assert.equal(carrier.has('jump'), false);

  collectPowerUps(game);
  assert.equal(carrier.has('jump'), true);
  assert.equal(item.stored, true);
  assert.equal(shown, 1);
});

test('un disparador de menu sin PowerUp sigue consumiendose al tocarlo', function(t){
  const carrier = player(0);
  const trigger = entity({ collision: box }, { showMenu: { menu: 'TutorialInGame' } });
  const game = gameFor([carrier, trigger]);
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  context.window.MenuManager = { get: function(){ return {}; } };
  game.pauseGame = function(){ this.paused = true; };

  context.ShowMenuCharacteristic.collect(game);
  assert.equal(game.paused, true);
  assert.equal(trigger.stored, true);
  assert.equal(trigger.group.parent, null);
  trigger.stored = false;
  game._applyConsumedPowerUps('A');
  assert.equal(trigger.stored, true);
});

test('messageType muestra solo el primer menu de cada tipo entre entidades y niveles', function(t){
  const carrier = player(0);
  const trigger = function(options){
    return entity({ collision: box }, { showMenu: options });
  };
  const first = trigger({ menu: 'TutorialInGame', messageType: 'help' });
  const duplicate = trigger({ menu: 'OtroMenu', messageType: 'help' });
  const different = trigger({ menu: 'TutorialInGame', messageType: 'other' });
  const untyped = trigger({ menu: 'TutorialInGame' });
  const game = gameFor([carrier, first, duplicate, different, untyped]);
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  const shown = [];
  context.window.MenuManager = { get: function(id){ return { id }; } };
  game.pauseGame = function(menu){ shown.push(menu.id); this.paused = true; };

  context.ShowMenuCharacteristic.collect(game);
  assert.deepEqual(shown, ['TutorialInGame']);
  game.paused = false;
  game.currentLevelName = 'B';
  context.ShowMenuCharacteristic.collect(game);
  assert.deepEqual(shown, ['TutorialInGame', 'TutorialInGame']);
  assert.equal(duplicate.stored, false);
  assert.equal(different.stored, true);
  game.paused = false;
  context.ShowMenuCharacteristic.collect(game);
  assert.deepEqual(shown, ['TutorialInGame', 'TutorialInGame', 'TutorialInGame']);
  assert.equal(untyped.stored, true);
});

test('un PowerUp con un messageType ya mostrado se recoge sin abrir el menu', function(t){
  const carrier = player(0);
  const first = entity({ collision: box }, { showMenu: { menu: 'TutorialInGame', messageType: 'help' } });
  const item = pickup('jump', null);
  item.characteristics.showMenu = new context.ShowMenuCharacteristic({ menu: 'TutorialInGame', messageType: 'help' });
  const game = gameFor([carrier, first, item]);
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  context.window.MenuManager = { get: function(){ return {}; } };
  let shown = 0;
  game.pauseGame = function(){ shown += 1; this.paused = true; };

  context.ShowMenuCharacteristic.collect(game);
  game.paused = false;
  collectPowerUps(game);

  assert.equal(shown, 1);
  assert.equal(item.stored, true);
  assert.equal(carrier.has('jump'), true);
});

test('el easter egg real muestra su menu solo la primera vez entre niveles', function(t){
  const levelContext = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R008.js'), 'utf8'), levelContext);
  const instance = levelContext.window.P01R008.entities.find(function(e){ return e.type === 'JokerHead'; });
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const first = factory.create(instance);
  const second = factory.create(instance);
  const carrier = player(instance.x);
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = gameFor([carrier, first], 'P01R008');
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  const texts = {};
  const menu = { setEntityText: function(id, value){ texts[id] = value; } };
  let shown = 0;
  context.window.MenuManager = { get: function(id){ assert.equal(id, 'TutorialInGame'); return menu; } };
  game.pauseGame = function(selected){ assert.equal(selected, menu); shown += 1; this.paused = true; };

  collectPowerUps(game);

  assert.equal(first.stored, true);
  assert.equal(game.paused, true);
  assert.equal(shown, 1);
  assert.equal(texts.dynamicTitle, instance.showMenu.dynamicTitle);
  assert.equal(texts.dynamicText, instance.showMenu.dynamicText);

  game.paused = false;
  game.currentLevelName = 'OtherLevel';
  game.entities = [carrier, second];
  game.scene.add(second.group);
  collectPowerUps(game);

  assert.equal(second.stored, true);
  assert.equal(second.group.parent, null);
  assert.equal(shown, 1);
  assert.equal(game.paused, false);
});

test('los PowerUps reales de P01R008 y P01R016 muestran EXTRA POWER una sola vez en cualquier orden', async function(t){
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const levels = {};
  for(const name of ['P01R008', 'P01R016']){
    const levelContext = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', name + '.js'), 'utf8'), levelContext);
    levels[name] = levelContext.window[name];
  }
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });

  for(const order of [['P01R008', 'P01R016'], ['P01R016', 'P01R008']]){
    const firstInstance = levels[order[0]].entities.find(function(e){ return e.type === 'BatPowerUp'; });
    const secondInstance = levels[order[1]].entities.find(function(e){ return e.type === 'BatPowerUp'; });
    const first = factory.create(firstInstance);
    const second = factory.create(secondInstance);
    const carrier = player(firstInstance.x);
    const nextCarrier = player(secondInstance.x);
    carrier.setPosition(firstInstance.x, firstInstance.z, firstInstance.y);
    nextCarrier.setPosition(secondInstance.x, secondInstance.z, secondInstance.y);
    const game = gameFor([carrier, first], order[0]);
    Object.assign(game, {
      debugger: { clearLevel: function(){}, initializeLevel: function(){} },
      cameraManager: { applyLevelDistances: function(){}, reset: function(){} },
      lightManager: { applyLevelConfig: function(){} },
      onResize: function(){},
      _setNavigationEnabled: function(){}
    });
    game.levelManager = new context.LevelManager(game);
    game.levelManager.getLevel = function(name){ return levels[name]; };
    game.levelManager.preloadedLevels.set(order[1], [nextCarrier, second]);
    game.levelManager.preloadLinkedLevels = function(){};
    let shown = 0;
    context.window.MenuManager = { get: function(id){ assert.equal(id, 'TutorialInGame'); return {}; } };
    game.pauseGame = function(){ shown += 1; this.paused = true; };

    collectPowerUps(game);
    assert.equal(first.stored, true);
    assert.equal(shown, 1);
    game.paused = false;
    game.loadLevel(order[1], null, null, { keepLives: true });
    await new Promise(setImmediate);
    collectPowerUps(game);

    assert.equal(second.stored, true);
    assert.equal(shown, 1);
    assert.equal(nextCarrier.has('jump'), true);
    assert.equal(nextCarrier.getCharacteristic('movement').getSpeed(nextCarrier), 2.4);
  }
});

test('messageType debe ser una cadena no vacia cuando se proporciona', function(){
  for(const messageType of ['', null, 0, false]){
    assert.throws(function(){
      return new context.ShowMenuCharacteristic({ menu: 'TutorialInGame', messageType });
    }, /messageType no vacio/);
  }
});

test('el equipo recogido reaparece y se retira del jugador al morir antes de salir del nivel', function(){
  const carrier = player(0);
  const item = equipmentPickup('jump', null, { force: 9 });
  const game = gameFor([carrier, item]);
  game.cameraManager = { reset: function(){} };
  game.levelManager = new context.LevelManager(game);

  collectPowerUps(game);
  assert.equal(carrier.has('jump'), true);
  assert.equal(item.stored, true);
  assert.equal(game._consumedPowerUps.size, 0);

  game.resetLevel();

  assert.equal(carrier.has('jump'), false);
  assert.equal(item.stored, false);
  assert.equal(item.group.parent, game.scene);
  assert.equal(game._pendingEquipmentPowerUps.size, 0);
  collectPowerUps(game);
  assert.equal(carrier.has('jump'), true);
});

test('el equipo solo se fija al salir del nivel y sobrevive a reinicios y reentradas', async function(){
  const carrier = player(0);
  const item = equipmentPickup('jump', null, { force: 9 });
  const nextCarrier = player(5);
  const game = gameFor([carrier, item], 'A');
  Object.assign(game, {
    debugger: { clearLevel: function(){}, initializeLevel: function(){} },
    cameraManager: { applyLevelDistances: function(){}, reset: function(){} },
    lightManager: { applyLevelConfig: function(){} },
    onResize: function(){},
    _setNavigationEnabled: function(){},
    entityFactory: { create: function(){ return player(0); } }
  });
  game.levelManager = new context.LevelManager(game);
  game.levelManager.preloadedLevels.set('B', [nextCarrier]);
  game.levelManager.preloadLinkedLevels = function(){};
  context.window.Levels = { A: { name: 'A', entities: [] }, B: { name: 'B', entities: [] } };

  collectPowerUps(game);
  game.loadLevel('B', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(nextCarrier.getCharacteristic('jump').force, 9);
  assert.equal(game._consumedPowerUps.has(JSON.stringify(['A', 1])), true);
  assert.equal(game._pendingEquipmentPowerUps.size, 0);

  game.resetLevel();
  assert.equal(nextCarrier.has('jump'), true);
  game.loadLevel('A', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(game.controlledEntity.getCharacteristic('jump').force, 9);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
});

test('active:false desactiva la habilidad y el PowerUp recogido desaparece', function(){
  const carrier = player(0, { planning: true });
  const add = pickup('jump', null);
  const disable = entity({ collision: box, powerUp: true }, { powerUp: [{ characteristic: 'jump', active: false, fixed: true }] });
  const game = gameFor([carrier, add, disable]);
  collectPowerUps(game);
  assert.equal(carrier.has('jump'), false);
  assert.equal(carrier.powerUpEffects.has('fixed:jump'), true);
  assert.equal(carrier.has('planning'), true);
  for(const item of [add, disable]){
    assert.equal(item.stored, true);
    assert.equal(item.group.parent, null);
  }
  assert.equal(game.pickupSmokes.length, 2);
  assert.equal(game._consumedPowerUps.size, 2);
  const next = pickup('jump', null);
  game.entities.push(next);
  game.scene.add(next.group);
  collectPowerUps(game);
  assert.equal(carrier.has('jump'), true);
});

test('caducar carry temporal devuelve los objetos almacenados', function(){
  const carrier = player(0);
  const stored = entity({ storable: true }, { x: 4, y: 1, z: 2 });
  const game = gameFor([carrier, stored]);
  carrier.addPowerUp(powerUp([{ characteristic: 'carry', fixed: false, steps: 1 }]));
  carrier.getCharacteristic('carry').store(game, stored);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.has('carry'), false);
  assert.equal(stored.stored, false);
  assert.equal(stored.group.parent, game.scene);
  assert.deepEqual(stored.getPosition().toArray(), [4, 1, 2]);
});

test('BatPowerUp de P01R011 concede shield durante los segundos configurados y se puede volver a recoger', function(){
  load('Levels/P01R011.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const instance = context.window.P01R011.entities.find(function(e){ return e.type === 'BatPowerUp'; });
  const item = factory.create(instance);
  const carrier = player(instance.x, { life: { lives: 3 } });
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = gameFor([carrier, item], 'P01R011');
  collectPowerUps(game);
  assert.equal(carrier.getCharacteristic('shield').remaining, 10);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
  const attacker = entity({ collision: box, damage: true }, { x: instance.x, y: instance.y, z: instance.z });
  game.entities.push(attacker);
  game._updateEntities(9);
  assert.equal(carrier.getCharacteristic('shield').remaining, 1);
  assert.equal(carrier.getCharacteristic('life').currentLives, 3);
  game._updateEntities(1);
  assert.equal(carrier.has('shield'), false);
  assert.equal(carrier.powerUpEffects.size, 0);
  assert.equal(carrier.getCharacteristic('life').currentLives, 2);
  const next = timedPickup('shield', 10);
  game.entities.push(next);
  next.setPosition(instance.x, instance.z, instance.y);
  game.scene.add(next.group);
  collectPowerUps(game);
  assert.equal(carrier.getCharacteristic('shield').remaining, 10);
});

test('BatPowerUp de P01R016 modifica movement durante los pasos configurados', function(){
  load('Levels/P01R016.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const instance = context.window.P01R016.entities.find(function(e){ return e.type === 'BatPowerUp'; });
  const item = factory.create(instance);
  const carrier = player(instance.x);
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = gameFor([carrier, item], 'P01R016');

  carrier.update(new THREE.Vector3(1, 0, 0), 1);
  assert.equal(carrier.getPosition().x, instance.x + 1);
  carrier.setPosition(instance.x, instance.z, instance.y);
  collectPowerUps(game);
  assert.equal(instance.powerUp.characteristics[0].name, 'movement');
  assert.equal(carrier.powerUpEffects.get('movement').remaining, 99);

  carrier.update(new THREE.Vector3(1, 0, 0), 1);
  assert.equal(carrier.getPosition().x, instance.x + 2.4);
  carrier.advancePowerUps(49, game);
  assert.equal(carrier.getCharacteristic('movement').getSpeed(carrier), 2.4);
  carrier.advancePowerUps(0.5, game);
  assert.equal(carrier.has('movement'), true);
  assert.equal(carrier.getCharacteristic('movement').getSpeed(carrier), 1);
});

test('el HUD muestra la cuenta regresiva de movement en ordenador y movil', function(){
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  for(const filename of ['hud.json', 'hud.mobile.json']){
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', filename), 'utf8'));
    const speedText = config.elements.find(function(element){ return element.id === 'hud-thunder-count'; });
    assert.equal(speedText.text, '{speed}');
    const hud = new Hud('');
    const text = { textContent: '' };
    hud.elements = [{ element: text, template: speedText.text, last: null }];
    hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
    context.window.Hud = hud;
    const carrier = player(0);
    const game = gameFor([carrier]);
    game.started = true;
    game.gameOver = false;
    try {
      carrier.addPowerUp(powerUp([{ characteristic: 'movement', fixed: false, steps: 10, speed: 2.4 }]));
      game._updateHud();
      assert.equal(text.textContent, '10');
      carrier.advancePowerUps(1.1, game);
      game._updateHud();
      assert.equal(text.textContent, '9');
      carrier.advancePowerUps(8.9, game);
      game._updateHud();
      assert.equal(text.textContent, '0');
      assert.equal(carrier.has('movement'), true);
    } finally {
      delete context.window.Hud;
    }
  }
});

test('BatBoots habilita el salto y actualiza su icono en ambos HUD hasta perder la habilidad', function(){
  load('Levels/P01R012.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  definitions.Batman.characteristics.jump.active = false;
  const factory = new context.EntityFactory(definitions);
  const boots = context.window.Levels.P01R012.entities.find(function(e){ return e.type === 'BatBoots'; });
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /#hud-batboots\s*\{\s*filter:\s*grayscale\(1\)/);
  assert.match(css, /#hud-batboots\.active\s*\{\s*filter:\s*none/);
  for(const filename of ['hud.json', 'hud.mobile.json']){
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', filename), 'utf8'));
    const image = config.elements.find(function(element){ return element.id === 'hud-batboots'; });
    assert.equal(image.src, '../Assets/Hud/BatBoots.webp');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', 'Hud', image.src)));
    let active = false;
    const hud = new Hud('');
    hud.elements = [{ element: { id: image.id, classList: { toggle: function(name, value){ if(name === 'active') active = value; } } }, frame: { style: {} }, template: null }];
    hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
    context.window.Hud = hud;
    const carrier = factory.create({ type: 'Batman', x: boots.x, y: boots.y, z: boots.z });
    const item = factory.create(boots);
    const game = gameFor([carrier, item], 'P01R012');
    game._consumedShowMenus = new Set([game._powerUpKey('P01R012', 1)]);
    game.started = true;
    game.gameOver = false;
    try {
      game._updateHud();
      assert.equal(active, false);
      assert.equal(carrier.has('jump'), false);
      carrier.perform('jump');
      assert.equal(carrier.velocityY, 0);
      collectPowerUps(game);
      game._updateHud();
      assert.equal(active, true);
      assert.equal(item.stored, true);
      assert.equal(carrier.powerUpEffects.get('fixed:jump').remaining, null);
      carrier.perform('jump');
      assert.ok(Math.abs(carrier.velocityY - Math.sqrt(2 * carrier.getCharacteristic('gravity').accelerationUp * carrier.getCharacteristic('jump').height)) < 1e-9);
      assert.ok(carrier.velocityY > 0);
      carrier.addPowerUp(powerUp([{ characteristic: 'jump', active: false, fixed: true }]), game);
      game._updateHud();
      assert.equal(active, false);
      assert.equal(carrier.has('jump'), false);
    } finally {
      delete context.window.Hud;
    }
  }
});

test('BatThruster habilita el planeo y actualiza su icono en ambos HUD', function(){
  load('Levels/P01R021.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  definitions.Batman.characteristics.planning.active = false;
  const factory = new context.EntityFactory(definitions);
  const thruster = context.window.Levels.P01R021.entities.find(function(e){ return e.type === 'BatThruster'; });
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /#hud-batthruster\s*\{\s*filter:\s*grayscale\(1\)/);
  assert.match(css, /#hud-batthruster\.active\s*\{\s*filter:\s*none/);
  for(const filename of ['hud.json', 'hud.mobile.json']){
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', filename), 'utf8'));
    const image = config.elements.find(function(element){ return element.id === 'hud-batthruster'; });
    assert.equal(image.src, '../Assets/Hud/BatThruster.webp');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', 'Hud', image.src)));
    let active = false;
    const hud = new Hud('');
    hud.elements = [{ element: { id: image.id, classList: { toggle: function(name, value){ if(name === 'active') active = value; } } }, frame: { style: {} }, template: null }];
    hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
    context.window.Hud = hud;
    const carrier = factory.create({ type: 'Batman', x: thruster.x, y: thruster.y, z: thruster.z });
    const item = factory.create(thruster);
    const game = gameFor([carrier, item], 'P01R021');
    game.started = true;
    game.gameOver = false;
    try {
      game._updateHud();
      assert.equal(active, false);
      assert.equal(carrier.has('planning'), false);
      collectPowerUps(game);
      game._updateHud();
      assert.equal(active, true);
      assert.equal(item.stored, true);
      assert.equal(carrier.has('planning'), true);
      carrier.addPowerUp(powerUp([{ characteristic: 'planning', active: false, fixed: true }]), game);
      game._updateHud();
      assert.equal(active, true);
    } finally {
      delete context.window.Hud;
    }
  }
});

test('BatThruster y BatBelt conservan los equipos anteriores y sus iconos al restaurar', function(t){
  const levelContext = { window: {} };
  for(const name of ['P01R012', 'P01R021', 'P01R027']){
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', name + '.js'), 'utf8'), levelContext);
  }
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const boots = levelContext.window.Levels.P01R012.entities.find(function(e){ return e.type === 'BatBoots'; });
  const thruster = levelContext.window.Levels.P01R021.entities.find(function(e){ return e.type === 'BatThruster'; });
  const belt = levelContext.window.Levels.P01R027.entities.find(function(e){ return e.type === 'BatBelt'; });
  const carrier = factory.create({ type: 'Batman', x: boots.x, y: boots.y, z: boots.z });
  const bootsItem = factory.create(boots);
  const game = gameFor([carrier, bootsItem], 'P01R012');
  game._consumedShowMenus = new Set([game._powerUpKey('P01R012', 1)]);
  collectPowerUps(game);
  const bootsEntry = carrier.powerUpEffects.get('fixed:jump').entry;
  const jump = carrier.getCharacteristic('jump');
  const jumpHeight = jump.height;
  const jumpDistance = jump.distance;

  const thrusterItem = factory.create(thruster);
  carrier.setPosition(thruster.x, thruster.z, thruster.y);
  game.entities = [carrier, thrusterItem];
  game.currentLevelName = 'P01R021';
  game.scene.add(thrusterItem.group);
  collectPowerUps(game);

  assert.equal(thrusterItem.stored, true);
  assert.equal(carrier.powerUpEffects.get('fixed:jump').entry, bootsEntry);
  assert.equal(carrier.has('jump'), true);
  assert.equal(carrier.has('planning'), true);
  assert.equal(jump.height, jumpHeight);
  assert.equal(jumpDistance, 0.5);
  assert.equal(jump.distance, 1);
  carrier.perform('jump', new THREE.Vector3(1, 0, 0));
  const gravity = carrier.getCharacteristic('gravity');
  const flightTime = carrier.velocityY / gravity.accelerationUp + Math.sqrt(2 * jump.height / gravity.accelerationDown);
  assert.ok(Math.abs(jump.horizontalSpeed * flightTime - 1) < 1e-9);

  const beltItem = factory.create(belt);
  carrier.setPosition(belt.x, belt.z, belt.y);
  game.entities = [carrier, beltItem];
  game.currentLevelName = 'P01R027';
  game.scene.add(beltItem.group);
  collectPowerUps(game);
  assert.equal(beltItem.stored, true);
  assert.equal(jump.distance, 2);

  const restored = factory.create({ type: 'Batman' });
  restored.restorePowerUps(JSON.parse(JSON.stringify(carrier.getPowerUpSnapshot())));
  game.controlledEntity = restored;
  game.started = true;
  game.gameOver = false;
  const active = {};
  const previousHud = context.window.Hud;
  t.after(function(){ context.window.Hud = previousHud; });
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  const hud = new Hud('');
  hud.elements = ['hud-batboots', 'hud-batthruster', 'hud-batbelt'].map(function(id){
    return { element: { id, classList: { toggle: function(name, value){ if(name === 'active') active[id] = value; } } }, frame: { style: {} }, template: null };
  });
  hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
  context.window.Hud = hud;
  game._updateHud();
  assert.equal(restored.has('jump'), true);
  assert.equal(restored.has('planning'), true);
  assert.equal(restored.getCharacteristic('jump').distance, 2);
  assert.equal(active['hud-batboots'], true);
  assert.equal(active['hud-batthruster'], true);
  assert.equal(active['hud-batbelt'], true);
});

test('recoger BatThruster antes de BatBoots conserva la distancia mejorada', function(){
  const levelContext = { window: {} };
  for(const name of ['P01R012', 'P01R021']){
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', name + '.js'), 'utf8'), levelContext);
  }
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const boots = levelContext.window.Levels.P01R012.entities.find(function(e){ return e.type === 'BatBoots'; });
  const thruster = levelContext.window.Levels.P01R021.entities.find(function(e){ return e.type === 'BatThruster'; });
  const carrier = factory.create({ type: 'Batman', x: thruster.x, y: thruster.y, z: thruster.z });
  const item = factory.create(thruster);
  const game = gameFor([carrier, item], 'P01R021');
  collectPowerUps(game);
  assert.equal(item.stored, true);
  assert.equal(carrier.has('planning'), true);
  assert.equal(carrier.has('jump'), true);
  assert.equal(carrier.getCharacteristic('jump').distance, 1);
  const bootsItem = factory.create(boots);
  carrier.setPosition(boots.x, boots.z, boots.y);
  game.currentLevelName = 'P01R012';
  game.entities = [carrier, bootsItem];
  game.scene.add(bootsItem.group);
  game._consumedShowMenus = new Set([game._powerUpKey('P01R012', 1)]);
  collectPowerUps(game);
  assert.equal(bootsItem.stored, true);
  assert.equal(carrier.getCharacteristic('jump').distance, 1);
  const restored = factory.create({ type: 'Batman' });
  carrier.transferPowerUpsTo(restored);
  assert.equal(restored.getCharacteristic('jump').distance, 1);
  assert.deepEqual(Array.from(restored.powerUpEffects.values(), function(effect){ return effect.entry.hudId; }).sort(),
    ['hud-batboots', 'hud-batthruster', 'hud-batthruster']);
});

test('equipos que modifican una misma caracteristica conservan sus efectos al retirar otros', function(){
  const carrier = player(0);
  const first = equipmentPickup('movement', null, { speed: 2 });
  const second = equipmentPickup('movement', null, { speed: 3 });
  const third = equipmentPickup('movement', null, { speed: 4 });
  const game = gameFor([carrier, first, second, third]);
  collectPowerUps(game);
  const pending = Array.from(game._pendingEquipmentPowerUps.values());
  assert.equal(pending.length, 3);
  assert.equal(carrier.getCharacteristic('movement').speed, 4);
  carrier.addPowerUp(powerUp([{ characteristic: 'movement', fixed: false, steps: 1, speed: 5 }]), game);
  assert.equal(carrier.getCharacteristic('movement').speed, 5);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.getCharacteristic('movement').speed, 4);
  carrier.removePowerUpEffect(pending[1].effects[0], game);
  assert.equal(carrier.getCharacteristic('movement').speed, 4);
  carrier.removePowerUpEffect(pending[2].effects[0], game);
  assert.equal(carrier.getCharacteristic('movement').speed, 2);
  carrier.removePowerUpEffect(pending[0].effects[0], game);
  assert.equal(carrier.getCharacteristic('movement').speed, 1);
});

test('el HUD conserva el icono del equipo antiguo junto a otro equipo de la misma caracteristica', function(t){
  const carrier = player(0);
  const modern = new context.Entity({ type: 'equipment', characteristics: { collision: box, powerUp: true }, visual: {} },
    { powerUp: { hudId: 'custom-image', fixed: true, characteristics: [{ name: 'jump', height: 1 }] } });
  const legacy = equipmentPickup('jump', null, { height: 2 });
  const game = gameFor([carrier, modern, legacy]);
  collectPowerUps(game);
  game.started = true;
  const states = {};
  const previousHud = context.window.Hud;
  t.after(function(){ context.window.Hud = previousHud; });
  context.window.Hud = {
    setVisible: function(){},
    setImageState: function(id, active){ states[id] = active; },
    update: function(){},
    updatePowerUps: function(){}
  };
  game._updateHud();
  assert.equal(states['hud-batboots'], true);
});

test('el HUD muestra la cuenta de Shield desde su recogida hasta cero en ordenador y movil', function(){
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  for(const filename of ['hud.json', 'hud.mobile.json']){
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', filename), 'utf8'));
    const shieldText = config.elements.find(function(element){ return element.id === 'hud-shield-count'; });
    const shieldImage = config.elements.find(function(element){ return element.id === 'hud-shield'; });
    assert.equal(shieldText.text, '{shield}');
    assert.equal(shieldImage.src, '../Assets/Hud/shield.webp');
    const hud = new Hud('');
    const text = { textContent: '' };
    hud.elements = [{ element: text, template: shieldText.text, last: null }];
    hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
    context.window.Hud = hud;
    const carrier = player(0);
    const item = timedPickup('shield', 10);
    const game = gameFor([carrier, item]);
    Object.assign(game, {
      started: true, gameOver: false, dying: false, levelLoading: false, levelTransitioned: false,
      _last: 0,
      debugger: { update: function(){} },
      _updateAnimations: function(){},
      _updateSmoke: function(){},
      _getCameraRelativeDirection: function(move){ return move; },
      _respondToDoorEntry: function(){ return null; },
      _hasNavigationEntityFallen: function(){ return false; },
      _scheduleTick: function(){},
      cameraManager: { controls: null, camera: {} },
      renderer: { render: function(){} }
    });
    try {
      game._updateHud();
      assert.equal(text.textContent, '0');
      collectPowerUps(game);
      game._updateHud();
      assert.equal(text.textContent, '10');
      game._updateShields(1);
      game._updateHud();
      assert.equal(text.textContent, '9');
      game._updateShields(9);
      game._updateHud();
      assert.equal(carrier.has('shield'), false);
      assert.equal(text.textContent, '0');
      carrier.addPowerUp(powerUp([{ characteristic: 'shield', fixed: true, seconds: -1 }]));
      game._updateHud();
      assert.equal(text.textContent, String.fromCharCode(8734));
      carrier.addPowerUp(powerUp([{ characteristic: 'shield', active: false, fixed: true }]), game);
      game._updateHud();
      assert.equal(text.textContent, '0');
    } finally {
      delete context.window.Hud;
    }
  }
});

test('shield adquirido conserva los segundos restantes al reiniciar, transferir y restaurar', function(){
  const carrier = player(0);
  const game = gameFor([carrier]);
  carrier.addPowerUp(powerUp([{ characteristic: 'shield', fixed: false, segs: 99 }]));
  game._updateEntities(25);
  assert.equal(carrier.getCharacteristic('shield').remaining, 74);
  const snapshot = carrier.getPowerUpSnapshot();
  assert.equal(snapshot[0].remaining, 74);
  assert.equal(snapshot[0].options.seconds, undefined);
  carrier.reset();
  assert.equal(carrier.getCharacteristic('shield').remaining, 74);
  const next = player(0);
  carrier.transferPowerUpsTo(next);
  assert.equal(next.getCharacteristic('shield').remaining, 74);
  const restored = player(0);
  restored.restorePowerUps(snapshot);
  assert.equal(restored.getCharacteristic('shield').remaining, 74);
  const infinite = player(0);
  infinite.addPowerUp(powerUp([{ characteristic: 'shield', fixed: true, seconds: -1 }]));
  const saved = infinite.getPowerUpSnapshot();
  restored.restorePowerUps(saved);
  assert.equal(restored.getCharacteristic('shield').remaining, -1);
});

test('shield adquirido conserva su duracion durante un cambio real de nivel', async function(){
  const carrier = player(0);
  const next = player(0);
  const game = gameFor([carrier], 'A');
  carrier.addPowerUp(powerUp([{ characteristic: 'shield', fixed: false, segs: 99 }]));
  game._updateEntities(25);
  Object.assign(game, {
    debugger: { clearLevel: function(){}, initializeLevel: function(){} },
    cameraManager: { applyLevelDistances: function(){}, reset: function(){} },
    lightManager: { applyLevelConfig: function(){} },
    onResize: function(){},
    _setNavigationEnabled: function(){}
  });
  game.levelManager = new context.LevelManager(game);
  game.levelManager.preloadedLevels.set('B', [next]);
  game.levelManager.preloadLinkedLevels = function(){};
  context.window.Levels = { B: { name: 'B', entities: [] } };
  game.loadLevel('B', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(next.getCharacteristic('shield').remaining, 74);
  game._updateEntities(74);
  assert.equal(next.has('shield'), false);
});

test('planning permite corregir el rumbo en el aire y, sin ella, conserva el rumbo de despegue', function(){
  const direction = new THREE.Vector3(-1, 0, 0);
  const locked = player(0);
  locked.update(new THREE.Vector3(1, 0, 0), 1, null);
  locked.setPosition(0, 0, 0);
  locked.isGrounded = false;
  const lockedMove = locked.resolveMovementDirection(direction);
  locked.update(lockedMove, 1, null, direction);
  assert.equal(locked.getPosition().x, 1);
  assert.equal(locked.getPosition().z, 0);

  const glider = player(0, { planning: true });
  glider.isGrounded = false;
  glider.getCharacteristic('movement').getAirDirection().set(1, 0, 0);
  const steeredMove = glider.resolveMovementDirection(direction);
  glider.update(steeredMove, 1, null, direction);
  assert.equal(glider.getPosition().x, -1);
  assert.equal(glider.getPosition().z, 0);
});

test('planning se puede conceder como PowerUp', function(){
  const carrier = player(0);
  carrier.addPowerUp(powerUp([{ characteristic: 'planning', fixed: true }]));
  assert.equal(carrier.has('planning'), true);
});

test('planning solo se activa cuando su valor de configuración es true', function(){
  const disabled = player(0, { planning: false });
  disabled.isGrounded = false;
  disabled.getCharacteristic('movement').getAirDirection().set(1, 0, 0);
  assert.equal(disabled.has('planning'), false);
  assert.equal(disabled.resolveMovementDirection(new THREE.Vector3(-1, 0, 0)).x, 1);

  const enabled = player(0, { planning: true });
  assert.equal(enabled.has('planning'), true);
});

test('carry false no se considera una característica activa', function(){
  const carrier = player(0, { carry: false });
  assert.equal(carrier.has('carry'), false);
});

test('planning permite dirigir la subida y la caída, y jump sin planning bloquea la caída', function(){
  const jumper = player(0, { jump: { force: 6 }, gravity: { acceleration: 18 }, planning: true });
  jumper.update(new THREE.Vector3(1, 0, 0), 0.1, 0);
  jumper.perform('jump');
  assert.equal(jumper.getCharacteristic('jump').getPhase(jumper), 'ascending');
  const ascendingDirection = jumper.resolveMovementDirection(new THREE.Vector3(-1, 0, 0));
  assert.equal(ascendingDirection.x, -1);
  jumper.update(ascendingDirection, 0.1, null);
  assert.equal(jumper.getPosition().x, 0);

  jumper.velocityY = 0;
  const fallingDirection = jumper.resolveMovementDirection(new THREE.Vector3(-1, 0, 0));
  assert.equal(fallingDirection.x, -1);
  jumper.update(fallingDirection, 0.1, null);
  assert.equal(jumper.getPosition().x, -0.1);

  const noPlanning = player(0, { jump: { force: 6 }, gravity: { acceleration: 18 } });
  noPlanning.update(new THREE.Vector3(1, 0, 0), 0.1, 0);
  noPlanning.perform('jump');
  noPlanning.velocityY = 0;
  assert.equal(noPlanning.resolveMovementDirection(new THREE.Vector3(-1, 0, 0)).lengthSq(), 0);
});

test('sin planning el salto avanza solo mientras se mantiene una direccion durante la subida', function(){
  const jumper = player(0, { jump: { force: 6 }, planning: false });
  jumper.characteristics.view3d = {};
  jumper.instance.rotation = { y: 90 };
  jumper.group.rotation.y = 0;
  jumper.perform('jump', new THREE.Vector3());
  const stationary = jumper.resolveMovementDirection(new THREE.Vector3());
  assert.equal(stationary.lengthSq(), 0);
  const forward = jumper.resolveMovementDirection(new THREE.Vector3(0, 0, -1));
  assert.ok(Math.abs(forward.x - 1) < 1e-10);
  assert.ok(Math.abs(forward.z) < 1e-10);
  jumper.update(forward, 0.1, null);
  assert.equal(jumper.resolveMovementDirection(new THREE.Vector3()).lengthSq(), 0);
  const opposite = jumper.resolveMovementDirection(new THREE.Vector3(-1, 0, 0));
  assert.ok(Math.abs(opposite.x - 1) < 1e-10);
  jumper.velocityY = 0;
  assert.equal(jumper.resolveMovementDirection(new THREE.Vector3(1, 0, 0)).lengthSq(), 0);
});

test('height y distance definen el salto completo con gravedades diferentes', function(){
  const jumper = player(0, {
    gravity: { accelerationUp: 8, accelerationDown: 18 },
    jump: { height: 2, distance: 5 }
  });
  const direction = new THREE.Vector3(1, 0, 0);
  jumper.perform('jump', direction);
  const jump = jumper.getCharacteristic('jump');
  const gravity = jumper.getCharacteristic('gravity');
  const flightTime = Math.sqrt(4 / 8) + Math.sqrt(4 / 18);
  assert.ok(Math.abs(jump.horizontalSpeed - 5 / flightTime) < 1e-10);
  let maxHeight = 0;
  let fallingDistance = 0;
  while(!jumper.isGrounded){
    const before = jumper.getPosition().x;
    jumper.update(jumper.resolveMovementDirection(new THREE.Vector3()), 0.016, null);
    if(jump.getPhase(jumper) === 'falling') fallingDistance += jumper.getPosition().x - before;
    gravity.update(jumper, 0.016, 0);
    maxHeight = Math.max(maxHeight, jumper.getPosition().y);
  }
  assert.ok(Math.abs(maxHeight - 2) < 0.08);
  assert.ok(jumper.getPosition().x <= 5 + 1e-10);
  assert.ok(jumper.getPosition().x > 4.85);
  assert.ok(fallingDistance > 1);
});

test('planning mantiene la inercia al caer por debajo de la altura de despegue', function(){
  const sameHeight = player(0, {
    gravity: { accelerationUp: 8, accelerationDown: 18 },
    jump: { height: 2, distance: 3 },
    planning: true
  });
  sameHeight.perform('jump', new THREE.Vector3(1, 0, 0));
  while(!sameHeight.isGrounded){
    sameHeight.update(sameHeight.resolveMovementDirection(new THREE.Vector3()), 0.001, null);
    sameHeight.getCharacteristic('gravity').update(sameHeight, 0.001, 0);
  }
  assert.ok(Math.abs(sameHeight.getPosition().x - 3) < 0.01);

  const jumper = player(0, {
    gravity: { acceleration: 18 },
    jump: { height: 2, distance: 3 }
  });
  jumper.addPowerUp(powerUp([{ characteristic: 'planning', fixed: true, jumpAngle: 30 }]));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  const jump = jumper.getCharacteristic('jump');
  const gravity = jumper.getCharacteristic('gravity');
  const dt = 0.001;
  while(jumper.getPosition().y >= 0 || jumper.velocityY > 0){
    jumper.update(jumper.resolveMovementDirection(new THREE.Vector3()), dt, null);
    gravity.update(jumper, dt, null);
  }
  assert.ok(Math.abs(jumper.getPosition().x - 3) < 0.01);
  const previous = jumper.getPosition().x;
  jumper.update(jumper.resolveMovementDirection(new THREE.Vector3()), 0.25, null);
  assert.ok(Math.abs(jumper.getPosition().x - previous - jump.horizontalSpeed * 0.25) < 1e-10);
  const beforeTurn = jumper.getPosition().x;
  jumper.update(jumper.resolveMovementDirection(new THREE.Vector3(0, 0, 1)), 0.5, null);
  assert.equal(jumper.getPosition().x, beforeTurn);
  assert.ok(Math.abs(jumper.getPosition().z - jump.horizontalSpeed * 0.5) < 1e-10);
  assert.ok(jump.distanceTravelled > 3);

  const locked = player(0, { jump: { height: 2, distance: 3 } });
  locked.perform('jump', new THREE.Vector3(1, 0, 0));
  locked.update(locked.resolveMovementDirection(new THREE.Vector3()), 10, null);
  assert.ok(Math.abs(locked.getPosition().x - 3) < 1e-10);
});

test('distance permite un salto vertical', function(){
  const vertical = player(0, { jump: { height: 2, distance: 0 } });
  vertical.addPowerUp(powerUp([{ characteristic: 'planning', fixed: true }]));
  vertical.perform('jump', new THREE.Vector3(1, 0, 0));
  vertical.update(vertical.resolveMovementDirection(new THREE.Vector3()), 1, null);
  assert.equal(vertical.getPosition().x, 0);
  assert.throws(function(){ new context.JumpCharacteristic({ height: 2, distance: -1 }); }, /Distancia invalida/);
  assert.throws(function(){ new context.JumpCharacteristic({ height: 2, distance: Infinity }); }, /Distancia invalida/);
});

test('un PowerUp de jump calcula distance con la gravedad activa en cada salto', function(){
  const jumper = player(0, { gravity: { accelerationUp: 8, accelerationDown: 18 } });
  jumper.addPowerUp(powerUp([{ characteristic: 'jump', fixed: true, height: 2, distance: 4 }]));
  jumper.addPowerUp(powerUp([{ characteristic: 'gravity', fixed: false, steps: 1, accelerationDown: 2 }]));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  const jump = jumper.getCharacteristic('jump');
  assert.ok(Math.abs(jump.horizontalSpeed - 4 / (Math.sqrt(4 / 8) + Math.sqrt(4 / 2))) < 1e-10);
  jumper.isGrounded = true;
  jumper.getCharacteristic('jump').updateState(jumper);
  jumper.advancePowerUps(1, gameFor([jumper]));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  assert.ok(Math.abs(jump.horizontalSpeed - 4 / (Math.sqrt(4 / 8) + Math.sqrt(4 / 18))) < 1e-10);
});

test('planning con jumpAngle configura el angulo del salto mientras esta activo', function(){
  const carrier = player(0, { gravity: { acceleration: 18 }, jump: { height: 2 } });
  carrier.addPowerUp(powerUp([{ characteristic: 'planning', fixed: true, jumpAngle: 30 }]));
  assert.equal(carrier.getCharacteristic('planning').jumpAngle, 30);
  carrier.perform('jump');
  const jump = carrier.getCharacteristic('jump');
  assert.ok(Math.abs(jump.horizontalSpeed - carrier.velocityY / Math.tan(Math.PI / 6)) < 1e-9);

  carrier.addPowerUp(powerUp([{ characteristic: 'planning', active: false, fixed: true }]));
  carrier.isGrounded = true;
  carrier.perform('jump');
  assert.equal(jump.horizontalSpeed, null);

  assert.throws(function(){ new context.PlanningCharacteristic({ jumpAngle: 0 }); }, /Angulo invalido/);
  assert.throws(function(){
    const invalid = player(0, { jump: { height: 2 } });
    invalid.addPowerUp(powerUp([{ characteristic: 'jump', fixed: true, jumpAngle: 30 }]));
  }, /Propiedad no valida/);
});

test('jump conserva el movimiento anterior si no se configura distance', function(){
  assert.equal(new context.JumpCharacteristic({ force: 6, angle: 45 }).angle, undefined);
  const jumper = player(0, { movement: { speed: 2 }, jump: { height: 2 } });
  jumper.perform('jump');
  assert.equal(jumper.getCharacteristic('movement').getSpeed(jumper), 2);
});

test('el salto usa la direccion actual de navegacion aunque no haya transcurrido un fotograma', function(){
  const jumper = player(0, { jump: { force: 6 }, planning: false });
  const navigation = jumper.getCharacteristic('navigation');
  let input = new THREE.Vector3(-1, 0, 0);
  navigation.getDirection = function(){ return input.clone(); };
  const game = gameFor([jumper]);
  game.cameraManager = { camera: { getWorldDirection: function(target){ return target.set(0, 0, -1); } } };
  jumper.getCharacteristic('movement').getAirDirection().set(1, 0, 0);
  game._jumpControlledEntity();
  assert.equal(jumper.resolveMovementDirection(input).x, -1);
  input = new THREE.Vector3();
  assert.equal(jumper.resolveMovementDirection(input).lengthSq(), 0);
});

test('una habilidad original no se modifica ni se elimina al caducar', function(){
  const carrier = player(0, { jump: { force: 6.5 } });
  const original = carrier.getCharacteristic('jump');
  const item = pickup('jump', 1, { force: 12 });
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  carrier.advancePowerUps(5, game);
  assert.equal(carrier.getCharacteristic('jump'), original);
  assert.equal(original.force, 6.5);
  assert.equal(item.stored, true);
});

test('un PowerUp de jump que caduca en el aire conserva el control del salto hasta aterrizar', function(){
  const carrier = player(0);
  carrier.addPowerUp(powerUp([{ characteristic: 'jump', fixed: false, steps: 1 }]));
  carrier.perform('jump');
  const game = gameFor([carrier]);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.has('jump'), true);

  carrier.isGrounded = true;
  carrier.advancePowerUps(0, game);
  assert.equal(carrier.has('jump'), false);
});

test('la BatBag de P01R004 concede carry indefinido a Batman', function(t){
  load('Levels/P01R004.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  definitions.Batman.characteristics.carry.active = false;
  const factory = new context.EntityFactory(definitions);
  const instances = context.window.P01R004.entities;
  const carrier = factory.create(instances.find(function(instance){ return instance.type === 'Batman'; }));
  const item = factory.create(instances.find(function(instance){ return instance.type === 'BatBag'; }));
  assert.equal(carrier.has('carry'), false);
  carrier.setPosition(item.getPosition().x, item.getPosition().z, item.getPosition().y);
  const game = gameFor([carrier, item], 'P01R004');
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  context.window.MenuManager = { get: function(){ return {}; } };
  game.pauseGame = function(){ this.paused = true; };
  collectPowerUps(game);
  assert.equal(item.getCharacteristic('powerUp').entries[0].characteristic, 'carry');
  assert.equal(item.getCharacteristic('powerUp').entries[0].fixed, true);
  assert.equal(carrier.has('carry'), true);
  assert.equal(carrier.powerUpEffects.get('fixed:carry').remaining, null);
  assert.equal(item.stored, true);
});

test('BatBelt changes only falling gravity and preserves jump', function(){
  const carrier = player(0, { gravity: { accelerationUp: 20, accelerationDown: 12 } });
  const item = equipmentPickup('gravity', null, { accelerationDown: 3 });
  const originalGravity = carrier.getCharacteristic('gravity');
  const game = gameFor([carrier, item]);
  carrier.perform('jump');
  const jumpVelocity = carrier.velocityY;
  carrier.isGrounded = true;
  collectPowerUps(game);
  assert.equal(item.getCharacteristic('powerUp').entries[0].characteristic, 'gravity');
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, 20);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, 3);
  assert.equal(carrier.getCharacteristic('gravity'), originalGravity);
  carrier.perform('jump');
  assert.equal(carrier.velocityY, jumpVelocity);

  const snapshot = carrier.getPowerUpSnapshot();
  const restored = player(0, { gravity: { accelerationUp: 20, accelerationDown: 12 } });
  restored.restorePowerUps(snapshot);
  assert.equal(restored.getCharacteristic('gravity').accelerationUp, 20);
  assert.equal(restored.getCharacteristic('gravity').accelerationDown, 3);
  restored.restorePowerUps([]);
  assert.equal(restored.getCharacteristic('gravity').accelerationDown, 12);

  const next = player(0, { gravity: { accelerationUp: 23, accelerationDown: 11 } });
  carrier.transferPowerUpsTo(next);
  assert.equal(carrier.getCharacteristic('gravity'), originalGravity);
  assert.equal(next.getCharacteristic('gravity').accelerationUp, 23);
  assert.equal(next.getCharacteristic('gravity').accelerationDown, 3);
  next.addPowerUp(powerUp([{ characteristic: 'gravity', active: false, fixed: true }]));
  assert.equal(next.getCharacteristic('gravity').accelerationUp, 23);
  assert.equal(next.getCharacteristic('gravity').accelerationDown, 11);
});

test('al perder la BatBelt provisional o caducar el efecto se restaura la gravedad de caída', function(){
  const carrier = player(0, { gravity: { accelerationUp: 12, accelerationDown: 18 } });
  const item = equipmentPickup('gravity', null, { accelerationDown: 4 });
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  game._rollbackPendingEquipment();
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, 12);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, 18);
  assert.equal(item.stored, false);

  carrier.addPowerUp(powerUp([{ characteristic: 'gravity', fixed: false, steps: 1, accelerationDown: 3 }]));
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, 12);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, 18);
});

test('jump uses upward acceleration while falling gravity differs', function(){
  const carrier = player(0, {
    gravity: { accelerationUp: 8, accelerationDown: 30 },
    jump: { height: 2 }
  });
  carrier.perform('jump');
  assert.equal(carrier.velocityY, Math.sqrt(32));
  carrier.isGrounded = true;
  carrier.addPowerUp(powerUp([{ characteristic: 'gravity', fixed: true, accelerationDown: 3 }]));
  carrier.perform('jump');
  assert.equal(carrier.velocityY, Math.sqrt(32));
  carrier.getCharacteristic('gravity').update(carrier, 0.1, null);
  assert.ok(Math.abs(carrier.velocityY - (Math.sqrt(32) - 0.8)) < 1e-9);
  carrier.velocityY = -1;
  carrier.getCharacteristic('gravity').update(carrier, 0.1, null);
  assert.equal(carrier.velocityY, -1.3);
});

test('duración temporal cuenta distancia real y expira exactamente al alcanzar el límite', function(){
  const carrier = player(0);
  const item = pickup('jump', 2, { force: 8 });
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  carrier.advancePowerUps(0, game);
  carrier.advancePowerUps(0.75, game);
  assert.equal(carrier.has('jump'), true);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 1.25);
  carrier.advancePowerUps(1.249, game);
  assert.equal(carrier.has('jump'), true);
  carrier.advancePowerUps(0.001, game);
  assert.equal(carrier.has('jump'), false);
  assert.equal(carrier.powerUpEffects.size, 0);
});

test('el ciclo de juego cuenta desplazamiento, no frames parados ni movimiento bloqueado', function(){
  const carrier = player(0);
  const item = pickup('jump', 1);
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  const wall = entity({ collision: box }, { x: 1 });
  game.entities.push(wall);
  const navigation = carrier.getCharacteristic('navigation');
  let direction = new THREE.Vector3();
  navigation.getDirection = function(){ return direction.clone(); };
  Object.assign(game, {
    started: true, gameOver: false, dying: false, levelLoading: false, levelTransitioned: false,
    _last: 0,
    debugger: { update: function(){} },
    _updateHud: function(){},
    _updateAnimations: function(){},
    _updateSmoke: function(){},
    _getCameraRelativeDirection: function(move){ return move; },
    _respondToDoorEntry: function(){ return null; },
    _updateEntities: function(){},
    _hasNavigationEntityFallen: function(){ return false; },
    _scheduleTick: function(){},
    cameraManager: { controls: null, camera: {} },
    renderer: { render: function(){} }
  });
  game._tick(50);
  direction = new THREE.Vector3(1, 0, 0);
  game._tick(100);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 1);
  game.entities.pop();
  for(let i = 1; i <= 19; i += 1) game._tick(100 + i * 50);
  assert.equal(carrier.has('jump'), true);
  game._tick(1100);
  assert.equal(carrier.has('jump'), false);
  assert.ok(Math.abs(carrier.getPosition().x - 1) < 1e-9);
});

test('el efecto indefinido no caduca y el de carry restaura los objetos al caducar', function(){
  const carrier = player(0);
  const game = gameFor([carrier]);
  carrier.addPowerUp(powerUp([{ characteristic: 'jump', fixed: true }]));
  carrier.advancePowerUps(1000, game);
  assert.equal(carrier.has('jump'), true);
  carrier.addPowerUp(powerUp([{ characteristic: 'carry', fixed: false, steps: 1 }]));
  const item = entity({ storable: true }, { x: 4, y: 1, z: 2 });
  game.entities.push(item);
  game.scene.add(item.group);
  item.setPosition(7, 8, 3);
  carrier.getCharacteristic('carry').store(game, item);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.has('carry'), false);
  assert.equal(item.stored, false);
  assert.equal(item.group.parent, game.scene);
  assert.deepEqual(item.getPosition().toArray(), [4, 1, 2]);
});

test('un PowerUp de jump con jumps cuenta saltos y restaura la habilidad al aterrizar', function(){
  const carrier = player(0, { jump: { force: 6.5 } });
  const original = carrier.getCharacteristic('jump');
  carrier.addPowerUp(powerUp([{ characteristic: 'jump', fixed: false, jumps: 2, force: 12 }]));
  assert.equal(carrier.getCharacteristic('jump').force, 12);

  carrier.perform('jump');
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 1);
  carrier.isGrounded = true;
  carrier.getCharacteristic('jump').updateState(carrier);
  carrier.perform('jump');
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 0);
  assert.equal(carrier.has('jump'), true);

  carrier.isGrounded = true;
  carrier.getCharacteristic('jump').updateState(carrier);
  carrier.advancePowerUps(0, gameFor([carrier]));
  assert.equal(carrier.getCharacteristic('jump'), original);
  assert.equal(original.force, 6.5);
});

test('un efecto temporal sobre un PowerUp fixed restaura los valores fixed al caducar', function(){
  const carrier = player(0, { movement: { speed: 1 } });
  carrier.addPowerUp(powerUp([{ characteristic: 'movement', fixed: true, speed: 1.5 }]));
  carrier.addPowerUp(powerUp([{ characteristic: 'movement', fixed: false, steps: 1, speed: 2.5 }]));
  assert.equal(carrier.getCharacteristic('movement').speed, 2.5);
  assert.equal(carrier.powerUpEffects.get('fixed:movement').remaining, null);
  assert.equal(carrier.powerUpEffects.get('movement').remaining, 1);

  carrier.advancePowerUps(1, gameFor([carrier]));
  assert.equal(carrier.getCharacteristic('movement').speed, 1.5);
  assert.equal(carrier.powerUpEffects.has('fixed:movement'), true);
  assert.equal(carrier.powerUpEffects.has('movement'), false);
});

test('un efecto shield de segs caduca a traves de game._updateShields(dt)', function(){
  const carrier = player(0);
  const item = timedPickup('shield', 2);
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  assert.equal(carrier.getCharacteristic('shield').remaining, 2);
  game._updateShields(1);
  assert.equal(carrier.getCharacteristic('shield').remaining, 1);
  game._updateShields(1);
  assert.equal(carrier.has('shield'), false);
  assert.equal(carrier.powerUpEffects.size, 0);
});

test('invalid PowerUp configuration fails explicitly', function(){
  assert.throws(function(){ pickup('collision', null); }, /PowerUp requiere una caracteristica valida/);
  assert.throws(function(){ pickup('jump', 0); }, /PowerUp requiere steps positivo/);
  assert.throws(function(){ entity({ collision: box, powerUp: true }, { powerUp: { characteristic: 'jump', fixed: true } }); }, /array de caracteristicas/);
  assert.throws(function(){ entity({ powerUp: true }, { powerUp: [{ characteristic: 'jump', fixed: false, steps: 1 }] }); }, /colision/);
  assert.throws(function(){ powerUp([{ characteristic: 'jump', fixed: false }]); }, /exactamente una/);
  assert.throws(function(){ powerUp([{ characteristic: 'jump', fixed: true, steps: 1 }]); }, /fixed no admite/);
  assert.throws(function(){ powerUp([{ characteristic: 'jump', fixed: false, steps: 1, jumps: 1 }]); }, /exactamente una/);
});

test('el formato de nivel comparte pasos y restaura varias caracteristicas tras cada medio metro', function(){
  const carrier = player(0, { jump: { force: 6 } });
  const item = entity({ collision: box, powerUp: true }, { powerUp: {
    hudId: 'custom-count', fixed: false, steps: 2,
    characteristics: [{ name: 'movement', speed: 3 }, { name: 'jump', force: 10 }]
  } });
  const game = gameFor([carrier, item]);
  collectPowerUps(game);
  carrier.advancePowerUps(0.499, game);
  assert.ok(carrier.powerUpEffects.get('movement').remaining > 1);
  carrier.advancePowerUps(0.001, game);
  assert.equal(carrier.powerUpEffects.get('movement').remaining, 1);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 1);
  carrier.advancePowerUps(0.25, game);
  const snapshot = JSON.parse(JSON.stringify(carrier.getPowerUpSnapshot()));
  const restored = player(0, { jump: { force: 6 } });
  restored.restorePowerUps(snapshot);
  assert.equal(restored.powerUpEffects.get('movement').entry.hudId, 'custom-count');
  restored.advancePowerUps(0.249, game);
  assert.equal(restored.getCharacteristic('movement').speed, 3);
  restored.advancePowerUps(0.001, game);
  assert.equal(restored.getCharacteristic('movement').speed, 1);
  assert.equal(restored.getCharacteristic('jump').force, 6);
});

test('el HUD usa los identificadores configurados y limpia el contador al caducar', function(){
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Hud', 'class Hud');
  const Hud = vm.runInNewContext(source + '\nHud');
  const hud = new Hud('');
  const text = { id: 'custom-count', textContent: '' };
  let active = false;
  const image = { id: 'custom-image', classList: { toggle: function(name, value){ active = value; } } };
  hud.elements = [{ element: text, template: '{custom}', last: null }, { element: image, frame: { style: {} }, template: null }];
  hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
  context.window.Hud = hud;
  const carrier = player(0);
  const game = gameFor([carrier]);
  game.started = true;
  try {
    carrier.addPowerUp(new context.PowerUpCharacteristic({ entries: {
      hudId: 'custom-image', fixed: true, steps: 0,
      characteristics: [{ name: 'carry', active: true }]
    } }));
    carrier.addPowerUp(new context.PowerUpCharacteristic({ entries: {
      hudId: 'custom-count', fixed: false, steps: 2,
      characteristics: [{ name: 'movement', speed: 2 }]
    } }));
    game._updateHud();
    assert.equal(active, true);
    assert.equal(text.textContent, '2');
    carrier.advancePowerUps(0.5, game);
    game._updateHud();
    assert.equal(text.textContent, '1');
    carrier.advancePowerUps(0.5, game);
    game._updateHud();
    assert.equal(text.textContent, '0');
    assert.equal(active, true);
  } finally {
    delete context.window.Hud;
  }
});

test('el equipo fijo del nuevo formato persiste al reiniciar y guardar un checkpoint', function(){
  const carrier = player(0);
  const item = new context.Entity({ type: 'equipment', characteristics: { collision: box, powerUp: true }, visual: {} },
    { powerUp: { hudId: 'custom-image', fixed: true, characteristics: [{ name: 'carry' }] } });
  const game = gameFor([carrier, item]);
  game.cameraManager = { reset: function(){} };
  game.levelManager = new context.LevelManager(game);
  collectPowerUps(game);
  assert.equal(game._getCheckpointPowerUpSnapshot(carrier).length, 1);
  game.resetLevel();
  assert.equal(carrier.has('carry'), true);
  assert.equal(item.stored, true);
  assert.equal(game._consumedPowerUps.size, 1);
});

test('el nuevo formato valida el HUD y una unica duracion temporal', function(){
  assert.throws(function(){ new context.PowerUpCharacteristic({ entries: { fixed: true, characteristics: [{ name: 'jump' }] } }); }, /hudId/);
  assert.throws(function(){ new context.PowerUpCharacteristic({ entries: { hudId: 'x', fixed: false, steps: 1, segs: 1, characteristics: [{ name: 'jump' }] } }); }, /exactamente una/);
  assert.throws(function(){ new context.PowerUpCharacteristic({ entries: { hudId: 'x', fixed: false, jumps: 0, characteristics: [{ name: 'jump' }] } }); }, /positivo/);
  const carrier = player(0);
  const unknown = new context.PowerUpCharacteristic({ entries: { hudId: 'x', fixed: true, characteristics: [{ name: 'unknown' }] } });
  assert.throws(function(){ carrier.addPowerUp(unknown); }, /Caracteristica no definida/);
});

test('el nuevo formato modifica caracteristicas registradas y sincroniza la colision', function(){
  const carrier = player(0, { life: { lives: 3 } });
  const game = gameFor([carrier]);
  carrier.addPowerUp(new context.PowerUpCharacteristic({ entries: {
    hudId: 'custom-count', fixed: false, segs: 1,
    characteristics: [{ name: 'life', maxLives: 5 }, { name: 'collision', active: false }]
  } }));
  assert.equal(carrier.getCharacteristic('life').maxLives, 5);
  assert.equal(carrier.collision, false);
  game._updateShields(1);
  assert.equal(carrier.getCharacteristic('life').maxLives, 3);
  assert.equal(carrier.collision, true);
});

test('el nuevo formato cuenta saltos y segundos y restaura cada caracteristica', function(){
  const carrier = player(0, { jump: { force: 6 } });
  const game = gameFor([carrier]);
  carrier.addPowerUp(new context.PowerUpCharacteristic({ entries: {
    hudId: 'jump-count', fixed: false, jumps: 2,
    characteristics: [{ name: 'jump', force: 10 }]
  } }));
  carrier.addPowerUp(new context.PowerUpCharacteristic({ entries: {
    hudId: 'seconds-count', fixed: false, segs: 2,
    characteristics: [{ name: 'movement', speed: 4 }]
  } }));
  carrier.perform('jump');
  game._updateShields(1);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 1);
  assert.equal(carrier.powerUpEffects.get('movement').remaining, 1);
  carrier.isGrounded = true;
  carrier.perform('jump');
  game._updateShields(1);
  assert.equal(carrier.getCharacteristic('movement').speed, 1);
  assert.equal(carrier.getCharacteristic('jump').force, 10);
  carrier.isGrounded = true;
  carrier.advancePowerUps(0, game);
  assert.equal(carrier.getCharacteristic('jump').force, 6);
});

test('las habilidades y PowerUp recogidos sobreviven muerte, cambio de nivel y descarte de precarga', async function(){
  const carrier = player(0);
  const item = pickup('jump', 3, { force: 9 });
  const nextCarrier = player(5);
  const game = gameFor([carrier, item], 'A');
  collectPowerUps(game);
  carrier.advancePowerUps(0.75, game);
  Object.assign(game, {
    debugger: { clearLevel: function(){}, initializeLevel: function(){} },
    cameraManager: { applyLevelDistances: function(){}, reset: function(){} },
    lightManager: { applyLevelConfig: function(){} },
    onResize: function(){},
    _setNavigationEnabled: function(){},
    entityFactory: { create: function(instance){ return instance.type === 'player' ? player(0) : pickup('jump', 3, { force: 9 }); } }
  });
  game.levelManager = new context.LevelManager(game);
  game.levelManager.preloadedLevels.set('B', [nextCarrier]);
  game.levelManager.preloadLinkedLevels = function(){};
  context.window.Levels = { A: { name: 'A', entities: [{ type: 'player' }, { type: 'item' }] }, B: { name: 'B', entities: [] } };
  game.resetLevel();
  assert.equal(carrier.getCharacteristic('jump').force, 9);
  assert.equal(item.group.parent, null);
  game.loadLevel('B', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(nextCarrier.getCharacteristic('jump').force, 9);
  assert.equal(nextCarrier.powerUpEffects.get('jump').remaining, 2.25);
  assert.equal(carrier.has('jump'), false);
  game.levelManager.preloadedLevels.delete('A');
  game.loadLevel('A', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(game.controlledEntity.getCharacteristic('jump').force, 9);
  assert.equal(game.controlledEntity.powerUpEffects.get('jump').remaining, 2.25);
  assert.equal(game.entities[1].stored, true);
  assert.equal(game.entities[1].group.parent, null);
});
