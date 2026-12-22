const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

function setup(random){
  function Game(){}
  const window = { Game };
  const math = Object.create(Math);
  if(random) math.random = random;
  const context = vm.createContext({ window, THREE, Math: math });
  for(const file of ['lights/SpotLightController.js', 'lights/LightManager.js', 'GameLoop.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8'), context);
  }
  return window;
}

function motionConfig(){
  return {
    type: 'spot', position: { x: 0, y: 5, z: 0 }, target: { x: 10, y: 0, z: 0 },
    targetFrom: { x: -2, y: 0, z: 0 }, targetTo: { x: 2, y: 0, z: 0 }, targetSpeed: 2
  };
}

test('el objetivo recorre ambos extremos en bucle y actualiza la orientación de depuración', function(){
  const { LightManager } = setup();
  const manager = new LightManager(new THREE.Scene(), { lights: [motionConfig()] });
  const spot = manager.lights[0].controller;
  assert.deepEqual(spot.target.position.toArray(), [-2, 0, 0]);
  manager.update(1);
  assert.deepEqual(spot.target.position.toArray(), [0, 0, 0]);
  const debugDirection = new THREE.Vector3(0, 1, 0).applyQuaternion(spot.debugPyramid.quaternion);
  assert.ok(debugDirection.distanceTo(new THREE.Vector3(0, -1, 0)) < 1e-10);
  manager.update(1);
  assert.deepEqual(spot.target.position.toArray(), [2, 0, 0]);
  manager.update(1.5);
  assert.deepEqual(spot.target.position.toArray(), [-1, 0, 0]);
  manager.update(6);
  assert.deepEqual(spot.target.position.toArray(), [1, 0, 0]);
});

test('los focos estáticos, la velocidad cero y los extremos iguales permanecen fijos', function(){
  const { LightManager } = setup();
  const zeroSpeed = { ...motionConfig(), targetSpeed: 0 };
  const samePoint = { ...motionConfig(), targetTo: { x: -2, y: 0, z: 0 } };
  const manager = new LightManager(new THREE.Scene(), {
    lights: [{ type: 'spot', target: { x: 3, y: 1, z: -1 } }, zeroSpeed, samePoint]
  });
  manager.update(10);
  assert.deepEqual(manager.lights.map(function(entry){ return entry.controller.target.position.toArray(); }),
    [[3, 1, -1], [-2, 0, 0], [-2, 0, 0]]);
  manager.applyLevelConfig({ lights: [] });
  manager.update(10);
  assert.equal(manager.lights.length, 0);
});

test('rechaza configuraciones de balanceo incompletas o inválidas', function(){
  const { SpotLightController } = setup();
  for(const config of [
    { targetSpeed: 1 },
    { ...motionConfig(), targetSpeed: -1 },
    { ...motionConfig(), targetSpeed: NaN },
    { ...motionConfig(), targetTo: { x: 1, y: 0 } }
  ]){
    assert.throws(function(){ return new SpotLightController(config); }, /balanceo spot/);
  }
});

test('el parpadeo es opcional, aleatorio y compatible con el balanceo', function(){
  const values = [0, 0.5, 0.75, 0];
  const { LightManager } = setup(function(){ return values.shift(); });
  const manager = new LightManager(new THREE.Scene(), { lights: [
    { ...motionConfig(), intensity: 70, blinking: { minSeg: 2, maxSeg: 6 } },
    { type: 'spot', intensity: 20 }
  ] });
  const spots = manager.lights.map(function(entry){ return entry.controller; });
  manager.update(1.9);
  assert.equal(spots[0].light.intensity, 70);
  manager.update(0.11);
  assert.equal(spots[0].light.intensity, 0);
  assert.ok(Math.abs(spots[0].target.position.x - 1.98) < 1e-10);
  assert.equal(spots[1].light.intensity, 20);
  manager.update(0.05);
  assert.equal(spots[0].light.intensity, 0);
  manager.update(0.05);
  assert.equal(spots[0].light.intensity, 70);
  manager.update(4.9);
  assert.equal(spots[0].light.intensity, 70);
  manager.update(0.11);
  assert.equal(spots[0].light.intensity, 0);
});

test('reconfigurar un foco apagado restaura su intensidad y permite desactivar el parpadeo', function(){
  const { SpotLightController } = setup(function(){ return 0; });
  const spot = new SpotLightController({ intensity: 42, blinking: { minSeg: 1, maxSeg: 1 } });
  spot.update(1);
  assert.equal(spot.light.intensity, 0);
  spot.applyConfig({});
  spot.update(10);
  assert.equal(spot.light.intensity, 42);
  spot.applyConfig({ intensity: 17, blinking: { minSeg: 1, maxSeg: 1 } });
  spot.update(1);
  spot.applyConfig({ intensity: 23 });
  assert.equal(spot.light.intensity, 23);
});

test('rechaza intervalos de parpadeo incompletos o inválidos', function(){
  const { SpotLightController } = setup();
  for(const blinking of [
    true, false, null, {}, { minSeg: 1 }, { maxSeg: 1 },
    { minSeg: -1, maxSeg: 1 }, { minSeg: 2, maxSeg: 1 },
    { minSeg: 0, maxSeg: Infinity }, { minSeg: NaN, maxSeg: 1 },
    { minSeg: '1', maxSeg: 2 }
  ]){
    assert.throws(function(){ return new SpotLightController({ blinking }); }, /blinking/);
  }
});

test('acepta un intervalo fijo de cero segundos', function(){
  const { SpotLightController } = setup(function(){ return 0; });
  const spot = new SpotLightController({ intensity: 10, blinking: { minSeg: 0, maxSeg: 0 } });
  spot.update(0.05);
  assert.equal(spot.light.intensity, 0);
  spot.update(0.05);
  assert.equal(spot.light.intensity, 10);
  spot.update(0.05);
  assert.equal(spot.light.intensity, 0);
});

test('el bucle avanza las luces y las detiene durante la pausa y la carga de nivel', function(){
  const { Game, LightManager } = setup(function(){ return 0; });
  const scene = new THREE.Scene();
  const manager = new LightManager(scene, { lights: [{ ...motionConfig(), blinking: { minSeg: 1, maxSeg: 4 } }] });
  const game = Object.assign(new Game(), {
    lightManager: manager, scene, _last: 0, paused: false, levelLoading: false,
    started: false, debugger: { update: function(){} },
    _updateHud: function(){}, _updateAnimations: function(){}, _updateSmoke: function(){},
    _updatePickupSmokes: function(){}, _scheduleTick: function(){},
    cameraManager: { camera: {} }, renderer: { render: function(){} }
  });
  const target = manager.lights[0].controller.target.position;
  const blink = manager.lights[0].controller.blinkState;
  game._tick(50);
  assert.ok(Math.abs(target.x - (-1.9)) < 1e-10);
  assert.ok(Math.abs(blink.remaining - 0.95) < 1e-10);
  game.paused = true;
  game._tick(100);
  game.paused = false;
  game.levelLoading = true;
  game._tick(150);
  assert.ok(Math.abs(target.x - (-1.9)) < 1e-10);
  assert.ok(Math.abs(blink.remaining - 0.95) < 1e-10);
  game.levelLoading = false;
  game._tick(200);
  assert.ok(Math.abs(target.x - (-1.8)) < 1e-10);
  assert.ok(Math.abs(blink.remaining - 0.9) < 1e-10);
});
