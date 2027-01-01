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
const spawnedSmokes = [];
const savedCookies = new Map();
let cookieConsent = 'accepted';
context.window.Helper = {
  saveCookie: function(name, value){ savedCookies.set(name, value); },
  getCookie: function(name){ return savedCookies.get(name) || null; },
  deleteCookie: function(name){ savedCookies.delete(name); },
  getCookieConsent: function(){ return cookieConsent; },
  setCookieConsent: function(allowed){ cookieConsent = allowed ? 'accepted' : 'rejected'; }
};
context.SmokeEffect = function(position){
  this.group = new THREE.Group();
  this.group.position.copy(position);
  this.update = function(){ return false; };
  this.dispose = function(){ if(this.group.parent) this.group.parent.remove(this.group); };
  spawnedSmokes.push(this);
};
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  Object.assign(context, context.window);
}
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'FXSound', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Shield', 'Carry', 'Storable', 'PowerUp', 'Checkpoint', 'ShowMenu']){
  load('src/entities/characteristics/' + name + '.js');
}
context.View3dCharacteristic = function(){};
context.View3dCharacteristic.prototype.load = function(){ return Promise.resolve(); };
load('src/entities/Entity.js');
load('src/entities/EntityFactory.js');
load('src/Game.js');
load('src/RunStats.js');
for(const name of ['GameLifecycle', 'GameInput', 'GameEffects', 'GamePowerUps', 'GamePhysics', 'GameLoop']){
  load('src/' + name + '.js');
}

const box = [{ boundingBox: { width: 1, height: 1, depth: 1 } }];
function collectPowerUps(game){
  game._collectPowerUps(0);
  game._collectPowerUps(0.5);
}
function player(){
  return new context.Entity({
    characteristics: {
      navigation: true,
      movement: { speed: 1 },
      life: { lives: 3 },
      collision: box
    },
    visual: {}
  }, {});
}
function checkpoint(){
  return new context.Entity({ characteristics: { checkpoint: true, collision: box }, visual: {} }, {});
}

test('checkpoint requiere colision y no bloquea la navegacion', function(){
  assert.throws(function(){
    return new context.Entity({ characteristics: { checkpoint: true }, visual: {} }, {});
  }, /Checkpoint requiere una colision configurada/);

  const carrier = player();
  const savePoint = checkpoint();
  const game = { entities: [carrier, savePoint] };
  assert.equal(carrier.getCharacteristic('collision').collidesAt(game, carrier, 0, 0), false);
});

test('la BatSignal guarda el checkpoint y muestra su tutorial al tocarla', function(t){
  const smokeCount = spawnedSmokes.length;
  const levelContext = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R010.js'), 'utf8'), levelContext);
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const instance = levelContext.window.P01R010.entities.find(function(e){ return e.type === 'BatSignal'; });
  const savePoint = new context.EntityFactory(definitions).create(instance);
  const carrier = player();
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = Object.assign(Object.create(context.Game.prototype), {
    entities: [carrier, savePoint],
    currentLevelName: 'P01R010',
    controlledEntity: carrier,
    scene: new THREE.Scene(),
    paused: true
  });
  game.scene.add(carrier.group, savePoint.group);
  const texts = {};
  const menu = { setEntityText: function(id, text){ texts[id] = text; } };
  const oldManager = context.window.MenuManager;
  t.after(function(){
    context.window.MenuManager = oldManager;
    game._updatePickupSmokes(0.65);
    spawnedSmokes.splice(smokeCount);
    savedCookies.delete('batman-checkpoint');
  });
  context.window.MenuManager = { get: function(id){ assert.equal(id, 'TutorialInGame'); return menu; } };
  game.pauseGame = function(selected){ assert.equal(selected, menu); this.paused = true; };

  context.CheckpointCharacteristic.collect(game);
  assert.equal(savePoint.stored, false);
  assert.equal(game.checkpoint, undefined);
  game.paused = false;
  context.CheckpointCharacteristic.collect(game);
  assert.equal(game.checkpoint.level, 'P01R010');
  assert.equal(savePoint.stored, true);
  assert.equal(savePoint.group.parent, null);
  assert.equal(game.paused, true);
  assert.equal(texts.dynamicTitle, instance.showMenu.dynamicTitle);
  assert.equal(texts.dynamicText, instance.showMenu.dynamicText);
  assert.equal(game._consumedShowMenus.has(game._powerUpKey('P01R010', 1)), true);
});

