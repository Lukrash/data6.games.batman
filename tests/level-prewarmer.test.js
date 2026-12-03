const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

function fixture(){
  const callbacks = new Map();
  let nextId = 0;
  const window = {
    requestIdleCallback: function(callback){ const id = ++nextId; callbacks.set(id, callback); return id; },
    cancelIdleCallback: function(id){ callbacks.delete(id); }
  };
  const context = vm.createContext({ window, THREE, console });
  context.LightManager = function(){
    this.togglePointLights = function(){};
    this.applyLevelConfig = function(){};
  };
  for(const file of ['StaticGeometryBatch.js', 'LevelPrewarmer.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8'), context);
    Object.assign(context, window);
  }
  const originalTarget = {};
  const calls = [];
  const renderer = {
    target:originalTarget,
    shadowMap:{ enabled:true },
    getContext:function(){ return { getExtension:function(){ return {}; } }; },
    compileAsync:function(object, camera, scene){
      calls.push(['compile', object, scene]);
      return Promise.resolve();
    },
    getRenderTarget:function(){ return this.target; },
    getActiveCubeFace:function(){ return 2; },
    getActiveMipmapLevel:function(){ return 1; },
    setRenderTarget:function(target, face, mip){ this.target = target; calls.push(['target', target, face, mip]); },
    render:function(scene){
      calls.push(['render', scene.children[0], this.target, this.shadowMap.enabled]);
    },
    initTexture:function(texture){ calls.push(['texture', texture]); }
  };
  const game = { renderer, cameraManager:{ camera:new THREE.PerspectiveCamera() }, lightManager:{ pointLightsEnabled:true } };
  const material = new THREE.MeshBasicMaterial({ map:new THREE.Texture() });
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  group.add(mesh);
  const entity = { group, definition:{ type:'dynamic' }, characteristics:{}, stored:false, has:function(){ return false; } };
  const warmer = new window.LevelPrewarmer(game);
  return {
    warmer, renderer, entity, material, mesh, calls, callbacks, originalTarget, window,
    step: async function(time){
      const entry = callbacks.entries().next().value;
      assert.ok(entry, 'se esperaba una tarea pendiente en tiempo libre');
      callbacks.delete(entry[0]);
      entry[1]({ timeRemaining:function(){ return time === undefined ? 10 : time; } });
      await new Promise(setImmediate);
    }
  };
}

test('prepara shaders, geometría y textura en turnos libres sin alterar la escena o el renderizador', async function(){
  const f = fixture();
  let finished = false;
  const result = f.warmer.prepare('B', { lights:[] }, [f.entity]).then(function(){ finished = true; });
  await f.step(1);
  assert.equal(f.calls.length, 0);
  await f.step();
  assert.equal(f.entity.group.parent, null);
  assert.equal(f.calls.length, 0);
  await f.step();
  assert.equal(f.calls.filter(function(call){ return call[0] === 'compile'; }).length, 1);
  await f.step();
  const render = f.calls.find(function(call){ return call[0] === 'render'; });
  assert.ok(render);
  assert.notEqual(render[2], f.originalTarget);
  assert.equal(render[3], false);
  assert.equal(f.renderer.target, f.originalTarget);
  assert.equal(f.renderer.shadowMap.enabled, true);
  assert.equal(f.mesh.material, f.material);
  assert.equal(finished, false);
  await f.step();
  await result;
  assert.equal(f.calls.filter(function(call){ return call[0] === 'texture'; }).length, 1);
  assert.equal(f.entity.group.parent, null);
});

test('cancelar durante la compilación retrasa la liberación y no ejecuta más trabajo gráfico', async function(){
  const f = fixture();
  let finishCompile;
  f.renderer.compileAsync = function(){ return new Promise(function(resolve){ finishCompile = resolve; }); };
  const result = f.warmer.prepare('B', { lights:[] }, [f.entity]);
  await f.step();
  await f.step();
  let safe = false;
  f.warmer.whenSafeToDispose(f.entity).then(function(){ safe = true; });
  f.warmer.cancel('B');
  await new Promise(setImmediate);
  assert.equal(safe, false);
  finishCompile();
  await result;
  await new Promise(setImmediate);
  assert.equal(safe, true);
  assert.equal(f.callbacks.size, 0);
  assert.equal(f.calls.length, 0);
});

test('cancelar una precarga en cola no espera a otra compilación pendiente', async function(){
  const f = fixture();
  let finishCompile;
  f.renderer.compileAsync = function(){ return new Promise(function(resolve){ finishCompile = resolve; }); };
  const first = f.warmer.prepare('B', { lights:[] }, [f.entity]);
  await f.step();
  await f.step();
  const other = { group:new THREE.Group(), definition:{ type:'dynamic' }, characteristics:{}, has:function(){ return false; } };
  const second = f.warmer.prepare('C', { lights:[] }, [other]);
  f.warmer.cancel('C');
  await second;
  await f.warmer.whenSafeToDispose(other);
  f.warmer.cancel('B');
  finishCompile();
  await first;
  assert.equal(f.callbacks.size, 0);
});

test('un fallo de preparación restaura el renderizador y libera la cola', async function(){
  const f = fixture();
  f.renderer.render = function(){ throw new Error('fallo de GPU'); };
  const result = f.warmer.prepare('B', { lights:[] }, [f.entity]);
  const rejected = assert.rejects(result, /fallo de GPU/);
  await f.step();
  await f.step();
  await f.step();
  await rejected;
  await f.warmer.whenSafeToDispose(f.entity);
  assert.equal(f.renderer.target, f.originalTarget);
  assert.equal(f.renderer.shadowMap.enabled, true);
  assert.equal(f.entity.group.parent, null);
});

test('sin tiempo libre disponible no se prepara la GPU y se advierte', async function(){
  const f = fixture();
  delete f.window.requestIdleCallback;
  const originalWarn = console.warn;
  const warnings = [];
  console.warn = function(message){ warnings.push(message); };
  try {
    await f.warmer.prepare('B', { lights:[] }, [f.entity]);
    assert.equal(f.calls.length, 0);
    assert.match(warnings[0], /requestIdleCallback/);
  } finally {
    console.warn = originalWarn;
  }
});
