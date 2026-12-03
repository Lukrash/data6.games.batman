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
for(const name of ['Movement', 'Planning', 'Gravity', 'Collision', 'Jump', 'Chase', 'Patrol', 'Pushable', 'Animation', 'Navigation', 'Portal', 'Life', 'Damage', 'Hurt', 'Shield', 'Speed', 'Carry', 'Storable', 'PowerUp', 'Checkpoint']){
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
function pickup(characteristic, steps, options){
  return entity({ collision: box, powerUp: true }, { powerUp: { characteristic, steps, options } });
}
function equipmentPickup(characteristic, steps, options){
  return new context.Entity({
    type: 'equipment',
    characteristics: { collision: box, powerUp: true },
    visual: {}
  }, { powerUp: { characteristic, steps, options } });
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

test('el equipo recogido reaparece y se retira del jugador al morir antes de salir del nivel', function(){
  const carrier = player(0);
  const item = equipmentPickup('jump', null, { force: 9 });
  const game = gameFor([carrier, item]);
  game.cameraManager = { reset: function(){} };
  game.levelManager = new context.LevelManager(game);

  game._collectPowerUps();
  assert.equal(carrier.has('jump'), true);
  assert.equal(item.stored, true);
  assert.equal(game._consumedPowerUps.size, 0);

  game.resetLevel();

  assert.equal(carrier.has('jump'), false);
  assert.equal(item.stored, false);
  assert.equal(item.group.parent, game.scene);
  assert.equal(game._pendingEquipmentPowerUps.size, 0);
  game._collectPowerUps();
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

  game._collectPowerUps();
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

test('una recogida remove elimina solo habilidades adquiridas, desaparece y genera humo', function(){
  const carrier = player(0, { planning: true });
  const add = pickup('jump', null);
  const remove = entity({ collision: box, powerUp: true }, { powerUp: { action: 'remove', characteristic: 'jump' } });
  const original = entity({ collision: box, powerUp: true }, { powerUp: { action: 'remove', characteristic: 'planning' } });
  const game = gameFor([carrier, add, remove, original]);
  game._collectPowerUps();
  assert.equal(carrier.has('jump'), false);
  assert.equal(carrier.powerUpEffects.size, 0);
  assert.equal(carrier.has('planning'), true);
  for(const item of [add, remove, original]){
    assert.equal(item.stored, true);
    assert.equal(item.group.parent, null);
  }
  assert.equal(game.pickupSmokes.length, 3);
  assert.equal(game._consumedPowerUps.size, 3);
  const next = pickup('jump', null);
  game.entities.push(next);
  game.scene.add(next.group);
  game._collectPowerUps();
  assert.equal(carrier.has('jump'), true);
});

test('quitar carry adquirido devuelve los objetos almacenados', function(){
  const carrier = player(0);
  const stored = entity({ storable: true }, { x: 4, y: 1, z: 2 });
  const remove = entity({ collision: box, powerUp: true }, { powerUp: { action: 'remove', characteristic: 'carry' } });
  const game = gameFor([carrier, stored, remove]);
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'carry', steps: null }));
  carrier.getCharacteristic('carry').store(game, stored);
  game._collectPowerUps();
  assert.equal(carrier.has('carry'), false);
  assert.equal(stored.stored, false);
  assert.equal(stored.group.parent, game.scene);
  assert.deepEqual(stored.getPosition().toArray(), [4, 1, 2]);
});

test('BatPowerUp de P01R011 concede shield durante 99 segundos y se puede volver a recoger', function(){
  load('Levels/P01R011.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const instance = context.window.P01R011.entities.find(function(e){ return e.type === 'BatPowerUp'; });
  const item = factory.create(instance);
  const carrier = player(instance.x, { life: { lives: 3 } });
  carrier.setPosition(instance.x, instance.z, instance.y);
  const game = gameFor([carrier, item], 'P01R011');
  game._collectPowerUps();
  assert.equal(carrier.getCharacteristic('shield').remaining, 99);
  assert.equal(item.stored, true);
  assert.equal(item.group.parent, null);
  assert.equal(game.pickupSmokes.length, 1);
  const attacker = entity({ collision: box, damage: true }, { x: instance.x, y: instance.y, z: instance.z });
  game.entities.push(attacker);
  game._updateEntities(98);
  assert.equal(carrier.getCharacteristic('shield').remaining, 1);
  assert.equal(carrier.getCharacteristic('life').currentLives, 3);
  game._updateEntities(1);
  assert.equal(carrier.has('shield'), false);
  assert.equal(carrier.powerUpEffects.size, 0);
  assert.equal(carrier.getCharacteristic('life').currentLives, 2);
  const next = pickup('shield', null, { seconds: 99 });
  game.entities.push(next);
  next.setPosition(instance.x, instance.z, instance.y);
  game.scene.add(next.group);
  game._collectPowerUps();
  assert.equal(carrier.getCharacteristic('shield').remaining, 99);
});

test('BatPowerUp de P01R016 duplica la velocidad durante los pasos configurados', function(){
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
  game._collectPowerUps();
  assert.equal(instance.powerUp.characteristic, 'speed');
  assert.equal(carrier.powerUpEffects.get('speed').remaining, 10);

  carrier.update(new THREE.Vector3(1, 0, 0), 1);
  assert.equal(carrier.getPosition().x, instance.x + 2);
  carrier.advancePowerUps(9, game);
  assert.equal(carrier.getCharacteristic('movement').getSpeed(carrier), 2);
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.has('speed'), false);
  assert.equal(carrier.getCharacteristic('movement').getSpeed(carrier), 1);
});

test('el HUD muestra la cuenta regresiva de Speed en ordenador y movil', function(){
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
      carrier.addPowerUp(new context.PowerUpCharacteristic({
        characteristic: 'speed', steps: 10
      }));
      game._updateHud();
      assert.equal(text.textContent, '10');
      carrier.advancePowerUps(1.1, game);
      game._updateHud();
      assert.equal(text.textContent, '9');
      carrier.advancePowerUps(8.9, game);
      game._updateHud();
      assert.equal(text.textContent, '0');
      assert.equal(carrier.has('speed'), false);
    } finally {
      delete context.window.Hud;
    }
  }
});