test('un checkpoint guarda la partida aunque su tipo de menu ya se haya mostrado', function(t){
  const carrier = player();
  const savePoint = new context.Entity(
    { characteristics: { checkpoint: true, collision: box }, visual: {} },
    { showMenu: { menu: 'TutorialInGame', messageType: 'help' } }
  );
  const game = Object.assign(Object.create(context.Game.prototype), {
    entities: [carrier, savePoint],
    currentLevelName: 'A',
    controlledEntity: carrier,
    scene: new THREE.Scene(),
    _shownMessageTypes: new Set(['help'])
  });
  game.scene.add(carrier.group, savePoint.group);
  const smokeCount = spawnedSmokes.length;
  t.after(function(){
    game._updatePickupSmokes(0.65);
    spawnedSmokes.splice(smokeCount);
    savedCookies.delete('batman-checkpoint');
  });
  game.pauseGame = function(){ assert.fail('El menu no debe mostrarse'); };

  context.CheckpointCharacteristic.collect(game);

  assert.equal(savePoint.stored, true);
  assert.equal(game.checkpoint.level, 'A');
  assert.equal(game.paused, undefined);
});

test('al tocar el checkpoint se oculta y guarda posicion, vidas y PowerUps', function(){
  const carrier = player();
  carrier.setPosition(2, 4, 3);
  carrier.group.rotation.set(0.1, 0.2, 0.3);
  carrier.getCharacteristic('life').currentLives = 2;
  carrier.addPowerUp(new context.PowerUpCharacteristic({
    entries: [{ characteristic: 'jump', fixed: false, force: 10, steps: 6 }]
  }));
  const runStats = new context.RunStats({ rooms: 4, powerUps: 2 });
  runStats.visitRoom('P01R010');
  runStats.addTime(12.5);
  runStats.collectPowerUp('BatBelt', 'batbelt-1');
  const savePoint = checkpoint();
  savePoint.setPosition(2, 4, 3);
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities: [carrier, savePoint],
    currentLevelName: 'P01R010',
    controlledEntity: carrier,
    levelManager: {
      entryPoint: {
        position: { x: -1, y: 0.5, z: 2 },
        direction: { x: 0, z: -1 }
      }
    },
    scene: new THREE.Scene(),
    _consumedCheckpoints: new Set(),
    runStats: runStats
  });
  game.scene.add(carrier.group, savePoint.group);

  context.CheckpointCharacteristic.collect(game);
  carrier.advancePowerUps(3, game);
  assert.equal(spawnedSmokes.length, 1);
  assert.deepEqual(Array.from(spawnedSmokes[0].group.position.toArray()), [2, 3, 4]);
  assert.equal(game.pickupSmokes.length, 1);
  game._updatePickupSmokes(0.65);
  assert.equal(game.pickupSmokes.length, 0);
  assert.equal(spawnedSmokes[0].group.parent, null);
  assert.deepEqual(JSON.parse(JSON.stringify(game.checkpoint)), {
    level: 'P01R010',
    position: { x: -1, y: 0.5, z: 2 },
    entryPoint: { direction: { x: 0, z: -1 } },
    rotation: { x: 0.1, y: 0.2, z: 0.3 },
    lives: 2,
    powerUps: [{ characteristic: 'jump', active: true, fixed: false, unit: 'steps', options: { force: 10 }, remaining: 6 }],
    consumedPowerUps: [],
    runStats: {
      visitedRooms: ['P01R010'],
      collectedPowerUpKeys: ['batbelt-1'],
      collectedPowerUps: ['BatBelt'],
      collectedEasterEggKeys: [],
      collectedEasterEggs: [],
      elapsedSeconds: 12.5
    }
  });
  assert.equal(savePoint.stored, true);
  assert.equal(savePoint.group.parent, null);
  assert.equal(game._consumedCheckpoints.has(JSON.stringify(['P01R010', 1])), true);
  assert.equal(savedCookies.get('batman-checkpoint').level, 'P01R010');
  const savedCheckpoint = context.CheckpointCharacteristic.readSaved();
  assert.equal(savedCheckpoint.level, 'P01R010');
});

