const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window: {}, THREE });
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Collision.js'), 'utf8'),
  context
);
const CollisionCharacteristic = context.window.CollisionCharacteristic;
context.CollisionCharacteristic = CollisionCharacteristic;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Portal.js'), 'utf8'),
  context
);
context.PortalCharacteristic = context.window.PortalCharacteristic;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Gravity.js'), 'utf8'),
  context
);
const GravityCharacteristic = context.window.GravityCharacteristic;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'FXSound.js'), 'utf8'),
  context
);
const FXSoundCharacteristic = context.window.FXSoundCharacteristic;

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

test('la gravedad calcula aterrizaje incluso sin movimiento', function(){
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
      has:function(name){ return name === 'movement' && canMove; },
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
  assert.equal(gravity.getLandingHeight({ entities:[stationary,floor] },stationary,0,0,1,0.4),0.5);
  assert.equal(GravityCharacteristic.getGroundY({ entities:[stationary,floor] },stationary,0.3,0,0),0.5);
  assert.ok(boundCalls > 0);
});

test('la actualización global aplica gravedad a una entidad pasiva', function(){
  const gravity = new GravityCharacteristic({ acceleration:10 });
  const entity = {
    group:{ position:{ x:0, y:2, z:0 } },
    velocityY:0,
    isGrounded:true,
    stored:false,
    has:function(name){ return name === 'gravity'; },
    getPosition:function(){ return this.group.position; },
    getCharacteristic:function(name){ return name === 'gravity' ? gravity : null; },
    getCollisionBoundsAt:function(){ return null; }
  };
  GravityCharacteristic.updateAll({ entities:[entity] }, 0.1);
  assert.equal(entity.velocityY,-1);
  assert.equal(entity.group.position.y,1.9);
  assert.equal(entity.isGrounded,false);
});

test('la gravedad activa portales tanto al caer como al subir', function(){
  for(const velocityY of [-1, 2]){
    const gravity = new GravityCharacteristic({ acceleration:10 });
    const portal = {
      group:{ position:{ x:0, y:velocityY < 0 ? 0.75 : 0.5, z:0 } },
      collision:true,
      stored:false,
      has:function(name){ return name === 'portal'; },
      getCharacteristic:function(){
        return new context.window.PortalCharacteristic({ level:'Target', coordY:4 });
      },
      getCollisionBoundsAt:function(x,y,z){
        return [{ minX:x - 1, maxX:x + 1, minY:y, maxY:y + 0.25, minZ:z - 1, maxZ:z + 1 }];
      }
    };
    const player = {
      group:{ position:{ x:0.25, y:velocityY < 0 ? 1 : 0, z:-0.25 }, rotation:{ y:0 } },
      instance:{ rotation:{ y:0 } },
      collision:true,
      stored:false,
      velocityY:velocityY,
      alive:true,
      has:function(name){ return name === 'gravity' || name === 'navigation'; },
      getPosition:function(){ return this.group.position; },
      getCharacteristic:function(name){ return name === 'gravity' ? gravity : null; },
      getCollisionBoundsAt:function(x,y,z){
        return [{ minX:x - 0.4, maxX:x + 0.4, minY:y, maxY:y + 1, minZ:z - 0.4, maxZ:z + 0.4 }];
      }
    };
    let loadArgs;
    const game = {
      entities:[player, portal],
      controlledEntity:player,
      levelManager:{ getLevel:function(){ return { entities:[] }; } },
      loadLevel:function(){ loadArgs = Array.from(arguments); }
    };

    GravityCharacteristic.updateAll(game, 0.1);

    assert.equal(game._suppressRepeatedJump === true, velocityY < 0);
    assert.deepEqual(JSON.parse(JSON.stringify(loadArgs)), [
      'Target',
      { x:0.25, y:4, z:-0.25 },
      { x:0, z:1 },
      { keepLives:true }
    ]);
  }
});

test('gravedad usa aceleraciones independientes al subir y al caer', function(){
  const gravity = new GravityCharacteristic({ accelerationUp:10, accelerationDown:4 });
  const entity = { group:{ position:{ y:0 } }, velocityY:5, isGrounded:false };
  gravity.update(entity, 0.1, null);
  assert.equal(entity.velocityY,4);
  assert.equal(entity.group.position.y,0.4);
  entity.velocityY = -1;
  gravity.update(entity, 0.5, null);
  assert.equal(entity.velocityY,-3);
  assert.equal(entity.group.position.y,-1.1);
  entity.velocityY = 0;
  gravity.update(entity, 0.5, null);
  assert.equal(entity.velocityY,-2);
  assert.throws(function(){ return new GravityCharacteristic({ accelerationDown: 0 }); }, /aceleraciones/);
});