test('BatBoots habilita el salto y actualiza su icono en ambos HUD hasta perder la habilidad', function(){
  load('Levels/P01R012.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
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
    assert.equal(image.src, '../Assets/Hud/BatBoots.jpg');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', 'Hud', image.src)));
    let active = false;
    const hud = new Hud('');
    hud.elements = [{ element: { id: image.id, classList: { toggle: function(name, value){ if(name === 'active') active = value; } } }, template: null }];
    hud.element = { classList: { toggle: function(){} }, setAttribute: function(){} };
    context.window.Hud = hud;
    const carrier = factory.create({ type: 'Batman', x: boots.x, y: boots.y, z: boots.z });
    const item = factory.create(boots);
    const game = gameFor([carrier, item], 'P01R012');
    game.started = true;
    game.gameOver = false;
    try {
      game._updateHud();
      assert.equal(active, false);
      assert.equal(carrier.has('jump'), false);
      carrier.perform('jump');
      assert.equal(carrier.velocityY, 0);
      game._collectPowerUps();
      game._updateHud();
      assert.equal(active, true);
      assert.equal(item.stored, true);
      assert.equal(carrier.powerUpEffects.get('jump').remaining, null);
      carrier.perform('jump');
      assert.equal(carrier.velocityY, carrier.getCharacteristic('jump').force);
      assert.ok(carrier.velocityY > 0);
      carrier.addPowerUp(new context.PowerUpCharacteristic({ action: 'remove', characteristic: 'jump' }), game);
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
    assert.equal(image.src, '../Assets/Hud/BatThruster.jpg');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', 'Hud', image.src)));
    let active = false;
    const hud = new Hud('');
    hud.elements = [{ element: { id: image.id, classList: { toggle: function(name, value){ if(name === 'active') active = value; } } }, template: null }];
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
      game._collectPowerUps();
      game._updateHud();
      assert.equal(active, true);
      assert.equal(item.stored, true);
      assert.equal(carrier.has('planning'), true);
      carrier.addPowerUp(new context.PowerUpCharacteristic({ action: 'remove', characteristic: 'planning' }), game);
      game._updateHud();
      assert.equal(active, false);
    } finally {
      delete context.window.Hud;
    }
  }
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
    const item = pickup('shield', null, { seconds: 99 });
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
      game._tick(50);
      assert.equal(text.textContent, '99');
      assert.equal(carrier.getCharacteristic('shield').remaining, 99);
      for(let i = 1; i <= 20; i += 1) game._tick(50 + i * 50);
      assert.equal(text.textContent, '98');
      game.started = false;
      game._tick(1100);
      assert.ok(Math.abs(carrier.getCharacteristic('shield').remaining - 98) < 1e-8);
      game.started = true;
      for(let i = 1; i <= 1960; i += 1) game._tick(1100 + i * 50);
      assert.equal(carrier.has('shield'), false);
      assert.equal(text.textContent, '0');
      carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'shield', steps: null, options: { seconds: -1 } }));
      game._updateHud();
      assert.equal(text.textContent, '∞');
      const remove = new context.PowerUpCharacteristic({ action: 'remove', characteristic: 'shield' });
      carrier.addPowerUp(remove, game);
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
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'shield', steps: null, options: { seconds: 99 } }));
  game._updateEntities(25);
  assert.equal(carrier.getCharacteristic('shield').remaining, 74);
  const snapshot = carrier.getPowerUpSnapshot();
  assert.equal(snapshot[0].options.seconds, 74);
  carrier.reset();
  assert.equal(carrier.getCharacteristic('shield').remaining, 74);
  const next = player(0);
  carrier.transferPowerUpsTo(next);
  assert.equal(next.getCharacteristic('shield').remaining, 74);
  const restored = player(0);
  restored.restorePowerUps(snapshot);
  assert.equal(restored.getCharacteristic('shield').remaining, 74);
  const infinite = player(0);
  infinite.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'shield', steps: null, options: { seconds: -1 } }));
  const saved = infinite.getPowerUpSnapshot();
  restored.restorePowerUps(saved);
  assert.equal(restored.getCharacteristic('shield').remaining, -1);
});