test('checkpoint no guarda equipo provisional recogido en el nivel actual', function(){
  const smokeCount = spawnedSmokes.length;
  const carrier = player();
  const item = new context.Entity({
    type: 'equipment',
    characteristics: { powerUp: true, collision: box },
    visual: {}
  }, { powerUp: [{ characteristic: 'jump', fixed: true }] });
  const savePoint = checkpoint();
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities: [carrier, item, savePoint],
    currentLevelName: 'A',
    controlledEntity: carrier,
    levelManager: { entryPoint: null },
    scene: new THREE.Scene(),
    _consumedPowerUps: new Set()
  });
  game.entities.forEach(function(entity){ game.scene.add(entity.group); });

  collectPowerUps(game);
  context.CheckpointCharacteristic.collect(game);

  assert.deepEqual(JSON.parse(JSON.stringify(game.checkpoint.powerUps)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(game.checkpoint.consumedPowerUps)), []);
  assert.equal(game._consumedPowerUps.size, 0);
  game._updatePickupSmokes(0.65);
  spawnedSmokes.splice(smokeCount);
  savedCookies.delete('batman-checkpoint');
});

test('al recoger un PowerUp aparece humo en su ubicacion', function(){
  const carrier = player();
  const powerUp = new context.Entity({
    characteristics: { powerUp: true, collision: box },
    visual: {}
  }, {
    powerUp: [{ characteristic: 'jump', fixed: true, force: 8 }]
  });
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities: [carrier, powerUp],
    currentLevelName: 'A',
    scene: new THREE.Scene(),
    _consumedPowerUps: new Set()
  });
  game.scene.add(carrier.group, powerUp.group);

  collectPowerUps(game);
  assert.equal(spawnedSmokes.length, 2);
  assert.deepEqual(Array.from(spawnedSmokes[1].group.position.toArray()), [0, 0, 0]);
  assert.equal(game.pickupSmokes.length, 1);
  assert.equal(powerUp.stored, true);
});

test('el easter egg real solo lo recoge el jugador, sin efectos y con humo', function(t){
  const levelContext = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R008.js'), 'utf8'), levelContext);
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const instance = levelContext.window.P01R008.entities.find(function(e){ return e.type === 'JokerHead'; });
  const item = new context.EntityFactory(definitions).create(instance);
  const carrier = player();
  const other = player();
  other.setPosition(instance.x, instance.z, instance.y);
  const stats = new context.RunStats({ rooms: 1, powerUps: 0, easterEggs: 1 });
  stats.visitRoom('P01R008');
  const game = Object.assign(Object.create(context.Game.prototype), {
    entities: [other, carrier, item], controlledEntity: carrier,
    currentLevelName: 'P01R008', scene: new THREE.Scene(), runStats: stats
  });
  game.entities.forEach(function(entity){ game.scene.add(entity.group); });
  const smokeCount = spawnedSmokes.length;
  const oldManager = context.window.MenuManager;
  t.after(function(){ context.window.MenuManager = oldManager; });
  context.window.MenuManager = { get: function(){ return {}; } };
  game.pauseGame = function(){ this.paused = true; };

  collectPowerUps(game);
  assert.equal(item.stored, false);
  assert.equal(stats.getSummary().completionPercent, 50);
  other.setPosition(10, 10, 0);
  assert.equal(new context.GravityCharacteristic().getLandingHeight(game, carrier, instance.x, instance.z, instance.y + 3, instance.y), null);
  carrier.setPosition(instance.x, instance.z, instance.y);
  assert.equal(carrier.getCharacteristic('collision').collidesAt(game, carrier, instance.x, instance.z, other), false);
  collectPowerUps(game);
  collectPowerUps(game);

  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  assert.equal(carrier.powerUpEffects.size, 0);
  assert.deepEqual(Array.from(spawnedSmokes[smokeCount].group.position.toArray()), [instance.x, instance.y, instance.z]);
  assert.equal(spawnedSmokes.length, smokeCount + 1);
  assert.equal(stats.getSummary().powerUpCount, 0);
  assert.equal(stats.getSummary().easterEggCount, 1);
  assert.equal(stats.getSummary().completionPercent, 100);
  game.paused = false;
  const savePoint = checkpoint();
  savePoint.setPosition(instance.x, instance.z, instance.y);
  game.entities.push(savePoint);
  game.scene.add(savePoint.group);
  context.CheckpointCharacteristic.collect(game);
  assert.equal(context.CheckpointCharacteristic.isValid(game.checkpoint), true);
  const restoredStats = new context.RunStats({ rooms: 1, powerUps: 0, easterEggs: 1 });
  restoredStats.restore(game.checkpoint.runStats);
  assert.equal(restoredStats.getSummary().easterEggCount, 1);
  game._consumedPowerUps = new Set(game.checkpoint.consumedPowerUps);
  item.stored = false;
  game._applyConsumedPowerUps('P01R008');
  assert.equal(item.stored, true);
  game._updatePickupSmokes(0.65);
  spawnedSmokes.splice(smokeCount);
  savedCookies.delete('batman-checkpoint');
});

