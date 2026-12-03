const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const window = { Levels: {} };
const context = vm.createContext({ window, THREE, console });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'LevelManager.js'), 'utf8'), context);

function makeEntity(definition){
  const group = new THREE.Group();
  const life = { currentLives: definition.lives || 3 };
  return {
    group, life, instance: { rotation: { y: 90 } }, characteristics: {}, ready: Promise.resolve(), stored: false,
    has: function(name){ return !!this.characteristics[name] || name === 'navigation' || name === 'movement' || name === 'view3d' || (name === 'portal' && !!definition.destination); },
    getCharacteristic: function(name){
      if(name === 'portal' && definition.destination) return { getDestination: function(){ return { level: definition.destination }; } };
      if(name === 'life') return life;
      return null;
    },
    setPosition: function(x, z, y){ group.position.set(x, y, z); },
    reset: function(){ group.position.set(0, 0, 0); }
  };
}
function fixture(){
  const game = {
    level: { name: 'A', entities: [{ destination: 'B' }] },
    scene: new THREE.Scene(),
    entityFactory: { create: makeEntity },
    staticGeometryBatch: { clear: function(){}, build: function(){} },
    debugger: { clearLevel: function(){}, initializeLevel: function(){} },
    cameraManager: { applyLevelDistances: function(){}, reset: function(){} },
    lightManager: { applyLevelConfig: function(){} },
    loadingOverlay: { hidden: true },
    onResize: function(){},
    _applyConsumedPowerUps: function(){},
    _setNavigationEnabled: function(){},
    started: true, gameOver: false
  };
  window.Levels = { A: game.level, B: { name: 'B', entities: [{}] } };
  const manager = new window.LevelManager(game);
  manager.initialize();
  return { game, manager };
}

test('precarga niveles enlazados, coloca al jugador y reinicia en el punto de entrada', async function(){
  const { game, manager } = fixture();
  assert.equal(game.scene.children.length, 1);
  manager.preloadLinkedLevels();
  const preloaded = manager.preloadedLevels.get('B')[0];
  game.controlledEntity.life.currentLives = 2;
  manager.loadLevel('B', { x: 2, y: 3, z: 4 }, { x: 1, z: 0 }, { keepLives: true });
  assert.equal(game.controlledEntity, preloaded);
  assert.equal(preloaded.life.currentLives, 2);
  assert.equal(game.loadingOverlay.hidden, false);
  assert.deepEqual(preloaded.group.position.toArray(), [2, 3, 4]);
  assert.equal(preloaded.group.rotation.y, 0);
  await new Promise(setImmediate);
  assert.equal(game.levelLoading, false);
  assert.equal(game.loadingOverlay.hidden, true);
  assert.equal(manager.preloadedLevels.has('A'), true);
  preloaded.group.position.set(9, 9, 9);
  manager.resetLevel();
  assert.deepEqual(preloaded.group.position.toArray(), [2, 3, 4]);
  assert.throws(function(){ manager.loadLevel('missing'); }, /Nivel no encontrado: missing/);
});

test('la precarga refleja carga, éxito y fallo de entidades y limpia los estados obsoletos', async function(){
  const { game, manager } = fixture();
  let finish;
  game.entityFactory.create = function(definition){
    const entity = makeEntity(definition);
    entity.ready = new Promise(function(resolve){ finish = resolve; });
    return entity;
  };
  manager.preloadLinkedLevels();
  assert.equal(manager.preloadStatuses.get('B').status, 'loading...');
  finish();
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.get('B').status, 'OK');

  const failed = makeEntity({});
  failed.loadFailed = true;
  manager.trackPreloadedLevel('B', [failed]);
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.get('B').status, 'KO');

  game.entities = [];
  manager.preloadLinkedLevels();
  assert.equal(manager.preloadStatuses.size, 0);
  assert.equal(manager.preloadedLevels.size, 0);
});