test('shield adquirido conserva su duracion durante un cambio real de nivel', async function(){
  const carrier = player(0);
  const next = player(0);
  const game = gameFor([carrier], 'A');
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'shield', steps: null, options: { seconds: 99 } }));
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

test('el angulo de jump configura el avance horizontal automatico durante la subida', function(){
  const jumper = player(0, {
    gravity: { acceleration: 18 },
    jump: { height: 2, angle: 45 }
  });
  jumper.characteristics.view3d = {};
  jumper.perform('jump');

  const jump = jumper.getCharacteristic('jump');
  assert.equal(jump.angle, 45);
  assert.ok(Math.abs(jump.horizontalSpeed - jumper.velocityY) < 1e-10);
  const direction = jumper.resolveMovementDirection(new THREE.Vector3());
  assert.equal(direction.z, 1);
  jumper.update(direction, 0.1, null);
  assert.ok(Math.abs(jumper.getPosition().z - jumper.velocityY * 0.1) < 1e-10);

  const verticalJumper = player(0, { jump: { height: 2, angle: 90 } });
  verticalJumper.perform('jump');
  assert.equal(verticalJumper.getCharacteristic('jump').horizontalSpeed, 0);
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

test('distance limita el recorrido con planning y permite un salto vertical', function(){
  const jumper = player(0, {
    gravity: { acceleration: 18 },
    jump: { height: 2, distance: 3, angle: 45 }
  });
  jumper.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'planning', steps: null, jumpAngle: 30 }));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  const jump = jumper.getCharacteristic('jump');
  const direction = jumper.resolveMovementDirection(new THREE.Vector3(0, 0, 1));
  jumper.update(direction, 10, null);
  assert.ok(Math.abs(jumper.getPosition().z - 3) < 1e-10);
  assert.equal(jumper.getPosition().x, 0);
  jumper.velocityY = -1;
  jumper.update(jumper.resolveMovementDirection(new THREE.Vector3(-1, 0, 0)), 1, null);
  assert.ok(Math.abs(jump.distanceTravelled - 3) < 1e-10);
  assert.equal(jumper.getPosition().x, 0);

  const vertical = player(0, { jump: { height: 2, distance: 0 } });
  vertical.perform('jump', new THREE.Vector3(1, 0, 0));
  vertical.update(vertical.resolveMovementDirection(new THREE.Vector3()), 1, null);
  assert.equal(vertical.getPosition().x, 0);
  assert.throws(function(){ new context.JumpCharacteristic({ height: 2, distance: -1 }); }, /Distancia invalida/);
  assert.throws(function(){ new context.JumpCharacteristic({ height: 2, distance: Infinity }); }, /Distancia invalida/);
});