test('las estadisticas cuentan easter eggs por separado y sobreviven al checkpoint', function(){
  const definitions = {
    egg: { type: 'easterEgg', characteristics: { powerUp: true } },
    power: { type: 'powerUp', characteristics: { powerUp: true } }
  };
  const totals = context.RunStats.countContent({ A: { entities: [{ type: 'egg' }, { type: 'power' }] } }, definitions);
  assert.deepEqual(JSON.parse(JSON.stringify(totals)), { rooms: 1, powerUps: 1, easterEggs: 1 });
  const stats = new context.RunStats(totals);
  stats.visitRoom('A');
  stats.collectEasterEgg('egg', 'egg-key');
  stats.collectEasterEgg('egg', 'egg-key');
  assert.equal(stats.getCompletionPercent(), 67);
  const saved = stats.getSnapshot();
  stats.reset();
  stats.restore(saved);
  stats.collectEasterEgg('egg', 'egg-key');
  stats.collectPowerUp('power', 'power-key');
  assert.equal(stats.getSummary().easterEggCount, 1);
  assert.equal(stats.getSummary().totalRooms, 1);
  assert.equal(stats.getSummary().totalPowerUps, 1);
  assert.equal(stats.getSummary().totalEasterEggs, 1);
  assert.equal(stats.getCompletionPercent(), 100);
  const checkpointData = {
    level: 'A', position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 },
    lives: 1, powerUps: [], consumedPowerUps: ['egg-key'], runStats: saved
  };
  assert.equal(context.CheckpointCharacteristic.isValid(checkpointData), true);
  checkpointData.runStats.collectedEasterEggs = [42];
  assert.equal(context.CheckpointCharacteristic.isValid(checkpointData), false);
  const menuStats = new context.RunStats({ rooms: 5, powerUps: 3, easterEggs: 4 });
  menuStats.visitRoom('A');
  menuStats.collectEasterEgg('egg', 'egg-key');
  const menu = { setStats: function(values){ this.values = values; } };
  context.Game.prototype._showRunStats.call({ runStats: menuStats }, menu);
  assert.equal(menu.values.rooms, '1/5');
  assert.equal(menu.values.roomCount, 1);
  assert.equal(menu.values.totalRooms, 5);
  assert.equal(menu.values.elapsedSeconds, 0);
  assert.equal(menu.values.elapsedTime, '00:00');
  assert.equal(menu.values.powerUpCount, 0);
  assert.equal(menu.values.totalPowerUps, 3);
  assert.equal(menu.values.powerUpsProgress, '0/3');
  assert.equal(menu.values.easterEggCount, 1);
  assert.equal(menu.values.totalEasterEggs, 4);
  assert.equal(menu.values.easterEggsProgress, '1/4');
  assert.equal(menu.values.completionPercent, 17);
  assert.deepEqual(Array.from(menu.values.visitedRooms), ['A']);
  assert.deepEqual(Array.from(menu.values.powerUps), []);
  assert.deepEqual(Array.from(menu.values.easterEggs), ['egg']);
  assert.equal(menu.values.easterEggList, 'egg');
  assert.match(menu.values.summary, /Easter eggs: 1\/4/);
});