test('el estado permanece cargando mientras se prepara la GPU y se cancela al entrar', async function(){
  const { game, manager } = fixture();
  let finish;
  const cancelled = [];
  game.levelPrewarmer = {
    cancel:function(name){ cancelled.push(name); },
    prepare:function(){ return new Promise(function(resolve){ finish = resolve; }); },
    whenSafeToDispose:function(){ return Promise.resolve(); },
    cancelAll:function(){}
  };
  manager.preloadLinkedLevels();
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.get('B').status, 'loading...');
  manager.loadLevel('B');
  assert.ok(cancelled.includes('B'));
  finish();
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.has('B'), false);
});

test('un fallo de preparación gráfica se registra y se refleja como KO', async function(){
  const { game, manager } = fixture();
  const errors = [];
  const originalError = console.error;
  console.error = function(){ errors.push(Array.from(arguments)); };
  game.levelPrewarmer = {
    cancel:function(){},
    prepare:function(){ return Promise.reject(new Error('fallo de GPU')); }
  };
  try {
    manager.preloadLinkedLevels();
    await new Promise(setImmediate);
    assert.equal(manager.preloadStatuses.get('B').status, 'KO');
    assert.equal(errors.length, 1);
  } finally {
    console.error = originalError;
  }
});

test('los estados de precarga antiguos no reaparecen al descargar o reemplazar un nivel', async function(){
  const { manager } = fixture();
  let finish;
  const old = makeEntity({});
  old.ready = new Promise(function(resolve){ finish = resolve; });
  manager.trackPreloadedLevel('B', [old]);
  manager.trackPreloadedLevel('B', [makeEntity({})]);
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.get('B').status, 'OK');
  finish();
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.get('B').status, 'OK');
  manager.trackPreloadedLevel('B', [makeEntity({})]);
  manager.unloadAllLevels();
  await new Promise(setImmediate);
  assert.equal(manager.preloadStatuses.size, 0);
});

test('un destino inexistente o una excepción al crear entidades se muestran como KO', function(){
  const { game, manager } = fixture();
  const errors = [];
  const originalError = console.error;
  console.error = function(){ errors.push(Array.from(arguments)); };
  try {
    game.entities.push(makeEntity({ destination:'missing' }));
    game.entityFactory.create = function(){ throw new Error('fallo de creación'); };
    manager.preloadLinkedLevels();
    assert.equal(manager.preloadStatuses.get('B').status, 'KO');
    assert.equal(manager.preloadStatuses.get('missing').status, 'KO');
    assert.equal(errors.length, 2);
    game.entities = [];
    manager.preloadLinkedLevels();
    assert.equal(manager.preloadStatuses.size, 0);
  } finally {
    console.error = originalError;
  }
});

test('una promesa de precarga rechazada se registra y muestra KO', async function(){
  const { manager } = fixture();
  const errors = [];
  const originalError = console.error;
  console.error = function(){ errors.push(Array.from(arguments)); };
  try {
    const entity = makeEntity({});
    entity.ready = Promise.reject(new Error('fallo de carga'));
    manager.trackPreloadedLevel('B', [entity]);
    await new Promise(setImmediate);
    assert.equal(manager.preloadStatuses.get('B').status, 'KO');
    assert.equal(errors.length, 1);
  } finally {
    console.error = originalError;
  }
});

test('el reinicio del nivel vuelve a mostrar las trampas desaparecidas', function(){
  const { game, manager } = fixture();
  const trap = game.entities[0];
  trap.characteristics.disappearTraps = {};
  trap.stored = true;
  game.scene.remove(trap.group);

  manager.resetLevel();

  assert.equal(trap.stored, false);
  assert.equal(trap.group.parent, game.scene);
});

