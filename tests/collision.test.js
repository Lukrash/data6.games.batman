const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Collision.js'), 'utf8'),
  context
);
const CollisionCharacteristic = context.window.CollisionCharacteristic;
context.CollisionCharacteristic = CollisionCharacteristic;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Gravity.js'), 'utf8'),
  context
);
const GravityCharacteristic = context.window.GravityCharacteristic;

function referenceBounds(entity, x, y, z, volumes){
  const rotation = entity.instance.rotation || {};
  const euler = new THREE.Euler(
    THREE.MathUtils.degToRad(Number(rotation.x) || 0),
    THREE.MathUtils.degToRad(Number(rotation.y) || 0),
    THREE.MathUtils.degToRad(Number(rotation.z) || 0)
  );
  const yawEuler = new THREE.Euler(0, euler.y, 0);
  const resolve = function(value){
    if(typeof value !== 'string' || value.indexOf('instance.') !== 0) return Number(value) || 0;
    return Number(entity.instance[value.slice(9)]) || 0;
  };
  const rotatedBounds = function(center, width, height, depth){
    const half = { x:width / 2, y:height / 2, z:depth / 2 };
    const minimum = new THREE.Vector3(Infinity, Infinity, Infinity);
    const maximum = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    for(const xSign of [-1, 1]) for(const ySign of [-1, 1]) for(const zSign of [-1, 1]){
      const corner = new THREE.Vector3(
        center.x + xSign * half.x,
        center.y + ySign * half.y,
        center.z + zSign * half.z
      ).applyEuler(euler);
      minimum.min(corner);
      maximum.max(corner);
    }
    return {
      minX:x + minimum.x, maxX:x + maximum.x,
      minY:y + minimum.y, maxY:y + maximum.y,
      minZ:z + minimum.z, maxZ:z + maximum.z
    };
  };
  const bounds = [];
  for(const volume of volumes){
    const box = volume.boundingBox || volume.box;
    const offset = (box && box.offset) || volume.offset || {};
    if(box){
      const width = resolve(box.width);
      const height = resolve(box.height);
      const depth = resolve(box.depth);
      bounds.push(rotatedBounds(
        new THREE.Vector3(offset.x || 0, (offset.y || 0) + height / 2, offset.z || 0),
        width, height, depth
      ));
    } else if(volume.cylinder){
      const cylinder = volume.cylinder;
      const radius = resolve(cylinder.radius);
      const height = resolve(cylinder.height);
      const cylinderOffset = cylinder.offset || {};
      const center = new THREE.Vector3(cylinderOffset.x || 0, 0, cylinderOffset.z || 0).applyEuler(yawEuler);
      const centerX = x + center.x;
      const centerZ = z + center.z;
      const minY = y + (cylinderOffset.y || 0);
      bounds.push({
        shape:'cylinder', radius:radius, centerX:centerX, centerZ:centerZ,
        minX:centerX - radius, maxX:centerX + radius,
        minY:minY, maxY:minY + height,
        minZ:centerZ - radius, maxZ:centerZ + radius
      });
    } else if(volume.radius){
      const radius = resolve(volume.radius);
      bounds.push(rotatedBounds(
        new THREE.Vector3(offset.x || 0, (offset.y || 0) + radius, offset.z || 0),
        radius * 2, radius * 2, radius * 2
      ));
    }
  }
  return bounds;
}