test('checkpoint guarda y restaura el tiempo restante del shield adquirido', function(){
  const carrier = player();
  carrier.addPowerUp(new context.PowerUpCharacteristic({
    entries: [{ characteristic: 'shield', fixed: false, segs: 99 }]
  }));
  carrier.getCharacteristic('shield').update(25);
  carrier.expireTimedPowerUps(null, 25);
  const savePoint = checkpoint();
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities: [carrier, savePoint],
    currentLevelName: 'A',
    controlledEntity: carrier,
    scene: new THREE.Scene(),
    _consumedPowerUps: new Set()
  });
  game.scene.add(carrier.group, savePoint.group);
  context.CheckpointCharacteristic.collect(game);
  assert.equal(game.checkpoint.powerUps[0].remaining, 74);
  const restored = player();
  restored.restorePowerUps(game.checkpoint.powerUps);
  assert.equal(restored.getCharacteristic('shield').remaining, 74);
});

test('Game Over restaura el checkpoint y sus PowerUps capturados', function(){
  const savePoint = {
    level: 'P01R010',
    position: { x: -1, y: 0.5, z: 2 },
    entryPoint: { direction: { x: 0, z: -1 } },
    rotation: { x: 0.1, y: 0.2, z: 0.3 },
    lives: 2,
    powerUps: [{ characteristic: 'jump', active: true, fixed: false, unit: 'steps', options: { force: 10 }, remaining: 6 }],
    consumedPowerUps: [JSON.stringify(['P01R010', 1])],
    runStats: {
      visitedRooms: ['P01R010', 'P01R011'],
      collectedPowerUpKeys: ['batbelt-1'],
      collectedPowerUps: ['BatBelt'],
      elapsedSeconds: 125.75
    }
  };
  const resumedPlayer = player();
  const resumedPowerUp = new context.Entity({
    characteristics: { powerUp: true, collision: box },
    visual: {}
  }, {
    powerUp: [{ characteristic: 'jump', fixed: true, force: 8 }]
  });
  const game = Object.create(context.Game.prototype);
  const runStats = new context.RunStats({ rooms: 4, powerUps: 2 });
  runStats.visitRoom('stale-room');
  runStats.addTime(9);
  let loadedLevel;
  let tickScheduled = false;
  Object.assign(game, {
    checkpoint: savePoint,
    runStats: runStats,
    gameOver: true,
    started: false,
    gameOverMenu: { hide: function(){} },
    mainMenu: { hide: function(){} },
    cameraManager: { controls: { enabled: false }, reset: function(){} },
    _setNavigationEnabled: function(enabled){ this.navigationEnabled = enabled; },
    _scheduleTick: function(){ tickScheduled = true; },
    loadLevel: function(level, position, direction){
      loadedLevel = level;
      this.controlledEntity = resumedPlayer;
      this.entities = [resumedPlayer, resumedPowerUp];
      if(position) resumedPlayer.setPosition(position.x, position.z, position.y);
      if(direction) resumedPlayer.group.rotation.y = Math.atan2(direction.x, direction.z);
    }
  });

  let music;
  context.window.MusicManager = { play: function(name){ music = name; } };
  try {
    game.restartGame();
  } finally {
    delete context.window.MusicManager;
  }
  assert.equal(music, 'game');
  assert.equal(loadedLevel, 'P01R010');
  assert.deepEqual(Array.from(resumedPlayer.getPosition().toArray()), [-1, 0.5, 2]);
  assert.equal(resumedPlayer.group.rotation.y, Math.PI);
  assert.equal(resumedPlayer.getCharacteristic('life').currentLives, 2);
  assert.equal(resumedPlayer.getCharacteristic('jump').force, 10);
  assert.equal(resumedPlayer.powerUpEffects.get('jump').remaining, 6);
  assert.equal(game._consumedPowerUps.has(JSON.stringify(['P01R010', 1])), true);
  assert.deepEqual(JSON.parse(JSON.stringify(runStats.getSummary().visitedRooms)), ['P01R010', 'P01R011']);
  assert.deepEqual(JSON.parse(JSON.stringify(runStats.getSummary().powerUps)), ['BatBelt']);
  assert.equal(runStats.getSummary().elapsedSeconds, 125.75);
  game._applyConsumedPowerUps('P01R010');
  assert.equal(resumedPowerUp.stored, true);
  assert.equal(game.gameOver, false);
  assert.equal(game.started, true);
  assert.equal(game.navigationEnabled, true);
  assert.equal(tickScheduled, true);
});

