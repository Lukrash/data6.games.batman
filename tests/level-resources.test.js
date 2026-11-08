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

test('al salir del nivel se liberan las ayudas de colisión, también las cilíndricas', function(){
  const scene = new THREE.Scene();
  const debug = Object.create(context.window.Debug.prototype);
  debug.game = { scene:scene };
  const box = new THREE.Box3Helper(new THREE.Box3());
  const cylinder = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial());
  const door = new THREE.Group();
  door.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()));
  debug.bounds = [{ helper:box }, { helper:cylinder }];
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
  assert.equal(debug.doorHelpers.length, 0);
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
});