test('la predicción de suelo y techo usa la misma aceleración que el movimiento', function(){
  const gravity = new GravityCharacteristic({ accelerationUp:10, accelerationDown:2 });
  const entity = {
    group:{ position:{ x:0, y:1, z:0 } },
    velocityY:-1,
    collision:true,
    has:function(){ return false; },
    getCharacteristic:function(name){ return name === 'gravity' ? gravity : null; },
    getCollisionBoundsAt:function(x,y,z){
      return [{ minX:x - 0.4, maxX:x + 0.4, minY:y, maxY:y + 1, minZ:z - 0.4, maxZ:z + 0.4 }];
    }
  };
  const obstacle = {
    group:{ position:{ x:0, y:0, z:0 } },
    collision:true,
    has:function(){ return false; },
    getCollisionBoundsAt:function(){ return [{ minX:-1, maxX:1, minY:0, maxY:0.5, minZ:-1, maxZ:1 }]; }
  };
  const game = { entities:[entity, obstacle] };
  assert.equal(GravityCharacteristic.getGroundY(game, entity, 0.3, 0, 0), null);
  gravity.update(entity, 0.3, null);
  assert.ok(Math.abs(entity.group.position.y - 0.52) < 1e-9);

  entity.group.position.y = 0;
  entity.velocityY = 2;
  obstacle.getCollisionBoundsAt = function(){
    return [{ minX:-1, maxX:1, minY:1.15, maxY:2, minZ:-1, maxZ:1 }];
  };
  GravityCharacteristic.applyCeiling(game, entity, 0.1, 0, 0);
  assert.equal(entity.velocityY,2);
  gravity.update(entity, 0.1, null);
  assert.equal(entity.group.position.y,0.1);
});