test('el menu ofrece continuar solo si existe un checkpoint y ejecuta su restauracion', function(){
  const saved = {
    level: 'P01R010',
    position: { x: 1, y: 0.5, z: 2 },
    entryPoint: null,
    rotation: { x: 0, y: 0.4, z: 0 },
    lives: 2,
    powerUps: [{ characteristic: 'jump', active: true, fixed: true, unit: null, options: { force: 9 }, remaining: null }],
    consumedPowerUps: [JSON.stringify(['P01R010', 2])],
    runStats: {
      visitedRooms: ['P01R010', 'P01R011'],
      collectedPowerUpKeys: ['batbelt-1'],
      collectedPowerUps: ['BatBelt'],
      elapsedSeconds: 125.75
    }
  };
  savedCookies.set('batman-checkpoint', saved);
  const actions = {};
  const visibility = {};
  const resumedPlayer = player();
  const game = Object.create(context.Game.prototype);
  const runStats = new context.RunStats({ rooms: 4, powerUps: 2 });
  runStats.visitRoom('stale-room');
  runStats.addTime(9);
  Object.assign(game, {
    started: false,
    gameOver: false,
    runStats: runStats,
    mainMenu: {
      setAction: function(name, handler){ actions[name] = handler; },
      setEntityVisible: function(name, visible){ visibility[name] = visible; },
      hide: function(){}
    },
    gameOverMenu: { hide: function(){} },
    cameraManager: { controls: {}, reset: function(){} },
    _setNavigationEnabled: function(){},
    _scheduleTick: function(){},
    loadLevel: function(level){
      this.loadedLevel = level;
      this.controlledEntity = resumedPlayer;
    }
  });
  context.CheckpointCharacteristic.initialize(game);
  assert.equal(visibility['continue-checkpoint'], true);
  actions.continueCheckpoint();
  assert.equal(game.loadedLevel, 'P01R010');
  assert.equal(game.started, true);
  assert.equal(resumedPlayer.getCharacteristic('life').currentLives, 2);
  assert.equal(resumedPlayer.getCharacteristic('jump').force, 9);
  assert.equal(resumedPlayer.powerUpEffects.get('fixed:jump').remaining, null);
  assert.deepEqual(Array.from(resumedPlayer.getPosition().toArray()), [1, 0.5, 2]);
  assert.equal(resumedPlayer.group.rotation.y, 0.4);
  assert.equal(game._consumedPowerUps.has(JSON.stringify(['P01R010', 2])), true);
  assert.deepEqual(JSON.parse(JSON.stringify(runStats.getSummary().visitedRooms)), ['P01R010', 'P01R011']);
  assert.equal(runStats.getSummary().elapsedSeconds, 125.75);
  runStats.collectPowerUp('BatBelt', 'batbelt-1');
  assert.equal(runStats.getSummary().powerUpCount, 1);

  context.CheckpointCharacteristic.startNewGame(game);
  assert.equal(game.checkpoint, null);
  assert.equal(savedCookies.has('batman-checkpoint'), false);
  assert.equal(visibility['continue-checkpoint'], false);
  game.started = false;
  context.CheckpointCharacteristic.initialize(game);
  assert.equal(visibility['continue-checkpoint'], false);
});