test('los límites de colisión mantienen la geometría original con rotaciones y volúmenes variados', function(){
  const volumes = [
    { boundingBox: { width:1, height:2, depth:0.5, offset:{ x:0.2, y:-0.1, z:0.3 } } },
    { boundingBox: { width:'instance.width', height:'instance.height', depth:'instance.depth' } },
    { cylinder: { radius:0.6, height:2, offset:{ x:0.2, y:0.1, z:-0.3 } } },
    { radius:0.7, offset:{ x:-0.2, y:0.1, z:0.4 } }
  ];
  const rotations = [
    { x:0, y:0, z:0 },
    { x:90, y:0, z:0 },
    { x:0, y:90, z:0 },
    { x:0, y:0, z:180 },
    { x:35, y:-125, z:72 },
    { x:-270, y:360, z:-45 }
  ];
  const instance = { width:1.3, height:2.1, depth:0.7, rotation:rotations[0] };
  const entity = { instance:instance };
  const collision = new CollisionCharacteristic(volumes);
  for(const rotation of rotations){
    instance.rotation = rotation;
    const actual = collision.getBoundsAt(entity, 1.25, -0.5, 3.75);
    const expected = referenceBounds(entity, 1.25, -0.5, 3.75, volumes);
    assert.equal(actual.length, expected.length);
    for(let index = 0; index < actual.length; index += 1){
      for(const key of Object.keys(expected[index])){
        if(typeof expected[index][key] === 'number'){
          assert.ok(Math.abs(actual[index][key] - expected[index][key]) < 1e-9, `${key} mismatch for rotation ${JSON.stringify(rotation)}`);
        } else {
          assert.equal(actual[index][key], expected[index][key]);
        }
      }
    }
  }
});

test('el jugador colisiona con cualquiera de los bounding boxes de una entidad', function(){
  const player = {
    instance:{ rotation:{} },
    group:{ position:{ x:0, y:0, z:0 } },
    stored:false,
    collision:true,
    characteristics:{
      collision:new CollisionCharacteristic([{ boundingBox:{ width:1, height:2, depth:1 } }]),
      navigation:true
    },
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getCollisionBoundsAt:function(x, y, z){ return this.characteristics.collision.getBoundsAt(this, x, y, z); }
  };
  const obstacle = {
    instance:{ rotation:{} },
    group:{ position:{ x:2, y:0, z:0 } },
    stored:false,
    collision:true,
    characteristics:{
      collision:new CollisionCharacteristic([
        { boundingBox:{ width:1, height:2, depth:1, offset:{ x:-2 } } },
        { boundingBox:{ width:1, height:2, depth:1 } }
      ])
    },
    has:function(name){ return !!this.characteristics[name]; },
    getCollisionBoundsAt:function(x, y, z){ return this.characteristics.collision.getBoundsAt(this, x, y, z); }
  };
  const game = { entities:[player, obstacle], controlledEntity:player };
  context.PortalCharacteristic = { checkEntry:function(){ return false; } };

  assert.equal(player.characteristics.collision.collidesAt(game, player, 0.5, 0), true);
  assert.equal(game._collisionContacts.has(obstacle), true);
});

test('el jugador permanece apoyado en el suelo sin acumular error de coma flotante', function(){
  const player = {
    instance:{ x:0.5, y:1, z:0.5 },
    group:{ position:{ x:0.5, y:1, z:0.5 } },
    collision:true,
    stored:false,
    velocityY:0,
    isGrounded:true,
    characteristics:{
      movement:{},
      collision:new CollisionCharacteristic([{ boundingBox:{ width:0.85, height:1.95, depth:0.85 } }]),
      gravity:new GravityCharacteristic({ acceleration:15 })
    },
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getCollisionBoundsAt:function(x,y,z){ return this.characteristics.collision.getBoundsAt(this,x,y,z); }
  };
  const floor = {
    instance:{ type:'CaveTile', x:0, y:0, z:0, rotation:{ x:0, y:90, z:0 } },
    group:{ position:{ x:0, y:0, z:0 } },
    collision:true,
    stored:false,
    characteristics:{ collision:new CollisionCharacteristic([{ boundingBox:{ width:1, height:0.5, depth:1 } }]) },
    has:function(){ return false; },
    getCollisionBoundsAt:function(x,y,z){ return this.characteristics.collision.getBoundsAt(this,x,y,z); }
  };
  const game = { entities:[player,floor] };
  let landed = false;
  for(let frame = 0; frame < 240; frame += 1){
    const position = player.group.position;
    const groundY = GravityCharacteristic.getGroundY(game,player,1/60,position.x,position.z);
    GravityCharacteristic.prototype.update.call(player.characteristics.gravity,player,1/60,groundY);
    if(player.isGrounded){
      landed = true;
      assert.equal(position.y,0.5);
    }
  }
  assert.equal(landed,true);
  assert.equal(player.group.position.y,0.5);
  assert.equal(player.velocityY,0);
});

