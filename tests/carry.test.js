const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({
  window: {},
  THREE: {},
  EntityFactory: function(){},
  document: {
    createElement: function(){ throw new Error('No renderer in tests'); },
    getElementById: function(){ return { style: {} }; }
  },
  console: { error: function(){}, warn: function(){} }
});
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
}
load('src/entities/characteristics/Collision.js');
context.CollisionCharacteristic = context.window.CollisionCharacteristic;
load('src/entities/characteristics/Checkpoint.js');
context.CheckpointCharacteristic = context.window.CheckpointCharacteristic;
load('src/entities/characteristics/Jump.js');
load('src/entities/characteristics/Carry.js');
load('src/LevelManager.js');
load('src/Game.js');
for(const name of ['GameLifecycle', 'GameInput', 'GameEffects', 'GamePowerUps', 'GamePhysics', 'GameLoop']){
  load('src/' + name + '.js');
}

function makeEntity(x, y, z, width, height, bottom, characteristics){
  const entity = {
    group: { position: { x, y, z } },
    collision: true,
    stored: false,
    velocityY: 0,
    isGrounded: true,
    characteristics: characteristics || {},
    has: function(name){ return !!this.characteristics[name]; },
    getCharacteristic: function(name){ return this.characteristics[name]; },
    getPosition: function(){ return this.group.position; },
    setPosition: function(x, z, y){ Object.assign(this.group.position, { x, y, z }); },
    getCollisionBoundsAt: function(x, y, z){
      return [{ minX:x - width / 2, maxX:x + width / 2, minY:y + bottom, maxY:y + bottom + height, minZ:z - width / 2, maxZ:z + width / 2 }];
    }
  };
  return entity;
}
function fixture(){
  const carry = new context.window.CarryCharacteristic();
  const carrier = makeEntity(0, 1, 0, 0.8, 2, 0, { carry });
  const item = makeEntity(0, 0, 0, 1, 1, 0, { storable: true });
  const present = new Set([carrier.group, item.group]);
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    controlledEntity: carrier,
    entities: [carrier, item],
    staticGeometryBatch: { clear: function(){}, build: function(){} },
    scene: { add: function(group){ present.add(group); }, remove: function(group){ present.delete(group); } }
  });
  return { carry, carrier, item, present, game };
}
const toggle = context.window.Game.prototype._toggleStoredEntity;
const snapshotSupports = context.window.Game.prototype._snapshotEntitySupports;
const syncSupports = context.window.Game.prototype._syncEntitySupports;

test('una entidad apoyada se desplaza junto con la plataforma que la sostiene', function(){
  const { carrier, item, game } = fixture();
  const snapshot = snapshotSupports.call(game);
  item.setPosition(2, 0, 0);
  syncSupports.call(game, snapshot);
  assert.deepEqual(carrier.getPosition(), { x: 2, y: 1, z: 0 });
  assert.equal(carrier.isGrounded, true);
});

test('la entidad deja de ser transportada si se mueve por sí misma', function(){
  const { carrier, item, game } = fixture();
  const snapshot = snapshotSupports.call(game);
  carrier.setPosition(0.25, 0, 1);
  item.setPosition(2, 0, 0);
  syncSupports.call(game, snapshot);
  assert.deepEqual(carrier.getPosition(), { x: 0.25, y: 1, z: 0 });
});

test('una colisión durante el transporte hace que la entidad pierda el apoyo', function(){
  const { carrier, item, game } = fixture();
  const wall = makeEntity(2, 1, 0, 1, 2, 0);
  game.entities.push(wall);
  const snapshot = snapshotSupports.call(game);
  item.setPosition(2, 0, 0);
  syncSupports.call(game, snapshot);
  assert.deepEqual(carrier.getPosition(), { x: 0, y: 1, z: 0 });
  assert.equal(carrier.isGrounded, false);
});