function soundCollisionEntity(x, y, fx){
  const collision = new CollisionCharacteristic({ boundingBox:{ width:1, height:1, depth:1 } });
  const characteristics = { collision:collision };
  if(fx) characteristics.fxSound = fx;
  return {
    instance:{}, group:{ position:{ x:x, y:y, z:0 } }, collision:true, characteristics:characteristics,
    has:function(name){ return !!this.characteristics[name] && this.characteristics[name].active !== false; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(x, y, z){ return collision.getBoundsAt(this, x, y, z); }
  };
}

test('fxSound.collision valida el sonido sin exigir animación y admite valores de instancia', function(){
  context.window.FXManager = { has:function(id){ return id === 'impact'; } };
  const options = FXSoundCharacteristic.getOptions({ collision:{ id:'impact', speed:1 } }, { fxSound:{ collision:{ speed:2 } } });
  const fx = new FXSoundCharacteristic(options);
  fx.validateEntity({ characteristics:{}, collision:true });
  assert.equal(fx.sounds.collision.speed, 2);
  assert.throws(() => fx.validateEntity({ characteristics:{}, collision:false }), /requiere collision/);
  assert.throws(() => new FXSoundCharacteristic({ collision:{ id:'impact', speed:0 } }), /speed/);
  assert.throws(() => new FXSoundCharacteristic({ collision:{ id:'unknown' } }).validateEntity({ characteristics:{}, collision:true }), /FX no definido/);
  assert.throws(() => new FXSoundCharacteristic({ walk:'impact' }).validateEntity({ characteristics:{}, collision:true }), /animation/);
});

test('fxSound.collision suena una vez por contacto lateral y no por pruebas ni otras entidades', function(){
  const played = [];
  context.window.FXManager = { play:function(...args){ played.push(args); } };
  const fx = new FXSoundCharacteristic({ collision:{ id:'impact', speed:1.5 } });
  const player = soundCollisionEntity(0, 0);
  const wall = soundCollisionEntity(1.5, 0, fx);
  const other = soundCollisionEntity(0, 0);
  const game = { controlledEntity:player, entities:[player, wall], _fxCollisionFrame:1 };
  const collision = player.getCharacteristic('collision');
  collision.collidesAt(game, player, 0.6, 0, undefined, 'test');
  assert.equal(played.length, 0);
  collision.collidesAt(game, other, 0.6, 0, undefined, 'apply');
  assert.equal(played.length, 0);
  collision.collidesAt(game, player, 0.6, 0, undefined, 'apply');
  collision.collidesAt(game, player, 0.6, 0, undefined, 'apply');
  game._fxCollisionFrame++;
  collision.collidesAt(game, player, 0.6, 0, undefined, 'apply');
  assert.deepEqual(played, [['impact', false, 1.5]]);
  game._fxCollisionFrame += 2;
  collision.collidesAt(game, player, 0.6, 0, undefined, 'apply');
  assert.equal(played.length, 2);
  fx.active = false;
  game._fxCollisionFrame += 2;
  collision.collidesAt(game, player, 0.6, 0, undefined, 'apply');
  assert.equal(played.length, 2);
});

test('el sonido de colisión no interrumpe el sonido de animación', function(){
  const played = [];
  const stopped = [];
  const animationAudio = {};
  context.window.FXManager = {
    has:function(){ return true; }, isMuted:function(){ return false; },
    play:function(...args){ played.push(args); return animationAudio; },
    stop:function(audio){ stopped.push(audio); }
  };
  const fx = new FXSoundCharacteristic({ walk:'walking', collision:'impact' });
  fx.validateEntity({ characteristics:{ animation:{ states:{ walk:{} } } }, collision:true });
  const player = soundCollisionEntity(0, 0);
  const entity = soundCollisionEntity(0, 0, fx);
  const game = { controlledEntity:player, _fxCollisionFrame:1 };
  fx.onState('walk', true);
  FXSoundCharacteristic.contact(game, player, entity);
  assert.deepEqual(played, [['walking', true, 1], ['impact', false, 1]]);
  assert.equal(fx.current, animationAudio);
  assert.equal(stopped.length, 0);
});

test('fxSound.collision detecta impactos de entidades móviles, solapamientos y contactos verticales', function(){
  const played = [];
  context.window.FXManager = { play:function(...args){ played.push(args); } };
  const player = soundCollisionEntity(0, 1);
  const fx = new FXSoundCharacteristic({ collision:'impact' });
  const obstacle = soundCollisionEntity(1.5, 1, fx);
  const game = { controlledEntity:player, entities:[player, obstacle], _fxCollisionFrame:1 };
  obstacle.getCharacteristic('collision').collidesAt(game, obstacle, 0.6, 0, undefined, false, true);
  assert.equal(played.length, 0);
  obstacle.getCharacteristic('collision').collidesAt(game, obstacle, 0.6, 0, undefined, false);
  assert.deepEqual(played, [['impact', false, 1]]);

  game._fxCollisionFrame += 2;
  obstacle.group.position.x = 0;
  FXSoundCharacteristic.updateContacts(game);
  assert.equal(played.length, 2);

  game._fxCollisionFrame += 2;
  obstacle.group.position.y = 0;
  const gravity = new GravityCharacteristic({ acceleration:10 });
  assert.equal(gravity.getLandingHeight(game, player, 0, 0, 1.2, 0.8), 1);
  assert.equal(played.length, 3);

  game._fxCollisionFrame += 2;
  obstacle.group.position.y = 2;
  player.velocityY = 3;
  player.characteristics.gravity = gravity;
  GravityCharacteristic.applyCeiling(game, player, 0.1, 0, 0);
  assert.equal(player.velocityY, 0);
  assert.equal(played.length, 4);
});

test('las búsquedas de dirección patrol no reproducen sonidos por contactos hipotéticos', function(){
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Patrol.js'), 'utf8'),
    context
  );
  context.PlanningCharacteristic = { canChangeDirection:function(){ return true; } };
  const played = [];
  context.window.FXManager = { play:function(...args){ played.push(args); } };
  const player = soundCollisionEntity(1.1, 0);
  const enemy = soundCollisionEntity(0, 0, new FXSoundCharacteristic({ collision:'impact' }));
  const wall = soundCollisionEntity(0, 0);
  wall.group.position.z = -1.1;
  enemy.characteristics.movement = { getSpeed:function(){ return 1; } };
  enemy.resolveMovementDirection = function(direction){ return direction; };
  const game = {
    controlledEntity:player, entities:[player, enemy, wall], _fxCollisionFrame:1,
    _entityCollides:function(x, z, entity, excluded, canPush, probe){
      return entity.getCharacteristic('collision').collidesAt(this, entity, x, z, excluded, canPush, probe);
    }
  };
  const patrol = new context.window.PatrolCharacteristic({ direction:'north' });
  patrol.getMove(game, enemy, 0.3);
  assert.equal(played.length, 0);
  const towardPlayer = new context.window.PatrolCharacteristic({ direction:'east' });
  towardPlayer.getMove(game, enemy, 0.3);
  assert.deepEqual(played, [['impact', false, 1]]);
});

test('el portal reproduce el contacto antes de abrir un menú', function(){
  const played = [];
  context.window.FXManager = { play:function(...args){ played.push(args); } };
  const player = soundCollisionEntity(0, 0);
  player.characteristics.navigation = {};
  const portal = soundCollisionEntity(0, 0, new FXSoundCharacteristic({ collision:'impact' }));
  portal.characteristics.portal = new context.window.PortalCharacteristic({ menu:'PauseMenu' });
  let menu;
  const game = {
    controlledEntity:player, entities:[player, portal], _fxCollisionFrame:1,
    goToMenu:function(name){ menu = name; },
    levelManager:{ unloadAllLevels:function(){} }
  };
  const bounds = player.getCollisionBoundsAt(0, 0, 0);
  assert.equal(context.PortalCharacteristic.checkEntry(game, player, bounds), true);
  assert.equal(menu, 'PauseMenu');
  assert.deepEqual(played, [['impact', false, 1]]);
});
