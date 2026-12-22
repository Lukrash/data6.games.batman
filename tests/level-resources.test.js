const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE, console });
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
for(const name of ['Ambient', 'Hemisphere', 'Point', 'Spot', 'Directional']) load('src/lights/' + name + 'LightController.js');
load('src/lights/LightManager.js');
load('src/Debug.js');

test('cada portal de los niveles tiene una luz point blanca detras y no hay otras', function(){
  const directions = {
    Oeste: { axis:'x', other:'z', offset:-0.25 },
    Este: { axis:'x', other:'z', offset:0.25 },
    Norte: { axis:'z', other:'x', offset:-0.25 },
    Sur: { axis:'z', other:'x', offset:0.25 }
  };
  const levelsDir = path.join(__dirname, '..', 'Levels');
  for(const file of fs.readdirSync(levelsDir).filter(function(name){ return name.endsWith('.js'); })){
    const levelContext = vm.createContext({ window:{} });
    vm.runInContext(fs.readFileSync(path.join(levelsDir, file), 'utf8'), levelContext, { filename:file });
    const level = levelContext.window.Levels[path.basename(file, '.js')];
    const portals = level.entities.filter(function(entity){ return entity.type === 'Portal'; });
    const points = level.lights.filter(function(light){ return light.type === 'point'; });
    assert.equal(points.length, portals.length, file);
    for(const portal of portals){
      const direction = directions[portal.name.split('_')[1]];
      assert.ok(direction, file + ': ' + portal.name);
      const matches = points.filter(function(light){
        return Math.abs(light.position[direction.axis] - portal[direction.axis] - direction.offset) < 1e-9 &&
          light.position[direction.other] === portal[direction.other];
      });
      assert.equal(matches.length, 1, file + ': ' + portal.name);
      const light = matches[0];
      assert.ok(light.position.y > portal.y + portal.height / 2, file + ': ' + portal.name);
      assert.equal(light.color.r, 255);
      assert.equal(light.color.g, 255);
      assert.equal(light.color.b, 255);
    }
  }
});

test('al cambiar de nivel se liberan sombras y ayudas de las luces anteriores', function(){
  const scene = new THREE.Scene();
  const manager = new context.window.LightManager(scene, {
    lights: [{ type:'ambient' }, { type:'point' }, { type:'directional' }, { type:'spot' }]
  });
  const old = manager.lights.map(function(entry){ return entry.controller; });
  const counts = { shadow:0, geometry:0, material:0 };
  for(const controller of old){
    if(controller.light.shadow){
      const target = new THREE.WebGLRenderTarget(8, 8);
      target.addEventListener('dispose', function(){ counts.shadow += 1; });
      controller.light.shadow.map = target;
    }
    const helper = controller.debugSphere || controller.debugCube || controller.debugPyramid;
    if(helper){
      helper.geometry.addEventListener('dispose', function(){ counts.geometry += 1; });
      helper.material.addEventListener('dispose', function(){ counts.material += 1; });
    }
  }
  manager.applyLevelConfig({ lights:[{ type:'ambient' }] });
  assert.deepEqual(counts, { shadow:3, geometry:3, material:3 });
  for(const controller of old){
    assert.equal(controller.light.parent, null);
    if(controller.target) assert.equal(controller.target.parent, null);
  }
  assert.equal(manager.lights.length, 1);
  assert.equal(scene.children.length, 1);
});

test('el interruptor de luces point no altera otros tipos y conserva el estado entre niveles', function(){
  const scene = new THREE.Scene();
  const manager = new context.window.LightManager(scene, {
    lights: [{ type:'point' }, { type:'ambient', intensity:0.4 }, { type:'directional', intensity:0.6 }]
  });
  const point = manager.lights.find(function(entry){ return entry.config.type === 'point'; }).controller.light;
  const ambient = manager.lights.find(function(entry){ return entry.config.type === 'ambient'; }).controller.light;
  const directional = manager.lights.find(function(entry){ return entry.config.type === 'directional'; }).controller.light;

  assert.equal(point.visible, true);
  assert.equal(ambient.intensity, 0.4);
  assert.equal(manager.togglePointLights(), false);
  assert.equal(point.visible, false);
  assert.equal(ambient.intensity, 1);
  assert.equal(directional.intensity, 0.6);

  manager.applyLevelConfig({ lights:[{ type:'point' }, { type:'ambient', intensity:0.35 }, { type:'directional', intensity:0.8 }] });
  assert.equal(manager.lights.find(function(entry){ return entry.config.type === 'point'; }).controller.light.visible, false);
  const nextAmbient = manager.lights.find(function(entry){ return entry.config.type === 'ambient'; }).controller.light;
  const nextDirectional = manager.lights.find(function(entry){ return entry.config.type === 'directional'; }).controller.light;
  assert.equal(nextAmbient.intensity, 1);
  assert.equal(nextDirectional.intensity, 0.8);
  assert.equal(manager.togglePointLights(), true);
  assert.equal(manager.lights.find(function(entry){ return entry.config.type === 'point'; }).controller.light.visible, true);
  assert.equal(nextAmbient.intensity, 0.35);
  assert.equal(nextDirectional.intensity, 0.8);
});