test('Ctrl activa la interacción una vez por pulsación y Alt no la activa', function(){
  const handlers = {};
  const menu = { setAction: function(){} };
  const window = {
    addEventListener: function(type, handler){ handlers[type] = handler; },
    devicePixelRatio: 1,
    innerWidth: 800,
    innerHeight: 600,
    MenuManager: { get: function(){ return menu; }, setAction: function(){} }
  };
  function Renderer(){ this.shadowMap = {}; }
  Renderer.prototype.setPixelRatio = function(){};
  Renderer.prototype.setSize = function(){};
  Renderer.prototype.setClearColor = function(){};
  const globals = {
    window,
    THREE: { WebGLRenderer: Renderer, Scene: function(){ this.add = function(){}; } },
    EntityFactory: function(){ this.create = function(){}; },
    CheckpointCharacteristic: { initialize: function(){} },
    CameraManager: function(){},
    LightManager: function(){},
    StaticGeometryBatch: function(){ this.clear = function(){}; this.build = function(){}; },
    LevelManager: context.window.LevelManager,
    Debug: function(){ this.initializeLevel = function(){}; },
    document: { createElement: function(){ return {}; }, body: { appendChild: function(){} }, getElementById: function(){ return null; } },
    performance: { now: function(){ return 0; } },
    console: { log: function(){}, error: function(error){ throw error; } }
  };
  const sandbox = vm.createContext(globals);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'Game.js'), 'utf8'), sandbox);
  for(const name of ['GameLifecycle', 'GameInput', 'GameEffects', 'GamePowerUps', 'GamePhysics', 'GameLoop']){
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8'), sandbox);
  }
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameBootstrap.js'), 'utf8'), sandbox);
  const game = window.GameInstance;
  game.started = true;
  let calls = 0;
  game._toggleStoredEntity = function(){ calls += 1; };
  function press(key, repeat){
    let prevented = false;
    handlers.keydown({ key, repeat: !!repeat, preventDefault: function(){ prevented = true; } });
    return prevented;
  }
  assert.equal(press('Alt'), false);
  assert.equal(calls, 0);
  assert.equal(press('Control'), true);
  assert.equal(calls, 1);
  assert.equal(press('Control', true), true);
  game.dying = true;
  press('Control');
  game.dying = false;
  game.levelLoading = true;
  press('Control');
  assert.equal(calls, 1);
});

test('guardar y colocar el objeto bajo el portador en su nueva posición', function(){
  const { carry, carrier, item, present, game } = fixture();
  assert.equal(toggle.call(game), true);
  assert.equal(item.stored, true);
  assert.equal(present.has(item.group), false);
  carrier.setPosition(3, -2, 0.5);
  game.entities.push(makeEntity(3, 0, -2, 1, 0.5, 0));
  assert.equal(toggle.call(game), true);
  assert.deepEqual(item.getPosition(), { x: 3, y: 0.5, z: -2 });
  assert.deepEqual(carrier.getPosition(), { x: 3, y: 1.5, z: -2 });
  assert.equal(carrier.isGrounded, true);
  assert.equal(item.stored, false);
  assert.equal(present.has(item.group), true);
  assert.equal(carry.storedEntities.length, 0);
  assert.equal(toggle.call(game), true);
});

test('no guarda si el portador no está encima', function(){
  const { carrier, item, game } = fixture();
  carrier.setPosition(2, 0, 1);
  assert.equal(toggle.call(game), false);
  carrier.setPosition(0, 0, 1.2);
  assert.equal(toggle.call(game), false);
  assert.equal(item.stored, false);
});

test('el portador con jump salta solo al reaparecer la entidad guardada', function(){
  const { carrier, item, game } = fixture();
  carrier.characteristics.jump = new context.window.JumpCharacteristic({ force: 6.5 });
  let jumps = 0;
  carrier.perform = function(action){
    assert.equal(action, 'jump');
    jumps += 1;
    this.characteristics.jump.jump(this);
  };
  assert.equal(toggle.call(game), true);
  assert.equal(jumps, 0);
  carrier.setPosition(3, 0, 0.5);
  assert.equal(toggle.call(game), false);
  assert.equal(jumps, 0);
  assert.equal(item.stored, true);
  game.entities.push(makeEntity(3, 0, 0, 1, 0.5, 0));
  assert.equal(toggle.call(game), true);
  assert.equal(jumps, 1);
  assert.equal(carrier.velocityY, 6.5);
  assert.equal(carrier.isGrounded, false);
  assert.deepEqual(item.getPosition(), { x: 3, y: 0.5, z: 0 });
  assert.deepEqual(carrier.getPosition(), { x: 3, y: 1.5, z: 0 });
});

