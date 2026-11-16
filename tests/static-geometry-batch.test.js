const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'StaticGeometryBatch.js'), 'utf8'), context);
const StaticGeometryBatch = context.window.StaticGeometryBatch;

function makeEntity(definition, x, rotation, extra){
  const group = new THREE.Group();
  group.position.set(x, 0, 0);
  const model = new THREE.Group();
  model.rotation.y = rotation;
  const geometry = new THREE.BoxGeometry(1, 0.5, 1);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshToonMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const outline = new THREE.Mesh(geometry.clone(), new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  model.add(mesh, outline);
  group.add(model);
  const characteristics = Object.assign({ view3d: {}, collision: {} }, extra);
  return { definition, group, characteristics, stored:false, has: function(name){ return !!this.characteristics[name]; } };
}

test('agrupa superficies estáticas conservando transformaciones, sombras y contornos', function(){
  const definition = { type:'tile', visual:{ shape:'model' } };
  const scene = new THREE.Scene();
  const first = makeEntity(definition, -1, 0);
  const second = makeEntity(definition, 2, Math.PI / 2);
  scene.add(first.group, second.group);
  scene.updateMatrixWorld(true);
  const expected = second.group.children[0].children[0].matrixWorld.clone();
  const batcher = new StaticGeometryBatch(scene);
  batcher.build([first, second]);
  assert.equal(batcher.batches.length, 2);
  assert.equal(batcher.batches[0].count, 2);
  assert.equal(batcher.batches[0].castShadow, true);
  assert.equal(batcher.batches[0].receiveShadow, true);
  assert.equal(batcher.batches[1].castShadow, false);
  const matrix = new THREE.Matrix4();
  batcher.batches[0].getMatrixAt(1, matrix);
  assert.ok(matrix.elements.every(function(value, i){ return Math.abs(value - expected.elements[i]) < 1e-6; }));
  assert.equal(first.group.children[0].children[0].visible, false);
  const geometry = batcher.batches[0].geometry;
  let geometryDisposed = false;
  geometry.addEventListener('dispose', function(){ geometryDisposed = true; });
  batcher.clear();
  assert.equal(first.group.children[0].children[0].visible, true);
  assert.equal(scene.children.length, 2);
  assert.equal(geometryDisposed, false);
  batcher.build([first, second]);
  assert.equal(batcher.batches.length, 2);
  batcher.clear();
});

test('excluye entidades dinámicas y geometrías incompatibles sin ocultarlas', function(){
  const definition = { type:'wall', visual:{ shape:'model' } };
  const scene = new THREE.Scene();
  const first = makeEntity(definition, 0, 0);
  const moving = makeEntity(definition, 1, 0, { movement:{} });
  const different = makeEntity(definition, 2, 0);
  different.group.children[0].children[0].geometry.attributes.position.setX(0, 99);
  scene.add(first.group, moving.group, different.group);
  const batcher = new StaticGeometryBatch(scene);
  batcher.build([first, moving, different]);
  assert.equal(batcher.batches.length, 0);
  for(const entity of [first, moving, different]) assert.equal(entity.group.children[0].children[0].visible, true);
});

test('mantiene las entidades DisappearTrap fuera de las mallas estáticas agrupadas', function(){
  const definition = { type:'tile', visual:{ shape:'model' } };
  const scene = new THREE.Scene();
  const first = makeEntity(definition, 0, 0);
  const trap = makeEntity(definition, 1, 0);
  const third = makeEntity(definition, 2, 0);
  trap.characteristics.disappearTraps = {};
  scene.add(first.group, trap.group, third.group);

  const batcher = new StaticGeometryBatch(scene);
  batcher.build([first, trap, third]);

  assert.equal(batcher.batches.length, 2);
  assert.equal(batcher.batches[0].count, 2);
  assert.equal(trap.group.children[0].children[0].visible, true);
});

test('no mezcla materiales con texturas distintas ni entidades fuera de la escena', function(){
  const definition = { type:'tile', visual:{ shape:'model' } };
  const scene = new THREE.Scene();
  const first = makeEntity(definition, 0, 0);
  const different = makeEntity(definition, 1, 0);
  const detached = makeEntity(definition, 2, 0);
  first.group.children[0].children[0].material.map = new THREE.Texture({ src:'first.png' });
  different.group.children[0].children[0].material.map = new THREE.Texture({ src:'other.png' });
  scene.add(first.group, different.group);
  const batcher = new StaticGeometryBatch(scene);
  batcher.build([first, different, detached]);
  assert.equal(batcher.batches.length, 0);
  assert.equal(first.group.children[0].children[0].visible, true);
  assert.equal(detached.group.children[0].children[0].visible, true);
});