test('al salir del nivel se liberan las ayudas de colisión, también las cilíndricas', function(){
  const scene = new THREE.Scene();
  const debug = Object.create(context.window.Debug.prototype);
  debug.game = { scene:scene };
  const box = new THREE.Box3Helper(new THREE.Box3());
  const cylinder = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
  const door = new THREE.Group();
  door.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  debug.bounds = [{ helper:box }, { helper:cylinder }];
  debug.trapTriggerBounds = [];
  debug.doorHelpers = [door];
  scene.add(box, cylinder, door);
  let disposed = 0;
  for(const item of [box, cylinder, door.children[0]]){
    item.geometry.addEventListener('dispose', function(){ disposed += 1; });
    item.material.addEventListener('dispose', function(){ disposed += 1; });
  }
  debug.clearLevel();
  assert.equal(disposed, 6);
  assert.equal(scene.children.length, 0);
  assert.equal(debug.bounds.length, 0);
  assert.equal(debug.trapTriggerBounds.length, 0);
  assert.equal(debug.doorHelpers.length, 0);
});

test('el modo debug dibuja y actualiza cajas de activación rojas de ambas trampas', function(){
  const scene = new THREE.Scene();
  const triggerBound = function(x){
    return { minX:x - 1, maxX:x + 1, minY:0, maxY:1, minZ:-1, maxZ:1 };
  };
  const traps = ['disappearTraps', 'repulsionTrap'].map(function(name){
    return {
      collision:true,
      stored:false,
      group:new THREE.Group(),
      has:function(characteristic){ return characteristic === name; },
      getCharacteristic:function(){
        return {
          triggerCollision:{},
          getTriggerBoundsAt:function(entity, x){ return [triggerBound(x)]; }
        };
      },
      getCollisionBoundsAt:function(x){ return [triggerBound(x)]; }
    };
  });
  const debug = Object.create(context.window.Debug.prototype);
  debug.game = { scene:scene, entities:traps };
  debug.axisSize = 16;
  debug.enabled = true;
  debug.bounds = [];
  debug.trapTriggerBounds = [];
  debug.axes = { position:{ set:function(){} } };
  debug.axisLabels = [0, 1, 2].map(function(){ return { position:{ set:function(){} } }; });
  debug.initializeLevel();

  assert.equal(debug.trapTriggerBounds.length, 2);
  for(const entry of debug.trapTriggerBounds){
    const fill = entry.helper.children.find(function(child){ return child.isMesh; });
    const edges = entry.helper.children.find(function(child){ return child.isLineSegments; });
    assert.equal(entry.helper.visible, true);
    assert.equal(fill.material.color.getHex(), 0xff0000);
    assert.equal(fill.material.transparent, true);
    assert.ok(edges);
    assert.equal(edges.material.color.getHex(), 0x990000);
  }

  traps[1].group.position.x = 2;
  debug.mode = 1;
  debug.overlay = {};
  debug.frameCount = 0;
  debug.lastUpdate = 0;
  debug.update(100);
  assert.equal(debug.trapTriggerBounds[1].helper.position.x, 2);

  debug.doorHelpers = [];
  debug.clearLevel();
  assert.equal(scene.children.length, 0);
});

test('el contador Polys muestra los triángulos del nivel sin duplicar contornos ni instancias agrupadas', function(){
  const debug = Object.create(context.window.Debug.prototype);
  const indexed = new THREE.BoxGeometry();
  const nonIndexed = new THREE.BufferGeometry();
  nonIndexed.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, 1,0,0, 0,1,0], 3));
  const first = new THREE.Group();
  const second = new THREE.Group();
  const mesh = new THREE.Mesh(indexed, new THREE.MeshBasicMaterial());
  const outline = new THREE.Mesh(indexed.clone(), new THREE.MeshBasicMaterial());
  outline.userData.isOutline = true;
  mesh.visible = false;
  first.add(mesh, outline);
  second.visible = false;
  second.add(new THREE.Mesh(nonIndexed, new THREE.MeshBasicMaterial()));
  debug.game = {
    entities: [{ group:first }, { group:second, stored:true }],
    level: { name:'Test' }
  };
  debug.mode = 1;
  debug.enabled = false;
  debug.overlay = { textContent:'' };
  debug.frameCount = 0;
  debug.lastUpdate = 0;
  debug.update(250);
  assert.equal(debug.overlay.textContent, 'FPS: 4 [Test]\nPolys: 13');
  debug.game.entities = [{ group:second }];
  debug.game.level.name = 'Next';
  debug.update(500);
  assert.equal(debug.overlay.textContent, 'FPS: 4 [Next]\nPolys: 1');
  debug.game.currentLevelName = 'Current';
  debug.update(750);
  assert.equal(debug.overlay.textContent, 'FPS: 4 [Current]\nPolys: 1');
});

test('el Debug completo muestra los estados de los niveles precargados', function(){
  const debug = Object.create(context.window.Debug.prototype);
  debug.game = {
    entities: [],
    level: { name:'Test' },
    lightManager: { getDebugText:function(){ return ''; } },
    cameraManager: { getDebugDistance:function(){ return 1; } },
    levelManager: { preloadStatuses:new Map([
      ['A', { status:'loading...' }], ['B', { status:'OK' }], ['C', { status:'KO' }]
    ]) }
  };
  debug.mode = 2;
  debug.enabled = true;
  debug.bounds = [];
  debug.trapTriggerBounds = [];
  debug.overlay = { textContent:'' };
  debug.frameCount = 0;
  debug.lastUpdate = 0;
  debug.update(250);
  assert.match(debug.overlay.textContent, /\nPreloaded levels:\nA: loading\.\.\.\nB: OK\nC: KO$/);
  debug.game.levelManager.preloadStatuses.clear();
  debug.update(500);
  assert.doesNotMatch(debug.overlay.textContent, /Preloaded levels/);
});