test('no coloca el objeto sin apoyo, ni al saltar, y conserva el inventario', function(){
  const { carry, carrier, item, present, game } = fixture();
  assert.equal(toggle.call(game), true);
  carrier.setPosition(3, 0, 1);
  const floor = makeEntity(3, 0, 0, 1, 1, 0);
  game.entities.push(floor);
  carrier.isGrounded = false;
  assert.equal(toggle.call(game), false);
  carrier.isGrounded = true;
  carrier.setPosition(3, 0, 1.1);
  assert.equal(toggle.call(game), false);
  carrier.setPosition(5, 0, 1);
  assert.equal(toggle.call(game), false);
  carrier.setPosition(3, 0, 1);
  floor.stored = true;
  assert.equal(toggle.call(game), false);
  floor.stored = false;
  floor.characteristics.portal = true;
  assert.equal(toggle.call(game), false);
  assert.equal(item.stored, true);
  assert.equal(carry.storedEntities[0], item);
  assert.equal(present.has(item.group), false);
  delete floor.characteristics.portal;
  assert.equal(toggle.call(game), true);
  assert.equal(item.stored, false);
});

test('respeta desplazamientos verticales en los volúmenes de colisión', function(){
  const { carrier, item, game } = fixture();
  carrier.getCollisionBoundsAt = makeEntity(0, 0, 0, 0.8, 2, 0.2).getCollisionBoundsAt;
  item.getCollisionBoundsAt = makeEntity(0, 0, 0, 1, 1, 0.3).getCollisionBoundsAt;
  carrier.setPosition(0, 0, 1.1);
  assert.equal(toggle.call(game), true);
  carrier.setPosition(2, 0, 0.5);
  game.entities.push(makeEntity(2, 0, 0, 1, 0.7, 0));
  assert.equal(toggle.call(game), true);
  assert.ok(Math.abs(carrier.getPosition().y - 1.6) < 1e-9);
});

test('coloca el objeto aunque el portador elevado atraviese un obstáculo', function(){
  const { carry, carrier, item, game } = fixture();
  assert.equal(toggle.call(game), true);
  carrier.setPosition(2, 0, 0);
  const ceiling = makeEntity(2, 2.5, 0, 1, 1, 0);
  game.entities.push(ceiling);
  game.entities.push(makeEntity(2, -0.5, 0, 1, 0.5, 0));
  assert.equal(toggle.call(game), true);
  assert.equal(item.stored, false);
  assert.equal(carry.storedEntities.length, 0);
  assert.deepEqual(item.getPosition(), { x: 2, y: 0, z: 0 });
  assert.deepEqual(carrier.getPosition(), { x: 2, y: 1, z: 0 });
});

test('coloca el objeto junto a la entidad que ocuparía su destino', function(){
  const { carry, carrier, item, present, game } = fixture();
  assert.equal(toggle.call(game), true);
  carrier.setPosition(2, 0, 0);
  game.entities.push(makeEntity(2, -0.5, 0, 1, 0.5, 0));
  const obstacle = makeEntity(2, 0, 0, 0.5, 1, 0);
  game.entities.push(obstacle);
  assert.equal(toggle.call(game), true);
  assert.equal(item.stored, false);
  assert.equal(carry.storedEntities.length, 0);
  assert.equal(present.has(item.group), true);
  assert.equal(
    context.window.CollisionCharacteristic.overlapsAny(
      item.getCollisionBoundsAt(item.getPosition().x, item.getPosition().y, item.getPosition().z),
      obstacle.getCollisionBoundsAt(obstacle.getPosition().x, obstacle.getPosition().y, obstacle.getPosition().z)
    ),
    false
  );
  assert.notDeepEqual(item.getPosition(), { x: 2, y: 0, z: 0 });
  assert.deepEqual(carrier.getPosition(), { x: 2, y: 1, z: 0 });
  assert.equal(
    context.window.CollisionCharacteristic.overlaps2d(
      item.getCollisionBoundsAt(item.getPosition().x, item.getPosition().y, item.getPosition().z)[0],
      carrier.getCollisionBoundsAt(carrier.getPosition().x, carrier.getPosition().y, carrier.getPosition().z)[0]
    ),
    true
  );
});