test('descarta precargas no enlazadas y descarga las entidades de todos los niveles', async function(){
  const { game, manager } = fixture();
  let lightConfig;
  game.lightManager.applyLevelConfig = function(config){ lightConfig = config; };
  manager.preloadLinkedLevels();
  const stale = makeEntity({});
  let staleDisposed = false;
  const staleGeometry = new THREE.BoxGeometry();
  staleGeometry.addEventListener('dispose', function(){ staleDisposed = true; });
  stale.group.add(new THREE.Mesh(staleGeometry, new THREE.MeshBasicMaterial()));
  manager.preloadedLevels.set('stale', [stale]);
  manager.preloadLinkedLevels();
  await new Promise(setImmediate);
  assert.equal(staleDisposed, true);
  assert.equal(manager.preloadedLevels.has('stale'), false);
  let disposed = 0;
  for(const entity of [game.entities[0], manager.preloadedLevels.get('B')[0]]){
    const geometry = new THREE.BoxGeometry();
    geometry.addEventListener('dispose', function(){ disposed += 1; });
    entity.group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
  }
  manager.unloadAllLevels();
  await new Promise(setImmediate);
  assert.equal(disposed, 2);
  assert.equal(game.scene.children.length, 0);
  assert.equal(game.entities.length, 0);
  assert.equal(manager.preloadedLevels.size, 0);
  assert.equal(game.controlledEntity, null);
  assert.equal(lightConfig.lights.length, 0);
});

test('descargar una carga pendiente no reconstruye ni precarga el nivel y permite cargar otro', async function(){
  const { game, manager } = fixture();
  let finishOld;
  let finishNew;
  let builds = 0;
  game.staticGeometryBatch.build = function(){ builds += 1; };
  game.entityFactory.create = function(definition){
    const entity = makeEntity(definition);
    entity.ready = new Promise(function(resolve){
      if(definition.pending === 'old') finishOld = resolve;
      else if(definition.pending === 'new') finishNew = resolve;
      else resolve();
    });
    return entity;
  };
  window.Levels.B.entities = [{ pending:'old', destination:'A' }];
  window.Levels.C = { name:'C', entities:[{ pending:'new' }] };
  manager.loadLevel('B');
  manager.unloadAllLevels();
  assert.equal(game.levelLoading, false);
  assert.equal(game.loadingOverlay.hidden, true);

  manager.loadLevel('C');
  finishOld();
  await new Promise(setImmediate);
  assert.equal(game.levelLoading, true);
  assert.equal(game.loadingOverlay.hidden, false);
  assert.equal(builds, 0);
  assert.equal(manager.preloadedLevels.size, 0);

  finishNew();
  await new Promise(setImmediate);
  assert.equal(game.levelLoading, false);
  assert.equal(game.currentLevelName, 'C');
  assert.equal(builds, 1);
});

test('el portal endgame descarga el nivel activo y las precargas y permite volver a cargar', async function(){
  const { game, manager } = fixture();
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Portal.js'), 'utf8'), context);
  context.CollisionCharacteristic = { overlapsAny:function(){ return true; } };
  manager.preloadLinkedLevels();
  const player = game.controlledEntity;
  const characteristic = new window.PortalCharacteristic({ menu:'EndGame', type:'endgame' });
  const portal = makeEntity({});
  portal.collision = true;
  portal.has = function(name){ return name === 'portal'; };
  portal.getCharacteristic = function(){ return characteristic; };
  portal.getCollisionBoundsAt = function(){ return [{}]; };
  game.entities.push(portal);
  game.scene.add(portal.group);
  game.levelManager = manager;
  game.goToMenu = function(name){ this.selectedMenu = name; this.started = false; this.levelTransitioned = true; };
  let disposed = 0;
  for(const entity of [player, portal, manager.preloadedLevels.get('B')[0]]){
    const geometry = new THREE.BoxGeometry();
    geometry.addEventListener('dispose', function(){ disposed += 1; });
    entity.group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
  }

  assert.equal(window.PortalCharacteristic.checkEntry(game, player, [{}]), true);
  assert.equal(game.selectedMenu, 'EndGame');
  assert.equal(game.entities.length, 0);
  assert.equal(manager.preloadedLevels.size, 0);
  assert.equal(game.scene.children.length, 0);
  await new Promise(setImmediate);
  assert.equal(disposed, 3);

  manager.loadLevel('A');
  await new Promise(setImmediate);
  assert.ok(game.controlledEntity);
  assert.equal(game.currentLevelName, 'A');
  assert.equal(manager.preloadedLevels.has('B'), true);
});
