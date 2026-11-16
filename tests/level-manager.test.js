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
});