test('la segunda pulsación coloca BatBag incluso junto a las plataformas del nivel P01R004', function(){
  context.THREE = THREE;
  load('Levels/P01R004.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const level = context.window.P01R004;
  function fromInstance(instance){
    const definition = definitions[instance.type];
    const collision = new context.CollisionCharacteristic(definition.characteristics.collision);
    const group = new THREE.Group();
    group.position.set(instance.x || 0, instance.y || 0, instance.z || 0);
    const entity = {
      instance, group, collision: true, stored: false, velocityY: 0, isGrounded: true,
      characteristics: {},
      has: function(name){ return !!this.characteristics[name]; },
      getCharacteristic: function(name){ return this.characteristics[name]; },
      getPosition: function(){ return this.group.position; },
      setPosition: function(x, z, y){ this.group.position.set(x, y, z); },
      getCollisionBoundsAt: function(x, y, z){ return collision.getBoundsAt(this, x, y, z); }
    };
    if(definition.characteristics.storable) entity.characteristics.storable = true;
    return entity;
  }
  const items = level.entities.filter(function(instance){
    return instance.type === 'Tile' || instance.type === 'HolePlatform' || instance.type === 'BatBag';
  }).map(fromInstance);
  const carrier = fromInstance(level.entities.find(function(instance){ return instance.type === 'Batman'; }));
  carrier.characteristics.carry = new context.window.CarryCharacteristic();
  carrier.setPosition(0, -2, 1.5);
  const item = items.find(function(entity){ return entity.instance.type === 'BatBag'; });
  const scene = new THREE.Scene();
  items.forEach(function(entity){ scene.add(entity.group); });
  scene.add(carrier.group);
  const game = { controlledEntity: carrier, entities: [carrier].concat(items), scene };
  assert.equal(toggle.call(game), true);
  carrier.setPosition(-0.15, -2, 0.5);
  assert.equal(toggle.call(game), true);
  assert.equal(item.stored, false);
  assert.equal(item.group.parent, scene);
  assert.equal(item.group.position.x, -0.15);
  assert.equal(item.group.position.y, 0.5);
  assert.equal(carrier.group.position.y, 1.5);
});

for(const storedAtExit of [true, false]) test('el objeto ' + (storedAtExit ? 'guardado' : 'colocado') + ' vuelve a su posición inicial al salir y regresar', async function(){
  const { carry, carrier, item, present, game } = fixture();
  const nextCarry = new context.window.CarryCharacteristic();
  carrier.characteristics.navigation = true;
  carrier.characteristics.movement = true;
  const nextCarrier = makeEntity(5, 0, 0, 0.8, 2, 0, { carry: nextCarry, navigation: true, movement: true });
  for(const entity of [carrier, item, nextCarrier]){
    entity.ready = Promise.resolve();
    const position = Object.assign({}, entity.getPosition());
    entity.reset = function(){ this.setPosition(position.x, position.z, position.y); };
  }
  item.setPosition(2, 0, 0);
  carrier.setPosition(2, 0, 1);
  assert.equal(toggle.call(game), true);
  if(!storedAtExit){
    carrier.setPosition(3, 0, 0.5);
    const floor = makeEntity(3, 0, 0, 1, 0.5, 0);
    floor.reset = function(){};
    floor.ready = Promise.resolve();
    game.entities.push(floor);
    assert.equal(toggle.call(game), true);
    assert.deepEqual(item.getPosition(), { x: 3, y: 0.5, z: 0 });
  }
  context.window.Levels = { A: { name: 'A', entities: [] }, B: { name: 'B', entities: [] } };
  Object.assign(game, {
    level: { name: 'A' },
    currentLevelName: 'A',
    debugger: { clearLevel: function(){}, initializeLevel: function(){} },
    cameraManager: { applyLevelDistances: function(){} },
    lightManager: { applyLevelConfig: function(){} },
    onResize: function(){},
    _setNavigationEnabled: function(){}
  });
  game.levelManager = new context.window.LevelManager(game);
  game.levelManager.preloadedLevels.set('B', [nextCarrier]);
  game.levelManager.preloadLinkedLevels = function(){};
  context.window.Game.prototype.loadLevel.call(game, 'B', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(carry.storedEntities.length, 0);
  assert.equal(nextCarry.storedEntities.length, 0);
  assert.equal(game.entities.includes(item), false);
  assert.equal(game.levelManager.preloadedLevels.get('A').includes(item), true);
  assert.equal(present.has(item.group), false);
  assert.equal(toggle.call(game), false);
  context.window.Game.prototype.loadLevel.call(game, 'A', null, null, { keepLives: true });
  await new Promise(setImmediate);
  assert.equal(game.controlledEntity, carrier);
  assert.equal(carry.storedEntities.length, 0);
  assert.equal(item.stored, false);
  assert.equal(present.has(item.group), true);
  assert.deepEqual(item.getPosition(), { x: 0, y: 0, z: 0 });
});