test('un PowerUp de jump calcula distance con la gravedad activa en cada salto', function(){
  const jumper = player(0, { gravity: { accelerationUp: 8, accelerationDown: 18 } });
  jumper.addPowerUp(new context.PowerUpCharacteristic({
    characteristic: 'jump', steps: null, options: { height: 2, distance: 4 }
  }));
  jumper.addPowerUp(new context.PowerUpCharacteristic({
    characteristic: 'gravity', steps: null, options: { acceleration: 2 }
  }));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  const jump = jumper.getCharacteristic('jump');
  assert.ok(Math.abs(jump.horizontalSpeed - 4 / (Math.sqrt(4 / 8) + Math.sqrt(4 / 2))) < 1e-10);
  jumper.isGrounded = true;
  jumper.addPowerUp(new context.PowerUpCharacteristic({ action: 'remove', characteristic: 'gravity' }));
  jumper.perform('jump', new THREE.Vector3(1, 0, 0));
  assert.ok(Math.abs(jump.horizontalSpeed - 4 / (Math.sqrt(4 / 8) + Math.sqrt(4 / 18))) < 1e-10);
});

test('planning con jumpAngle sustituye el angulo del salto mientras esta activo', function(){
  const carrier = player(0, { gravity: { acceleration: 18 }, jump: { height: 2, angle: 45 } });
  carrier.addPowerUp(new context.PowerUpCharacteristic({ characteristic: 'planning', steps: null, jumpAngle: 30 }));
  assert.equal(carrier.getCharacteristic('planning').jumpAngle, 30);
  carrier.perform('jump');
  const jump = carrier.getCharacteristic('jump');
  assert.ok(Math.abs(jump.horizontalSpeed - carrier.velocityY / Math.tan(Math.PI / 6)) < 1e-9);

  carrier.addPowerUp(new context.PowerUpCharacteristic({ action: 'remove', characteristic: 'planning' }));
  carrier.isGrounded = true;
  carrier.perform('jump');
  assert.ok(Math.abs(jump.horizontalSpeed - carrier.velocityY) < 1e-9);

  assert.throws(function(){ new context.PlanningCharacteristic({ jumpAngle: 0 }); }, /Angulo invalido/);
  assert.throws(function(){
    new context.PowerUpCharacteristic({ characteristic: 'jump', steps: null, jumpAngle: 30 });
  }, /jumpAngle/);
});