test('los checkpoints recogidos permanecen ocultos al cargar de nuevo el nivel', function(){
  const savePoint = checkpoint();
  const game = Object.create(context.Game.prototype);
  game.entities = [player(), savePoint];
  game._consumedCheckpoints = new Set([JSON.stringify(['A', 1])]);
  game._applyConsumedPowerUps('A');
  assert.equal(savePoint.stored, true);
});

test('rechazar cookies elimina el checkpoint guardado y oculta continuar', function(){
  savedCookies.set('batman-checkpoint', { level: 'P01R010' });
  let continueVisible = true;
  const game = {
    mainMenu: { setEntityVisible: function(id, visible){
      assert.equal(id, 'continue-checkpoint');
      continueVisible = visible;
    } }
  };

  context.CheckpointCharacteristic.chooseCookieConsent(game, false);

  assert.equal(cookieConsent, 'rejected');
  assert.equal(savedCookies.has('batman-checkpoint'), false);
  assert.equal(game.checkpoint, null);
  assert.equal(continueVisible, false);
  assert.equal(context.CheckpointCharacteristic.readSaved(), null);
  cookieConsent = 'accepted';
});

test('sin consentimiento el checkpoint se conserva solo en memoria', function(){
  cookieConsent = 'rejected';
  savedCookies.delete('batman-checkpoint');
  const carrier = player();
  const savePoint = checkpoint();
  let continueVisible = true;
  const game = Object.create(context.Game.prototype);
  Object.assign(game, {
    entities: [carrier, savePoint],
    currentLevelName: 'P01R010',
    controlledEntity: carrier,
    levelManager: { entryPoint: null },
    scene: new THREE.Scene(),
    _consumedPowerUps: new Set(),
    mainMenu: { setEntityVisible: function(id, visible){
      assert.equal(id, 'continue-checkpoint');
      continueVisible = visible;
    } }
  });
  game.scene.add(carrier.group, savePoint.group);

  context.CheckpointCharacteristic.collect(game);

  assert.ok(game.checkpoint);
  assert.equal(savedCookies.has('batman-checkpoint'), false);
  assert.equal(continueVisible, false);
  cookieConsent = 'accepted';
  game._updatePickupSmokes(0.65);
});

test('las acciones de Cookies aplican el consentimiento y navegan al menu indicado', function(){
  const actions = {};
  const mainMenuActions = {};
  let destination;
  let consentMenuShown = false;
  const mainMenu = {
    setAction: function(name, handler){ mainMenuActions[name] = handler; },
    setEntityVisible: function(){},
    hide: function(){}
  };
  const gameOverMenu = { setAction: function(){} };
  const pauseMenu = { setAction: function(){} };
  const cookiesMenu = {
    setAction: function(name, handler){ actions[name] = handler; },
    show: function(){ consentMenuShown = true; }
  };
  const menus = {
    MainMenu: mainMenu,
    GameOverMenu: gameOverMenu,
    PauseMenu: pauseMenu,
    Cookies: cookiesMenu
  };
  context.window.MenuManager = {
    get: function(name){ return menus[name]; },
    setAction: function(name, handler){
      for(const menu of Object.values(menus)) menu.setAction(name, handler);
    },
    goToMenu: function(name){ destination = name; }
  };
  cookieConsent = null;
  const game = Object.assign(Object.create(context.Game.prototype), {
    entities: [],
    cameraManager: { controls: {} },
    _setNavigationEnabled: function(){},
    resetLevel: function(){}
  });

  game._initializeMenus();
  assert.equal(consentMenuShown, false);
  mainMenuActions.goToMenu({ menu: 'Cookies' });
  assert.equal(destination, 'Cookies');
  actions.acceptGameCookies({ menu: 'MainMenu' });
  assert.equal(cookieConsent, 'accepted');
  assert.equal(destination, 'MainMenu');

  savedCookies.set('batman-checkpoint', { level: 'P01R010' });
  actions.rejectGameCookies({ menu: 'MainMenu' });
  assert.equal(cookieConsent, 'rejected');
  assert.equal(savedCookies.has('batman-checkpoint'), false);
  assert.equal(destination, 'MainMenu');
  cookieConsent = 'accepted';
  context.window.MenuManager = undefined;
});