test('una diferencia minima entre superficies no rompe el aterrizaje del jugador', function(){
  const gravity = new GravityCharacteristic({ acceleration:15 });
  const player = {
    group:{ position:{ x:0, y:1.0000000000000353, z:0 } },
    stored:false,
    collision:true,
    has:function(){ return false; },
    getCollisionBoundsAt:function(x, y, z){
      return [{ minX:x - 0.4, maxX:x + 0.4, minY:y, maxY:y + 2, minZ:z - 0.4, maxZ:z + 0.4 }];
    }
  };
  const platform = {
    group:{ position:{ x:0, y:0.0000000000000356, z:0 } },
    stored:false,
    collision:true,
    getCollisionBoundsAt:function(x, y, z){
      return [{ minX:x - 1, maxX:x + 1, minY:y, maxY:y + 1, minZ:z - 1, maxZ:z + 1 }];
    },
    has:function(){ return false; }
  };
  const game = { entities:[player, platform] };

  assert.equal(
    gravity.getLandingHeight(game, player, 0, 0, 1.0000000000000353, 0.9999),
    1.0000000000000355
  );
});

test('todas las entidades con gravedad calculan aterrizaje sobre superficies estáticas', function(){
  const gravity = new GravityCharacteristic({ acceleration:15 });
  let boundCalls = 0;
  const floor = {
    group:{ position:{ x:0, y:0, z:0 } },
    collision:true,
    stored:false,
    has:function(){ return false; },
    getCollisionBoundsAt:function(){
      boundCalls += 1;
      return [{ minX:-1, maxX:1, minY:0, maxY:0.5, minZ:-1, maxZ:1 }];
    }
  };
  function fallingEntity(type, canMove){
    return {
      definition:{ type:type },
      group:{ position:{ x:0, y:1, z:0 } },
      velocityY:-2,
      isGrounded:true,
      stored:false,
      alive:true,
      has:function(name){ return name === 'gravity' || name === 'movement' && canMove; },
      getCharacteristic:function(name){ return name === 'gravity' ? gravity : null; },
      getCollisionBoundsAt:function(x,y,z){
        return [{ minX:x - 0.4, maxX:x + 0.4, minY:y, maxY:y + 1, minZ:z - 0.4, maxZ:z + 0.4 }];
      }
    };
  }
  for(const type of ['player', 'enemy']){
    const entity = fallingEntity(type, true);
    const game = { entities:[entity,floor] };
    assert.equal(gravity.getLandingHeight(game,entity,0,0,1,0.4),0.5);
    assert.equal(gravity.getLandingHeight(game,entity,0,0,0.4,0.4),null);
    assert.equal(gravity.getLandingHeight(game,entity,3,0,1,0.4),null);
  }
  const stationary = fallingEntity('item', false);
  const callsBefore = boundCalls;
  assert.equal(gravity.getLandingHeight({ entities:[stationary,floor] },stationary,0,0,1,0.4),0.5);
  assert.equal(GravityCharacteristic.getGroundY({ entities:[stationary,floor] },stationary,0.3,0,0),0.5);
  assert.ok(boundCalls > callsBefore);

  GravityCharacteristic.updateAll({ entities:[stationary,floor] }, 0.1);
  assert.ok(stationary.group.position.y < 1);
  assert.ok(stationary.velocityY < -2);
  assert.equal(stationary.isGrounded, false);
});