test('jump valida el angulo en grados y conserva el movimiento anterior si no se configura', function(){
  assert.throws(function(){ new context.JumpCharacteristic({ angle: 0 }); }, /Angulo invalido/);
  assert.throws(function(){ new context.JumpCharacteristic({ angle: 91 }); }, /Angulo invalido/);
  assert.equal(new context.JumpCharacteristic({ force: 6 }).angle, null);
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

test('la BatBelt de P01R023 solo cambia la gravedad de caída y conserva el salto', function(){
  load('Levels/P01R023.js');
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const factory = new context.EntityFactory(definitions);
  const instances = context.window.P01R023.entities;
  const belt = instances.find(function(instance){ return instance.type === 'BatBelt'; });
  const carrier = factory.create(instances.find(function(instance){ return instance.type === 'Batman'; }));
  const item = factory.create(belt);
  const originalGravity = carrier.getCharacteristic('gravity');
  carrier.setPosition(item.getPosition().x, item.getPosition().z, item.getPosition().y);
  const game = gameFor([carrier, item], 'P01R023');

  assert.equal(belt.powerUp.characteristic, 'gravity');
  assert.equal(belt.powerUp.acceleration, 5);
  carrier.perform('jump');
  const jumpVelocity = carrier.velocityY;
  carrier.isGrounded = true;
  game._collectPowerUps();
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, originalGravity.accelerationUp);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, belt.powerUp.acceleration);
  assert.notEqual(carrier.getCharacteristic('gravity'), originalGravity);
  carrier.perform('jump');
  assert.equal(carrier.velocityY, jumpVelocity);

  const snapshot = carrier.getPowerUpSnapshot();
  const restored = player(0, { gravity: { accelerationUp: 20, accelerationDown: 12 } });
  restored.restorePowerUps(snapshot);
  assert.equal(restored.getCharacteristic('gravity').accelerationUp, 20);
  assert.equal(restored.getCharacteristic('gravity').accelerationDown, 5);
  restored.restorePowerUps([]);
  assert.equal(restored.getCharacteristic('gravity').accelerationDown, 12);

  const next = player(0, { gravity: { accelerationUp: 23, accelerationDown: 11 } });
  carrier.transferPowerUpsTo(next);
  assert.equal(carrier.getCharacteristic('gravity'), originalGravity);
  assert.equal(next.getCharacteristic('gravity').accelerationUp, 23);
  assert.equal(next.getCharacteristic('gravity').accelerationDown, belt.powerUp.acceleration);
  next.addPowerUp(new context.PowerUpCharacteristic({
    action: 'remove',
    characteristic: 'gravity'
  }));
  assert.equal(next.getCharacteristic('gravity').accelerationUp, 23);
  assert.equal(next.getCharacteristic('gravity').accelerationDown, 11);
});

test('al perder la BatBelt provisional o caducar el efecto se restaura la gravedad de caída', function(){
  const carrier = player(0, { gravity: { accelerationUp: 12, accelerationDown: 18 } });
  const item = equipmentPickup('gravity', null, { acceleration: 4 });
  const game = gameFor([carrier, item]);
  game._collectPowerUps();
  game._rollbackPendingEquipment();
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, 12);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, 18);
  assert.equal(item.stored, false);

  carrier.addPowerUp(new context.PowerUpCharacteristic({
    characteristic: 'gravity', options: { acceleration: 3 }, steps: 1
  }));
  carrier.advancePowerUps(1, game);
  assert.equal(carrier.getCharacteristic('gravity').accelerationUp, 12);
  assert.equal(carrier.getCharacteristic('gravity').accelerationDown, 18);
});

test('el salto usa la aceleración de subida aunque la caída tenga otro valor', function(){
  const carrier = player(0, {
    gravity: { accelerationUp: 8, accelerationDown: 30 },
    jump: { height: 2 }
  });
  carrier.perform('jump');
  assert.equal(carrier.velocityY, Math.sqrt(32));
  carrier.isGrounded = true;
  carrier.addPowerUp(new context.PowerUpCharacteristic({
    characteristic: 'gravity', acceleration: 3, steps: null
  }));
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
  assert.throws(function(){ entity({ collision: box, powerUp: true }, { powerUp: { characteristic: 'jump', action: 'other', steps: null } }); }, /action/);
  assert.throws(function(){ entity({ collision: box, powerUp: true }, { powerUp: { characteristic: 'jump', action: 'remove', steps: 1 } }); }, /remove/);
  assert.throws(function(){ entity({ collision: box, powerUp: true }, { powerUp: { characteristic: 'jump', action: 'remove', options: {} } }); }, /remove/);
  assert.throws(function(){ pickup('gravity', null); }, /acceleration positiva/);
  assert.throws(function(){ pickup('gravity', null, { acceleration: 0 }); }, /acceleration positiva/);
  assert.throws(function(){ player(0).restorePowerUps([{ characteristic: 'gravity', remaining: null }]); }, /acceleration positiva/);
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
