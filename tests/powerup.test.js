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
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Carry', 'Storable', 'PowerUp', 'Checkpoint']){
  load('src/entities/characteristics/' + name + '.js');
}
context.View3dCharacteristic = function(){};
context.View3dCharacteristic.prototype.load = function(){ return Promise.resolve(); };
load('src/entities/Entity.js');
load('src/entities/EntityFactory.js');
load('src/StaticGeometryBatch.js');
load('src/LevelManager.js');
load('src/Game.js');

function entity(characteristics, instance){
  return new context.Entity({ characteristics, visual: {} }, instance || {});
}
const box = [{ boundingBox: { width: 1, height: 1, depth: 1 } }];
function player(x, extra){
  return entity(Object.assign({ navigation: true, movement: { speed: 1 }, collision: box }, extra), { x });
}
function pickup(characteristic, steps, options){
  return entity({ collision: box, powerUp: true }, { powerUp: { characteristic, steps, options } });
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
  game._collectPowerUps();
  assert.equal(carrier.getCharacteristic('jump').force, 8);
  assert.equal(carrier.powerUpEffects.get('jump').remaining, 2);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  game._collectPowerUps();
  assert.equal(carrier.powerUpEffects.size, 1);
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
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'planning', steps: null }));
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
  game._collectPowerUps();
  carrier.advancePowerUps(5, game);
  assert.equal(carrier.getCharacteristic('jump'), original);
  assert.equal(original.force, 6.5);
  assert.equal(item.stored, true);
});

test('un PowerUp de jump que caduca en el aire conserva el control del salto hasta aterrizar', function(){
  const carrier = player(0);
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'jump', steps: 1 }));
  carrier.perform('jump');
  const game = gameFor([carrier]);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.has('jump'), true);

  carrier.isGrounded = true;
  carrier.advancePowerUps(0, game);
  assert.equal(carrier.has('jump'), false);
});

test('la BatBag de P01R004 concede carry indefinido a Batman', function(){
  load('Levels/P01R004.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const instances = context.window.P01R004.entities;
  const carrier = factory.create(instances.find(function(instance){ return instance.type === 'Batman'; }));
  const item = factory.create(instances.find(function(instance){ return instance.type === 'BatBag'; }));
  assert.equal(carrier.has('carry'), false);
  carrier.setPosition(item.getPosition().x, item.getPosition().z, item.getPosition().y);
  const game = gameFor([carrier, item], 'P01R004');
  game._collectPowerUps();
  assert.equal(item.getCharacteristic('powerUp').characteristic, 'carry');
  assert.equal(item.getCharacteristic('powerUp').steps, null);
  assert.equal(carrier.has('carry'), true);
  assert.equal(carrier.powerUpEffects.get('carry').remaining, null);
  assert.equal(item.stored, true);
});

test('duración temporal cuenta distancia real y expira exactamente al alcanzar el límite', function(){
  const carrier = player(0);
  const item = pickup('jump', 2, { force: 8 });
  const game = gameFor([carrier, item]);
  game._collectPowerUps();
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
  game._collectPowerUps();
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
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'jump', steps: null }));
  carrier.advancePowerUps(1000, game);
  assert.equal(carrier.has('jump'), true);
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'carry', steps: 1 }));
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

test('los PowerUp no bloquean la navegación ni actúan como suelo o techo', function(){
  const carrier = player(0, { gravity: true });
  const item = pickup('jump', null);
  item.setPosition(1, 0, 0);
  const game = gameFor([carrier, item]);
  assert.equal(carrier.getCharacteristic('collision').collidesAt(game, carrier, 1, 0), false);
  item.setPosition(0, 0, 0);
  assert.equal(carrier.getCharacteristic('gravity').getLandingHeight(game, carrier, 0, 0, 2, 0.5), null);
});

test('la configuración inválida falla explícitamente', function(){
  assert.throws(function(){ pickup('collision', null); }, /PowerUp requiere una caracteristica valida/);
  assert.throws(function(){ pickup('jump', 0); }, /entero positivo/);
  assert.throws(function(){ pickup('jump', undefined); }, /entero positivo/);
  assert.throws(function(){ pickup('jump', 1, 'bad'); }, /opciones/);
  assert.throws(function(){ entity({ powerUp: true }, { powerUp: { characteristic: 'jump', steps: null } }); }, /colision/);
});

test('las habilidades y PowerUp recogidos sobreviven muerte, cambio de nivel y descarte de precarga', async function(){
  const carrier = player(0);
  const item = pickup('jump', 3, { force: 9 });
  const nextCarrier = player(5);
  const game = gameFor([carrier, item], 'A');
  game._collectPowerUps();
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
