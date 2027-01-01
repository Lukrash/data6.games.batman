const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const THREE = require('../thirdParty/three.js/three.cjs');

const context = vm.createContext({ window:{}, THREE });
function load(file){
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename:file });
}
load('src/entities/characteristics/Collision.js');
context.CollisionCharacteristic = context.window.CollisionCharacteristic;
load('src/entities/characteristics/Elevator.js');
context.ElevatorCharacteristic = context.window.ElevatorCharacteristic;
load('src/entities/characteristics/Gravity.js');
context.GravityCharacteristic = context.window.GravityCharacteristic;
for(const name of ['Pushable', 'Conveyor', 'RepulsionTrap', 'SubsidenceTrap', 'Throwable', 'Carry']){
  load('src/entities/characteristics/' + name + '.js');
}
context.PortalCharacteristic = { checkEntry:function(){ return false; } };
context.window.Game = function(){};
load('src/GamePhysics.js');
load('src/GameLoop.js');
const Elevator = context.ElevatorCharacteristic;
const Gravity = context.GravityCharacteristic;

function box(x, y, z, width, height, characteristics){
  return {
    group:{ position:{ x, y, z } },
    collision:true, stored:false, alive:true, isGrounded:true, velocityY:0,
    characteristics:characteristics || {},
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    setPosition:function(x, z, y){ Object.assign(this.group.position, { x, y, z }); },
    getCollisionBoundsAt:function(x, y, z){
      return [{ minX:x - width / 2, maxX:x + width / 2, minY:y, maxY:y + height, minZ:z - width / 2, maxZ:z + width / 2 }];
    }
  };
}
function fixture(options){
  const elevator = box(0, 0, 0, 1, 1, {
    elevator:new Elevator(Object.assign({ speed:2, minY:0, maxY:10 }, options))
  });
  return { elevator, game:{ entities:[elevator] } };
}
function heights(entities){ return entities.map(function(entity){ return entity.getPosition().y; }); }
function clear(entities){
  for(let i = 0; i < entities.length; i += 1){
    const a = entities[i].getPosition();
    const aBounds = entities[i].getCollisionBoundsAt(a.x, a.y, a.z);
    for(let j = i + 1; j < entities.length; j += 1){
      const b = entities[j].getPosition();
      const bBounds = entities[j].getCollisionBoundsAt(b.x, b.y, b.z);
      assert.equal(context.CollisionCharacteristic.overlapsAny(aBounds, bBounds), false);
    }
  }
}

test('el grupo completo se mueve rígidamente y se limita antes de tocar un techo', function(){
  const { elevator, game } = fixture();
  const a = box(0, 1, 0, 0.9, 1);
  const b = box(0, 2, 0, 0.8, 1);
  const player = box(0, 3, 0, 0.7, 1);
  const ceiling = box(0, 5, 0, 2, 1);
  ceiling.definition = { type:'wall' };
  game.entities = [player, b, ceiling, elevator, a];
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, a, b, player]), [1, 2, 3, 4]);
  clear(game.entities);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, a, b, player]), [1, 2, 3, 4]);
  ceiling.group.position.x = 5;
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, a, b, player]), [2, 3, 4, 5]);
  clear(game.entities);
});

test('el ascensor baja dejando un pasajero bloqueado y sigue transportando a los demás', function(){
  const { elevator, game } = fixture({ direction:-1, minY:-5 });
  const blocked = box(0.65, 1, 0, 1, 1);
  const stacked = box(0.65, 2, 0, 0.6, 1);
  const other = box(-0.25, 1, 0, 0.3, 1);
  const shelf = box(1, 0, 0, 0.4, 0.5);
  shelf.definition = { type:'wall' };
  game.entities.push(stacked, other, shelf, blocked);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, blocked, stacked, other]), [-2, 0.5, 1.5, -1]);
  assert.equal(blocked.isGrounded, true);
  assert.equal(stacked.isGrounded, true);
  assert.equal(other.isGrounded, true);
  clear(game.entities);
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, blocked, stacked, other]), [-3, 0.5, 1.5, -2]);
  clear(game.entities);
});

test('el pasajero desvinculado permanece sobre su obstáculo en frames posteriores', function(){
  const { elevator } = fixture({ direction:-1, minY:-5 });
  const blocked = box(0.65, 1, 0, 1, 1, { gravity:new Gravity({ acceleration:10 }) });
  const stacked = box(0.65, 2, 0, 0.6, 1, { gravity:new Gravity({ acceleration:10 }) });
  const player = box(-0.25, 1, 0, 0.3, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return new THREE.Vector3(); } },
    movement:{ getSpeed:function(){ return 1; } }
  });
  const shelf = box(1, 0, 0, 0.4, 0.5);
  shelf.definition = { type:'wall' };
  player.resolveMovementDirection = function(direction){ return direction; };
  player.update = function(){};
  player.advancePowerUps = function(){};
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, blocked, stacked, shelf, elevator], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(direction){ return direction; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  for(let frame = 1; frame <= 15; frame += 1){
    game._tick(frame * 50);
    clear(game.entities);
  }
  assert.ok(Math.abs(elevator.getPosition().y + 1.5) < 1e-9);
  assert.ok(Math.abs(player.getPosition().y + 0.5) < 1e-9);
  assert.ok(Math.abs(blocked.getPosition().y - 0.5) < 1e-9);
  assert.ok(Math.abs(stacked.getPosition().y - 1.5) < 1e-9);
  assert.equal(blocked.isGrounded, true);
});

test('el instante de desvinculación no depende del tamaño de frame', function(){
  function scenario(){
    const result = fixture({ direction:-1, minY:-5 });
    const rider = box(0.65, 1, 0, 1, 1);
    const shelf = box(1, 0, 0, 0.4, 0.5);
    shelf.definition = { type:'wall' };
    result.game.entities.push(rider, shelf);
    return { elevator:result.elevator, game:result.game, rider:rider };
  }
  const whole = scenario();
  const split = scenario();
  Elevator.updateAll(whole.game, 1);
  for(let i = 0; i < 20; i += 1) Elevator.updateAll(split.game, 0.05);
  assert.ok(Math.abs(whole.elevator.getPosition().y - split.elevator.getPosition().y) < 1e-9);
  assert.ok(Math.abs(whole.rider.getPosition().y - split.rider.getPosition().y) < 1e-9);
  assert.equal(whole.rider.isGrounded, true);
  assert.equal(split.rider.isGrounded, true);
});

test('el ascensor que sube se detiene ante un pasajero desvinculado y reanuda al apartarse', function(){
  const { elevator, game } = fixture();
  const passenger = box(0, 1, 0, 0.8, 1);
  const ceiling = box(0, 2.5, 0, 2, 1);
  ceiling.definition = { type:'wall' };
  game.entities.push(passenger, ceiling);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, passenger]), [0.5, 1.5]);
  assert.equal(passenger.isGrounded, true);
  clear(game.entities);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, passenger]), [0.5, 1.5]);
  passenger.getPosition().x = 3;
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, passenger]), [1.5, 1.5]);
  clear(game.entities);
});

test('el jugador no arrastra un obstáculo no empujable al subir en el ascensor', function(){
  const { elevator } = fixture();
  const player = box(0, 1, 0, 0.8, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return new THREE.Vector3(); } },
    movement:{ getSpeed:function(){ return 1; } }
  });
  player.resolveMovementDirection = function(direction){ return direction; };
  player.update = function(){};
  player.advancePowerUps = function(){};
  const obstacle = box(0, 2.05, 0, 0.8, 1);
  obstacle.definition = { type:'furniture' };
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, obstacle, elevator], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(direction){ return direction; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  for(let frame = 1; frame <= 10; frame += 1){
    game._tick(frame * 50);
    assert.ok(Math.abs(elevator.getPosition().y - 0.05) < 1e-9);
    assert.ok(Math.abs(player.getPosition().y - 1.05) < 1e-9);
    assert.equal(obstacle.getPosition().y, 2.05);
    clear(game.entities);
  }
  obstacle.getPosition().x = 3;
  game._tick(550);
  assert.ok(elevator.getPosition().y > 0.05);
});

test('solo un objeto empujable se transporta sobre el jugador', function(){
  for(const pushable of [false, true]){
    const { elevator, game } = fixture();
    const player = box(0, 1, 0, 0.8, 1);
    const object = box(0, 2, 0, 0.6, 1, pushable ? { pushable:{} } : { gravity:new Gravity() });
    object.definition = { type:'furniture' };
    game.controlledEntity = player;
    game.entities.push(player, object);
    Elevator.updateAll(game, 0.5);
    assert.deepEqual(heights([elevator, player, object]), pushable ? [1, 2, 3] : [0, 1, 2]);
    clear(game.entities);
  }
});

test('la sincronización no arrastra entidades no empujables apoyadas en el jugador', function(){
  const player = box(0, 0, 0, 0.8, 1);
  const obstacle = box(0, 1, 0, 0.6, 1, { gravity:new Gravity() });
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, obstacle], controlledEntity:player
  });
  const snapshot = game._snapshotEntitySupports();
  player.getPosition().x = 0.2;
  game._syncEntitySupports(snapshot);
  assert.equal(obstacle.getPosition().x, 0);
});

test('el jugador atrapado puede caminar fuera aunque no tenga planning', function(){
  load('src/entities/characteristics/Planning.js');
  const { elevator } = fixture();
  let direction = new THREE.Vector3();
  const player = box(0, 1, 0, 0.8, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return direction.clone(); } },
    movement:{ getSpeed:function(){ return 4; }, getAirDirection:function(){ return new THREE.Vector3(); } },
    collision:new context.CollisionCharacteristic({ boundingBox:{ width:0.8, height:1, depth:0.8 } })
  });
  player.instance = {};
  player.resolveMovementDirection = function(value){ return context.window.PlanningCharacteristic.resolveMovementDirection(this, value); };
  player.update = function(move, dt){ this.getPosition().x += move.x * 4 * dt; };
  player.advancePowerUps = function(){};
  const ceiling = box(0, 2.05, 0, 2, 1);
  ceiling.definition = { type:'wall' };
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, ceiling, elevator], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(value){ return value; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  game._tick(50);
  assert.ok(Math.abs(elevator.getPosition().y - 0.05) < 1e-9);
  assert.equal(player.isGrounded, true);
  direction = new THREE.Vector3(1, 0, 0);
  for(let frame = 2; frame <= 6; frame += 1) game._tick(frame * 50);
  assert.ok(player.getPosition().x >= 0.9);
  assert.ok(elevator.getPosition().y > 0.05);
  clear(game.entities);
});

test('dos pasajeros apoyados se transportan aunque sus cajas se solapen', function(){
  const { elevator, game } = fixture({ direction:-1, minY:-5 });
  const player = box(-0.2, 1, 0, 0.8, 1);
  const object = box(0.2, 1, 0, 0.8, 1);
  game.entities.push(player, object);
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, player, object]), [-1, 0, 0]);
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, player, object]), [-2, -1, -1]);
});

test('dos pasajeros cilíndricos separados no bloquean al solaparse sus cajas envolventes', function(){
  const { elevator, game } = fixture();
  function cylinder(x, z){
    const entity = box(x, 1, z, 0.5, 1);
    entity.getCollisionBoundsAt = function(x, y, z){
      return [{ shape:'cylinder', radius:0.25, centerX:x, centerZ:z,
        minX:x - 0.25, maxX:x + 0.25, minY:y, maxY:y + 1, minZ:z - 0.25, maxZ:z + 0.25 }];
    };
    return entity;
  }
  const first = cylinder(-0.2, -0.2);
  const second = cylinder(0.2, 0.2);
  game.entities.push(second, first);
  const firstBounds = first.getCollisionBoundsAt(-0.2, 1, -0.2);
  const secondBounds = second.getCollisionBoundsAt(0.2, 1, 0.2);
  assert.equal(context.CollisionCharacteristic.overlapsAny(firstBounds, secondBounds), false);
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, first, second]), [1, 2, 2]);
  clear(game.entities);
  const ceiling = box(0.2, 3.5, 0.2, 0.25, 0.5);
  ceiling.definition = { type:'wall' };
  game.entities.push(ceiling);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, first, second]), [1.5, 2.5, 2.5]);
  clear(game.entities);
});

test('dos pasajeros permanecen sobre el ascensor durante los frames completos de subida y bajada', function(){
  const { elevator } = fixture({ direction:-1, minY:-2 });
  function rider(x, z, characteristics){
    const entity = box(x, 1, z, 0.5, 1, characteristics);
    entity.getCollisionBoundsAt = function(x, y, z){
      return [{ shape:'cylinder', radius:0.25, centerX:x, centerZ:z,
        minX:x - 0.25, maxX:x + 0.25, minY:y, maxY:y + 1, minZ:z - 0.25, maxZ:z + 0.25 }];
    };
    return entity;
  }
  const player = rider(-0.2, -0.2, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return new THREE.Vector3(); } },
    movement:{ getSpeed:function(){ return 1; } }
  });
  const object = rider(0.2, 0.2, { gravity:new Gravity({ acceleration:10 }) });
  player.resolveMovementDirection = function(direction){ return direction; };
  player.update = function(){};
  player.advancePowerUps = function(){};
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, object, elevator], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(direction){ return direction; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  for(let frame = 1; frame <= 60; frame += 1){
    game._tick(frame * 50);
    const time = frame * 0.05;
    const expected = time <= 1 ? -2 * time : -2 + 2 * (time - 1);
    assert.ok(Math.abs(elevator.getPosition().y - expected) < 1e-9, 'frame ' + frame);
    assert.ok(Math.abs(player.getPosition().y - elevator.getPosition().y - 1) < 1e-9);
    assert.ok(Math.abs(object.getPosition().y - elevator.getPosition().y - 1) < 1e-9);
    clear(game.entities);
  }
});

test('el barrido impide atravesar un obstáculo por arriba o por abajo y reanuda al retirarlo', function(){
  const { elevator, game } = fixture({ direction:-1, minY:-10 });
  const rider = box(0, 1, 0, 0.8, 1);
  const player = box(0, -2, 0, 0.8, 1);
  game.entities.push(rider, player);
  Elevator.updateAll(game, 3);
  assert.deepEqual(heights([elevator, rider, player]), [-1, 0, -2]);
  clear(game.entities);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, rider]), [-1, 0]);
  player.group.position.x = 3;
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, rider]), [-2, -1]);
  clear(game.entities);
});

test('el player se mueve bajo el ascensor sin arrastrarlo y libera el descenso', function(){
  const { elevator } = fixture({ direction:-1, minY:-5 });
  const player = box(0, -1, 0, 0.8, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return new THREE.Vector3(1, 0, 0); } },
    movement:{ getSpeed:function(){ return 4; } },
    collision:new context.CollisionCharacteristic({ boundingBox:{ width:0.8, height:1, depth:0.8 } })
  });
  player.instance = {};
  player.resolveMovementDirection = function(direction){ return direction; };
  player.update = function(move, dt){ this.group.position.x += move.x * 4 * dt; };
  player.advancePowerUps = function(){};
  const floor = box(0, -2, 0, 10, 1);
  const rider = box(0, 1, 0, 0.8, 1);
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, floor, elevator, rider], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(direction){ return direction; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  for(let frame = 1; frame <= 4; frame += 1){
    game._tick(frame * 50);
    assert.equal(elevator.getPosition().x, 0);
    assert.equal(elevator.getPosition().y, 0);
    assert.equal(rider.getPosition().x, 0);
    assert.ok(Math.abs(player.getPosition().x - frame * 0.2) < 1e-12);
  }
  game._tick(250);
  assert.equal(elevator.getPosition().x, 0);
  assert.ok(Math.abs(elevator.getPosition().y + 0.1) < 1e-12);
  assert.ok(Math.abs(rider.getPosition().y - 0.9) < 1e-12);
  clear(game.entities);
});

test('un objeto bajo el ascensor no le transmite desplazamiento ni velocidad', function(){
  const { elevator } = fixture();
  const below = box(0, -1, 0, 0.8, 1);
  const game = Object.assign(Object.create(context.window.Game.prototype), { entities:[elevator, below] });
  const snapshot = game._snapshotEntitySupports();
  below.setPosition(0.25, 0, -1.25);
  below.velocityY = 3;
  game._syncEntitySupports(snapshot);
  assert.deepEqual(elevator.getPosition(), { x:0, y:0, z:0 });
  assert.equal(elevator.velocityY, 0);
});

test('el salto bajo un ascensor se limita sin moverlo', function(){
  const { elevator, game } = fixture();
  const player = box(0, -1.05, 0, 0.8, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{}
  });
  player.velocityY = 3;
  player.isGrounded = false;
  game.entities.push(player);
  Gravity.updateAll(game, 0.1);
  assert.deepEqual(elevator.getPosition(), { x:0, y:0, z:0 });
  assert.ok(player.getPosition().y <= -1);
  assert.ok(player.velocityY <= 0);
  clear(game.entities);
});

test('colocar un objeto no desplaza al jugador dentro del ascensor', function(){
  const { elevator, game } = fixture();
  elevator.getPosition().y = 1.5;
  const player = box(0, 0, 0, 0.8, 1);
  const floor = box(0, -1, 0, 2, 1);
  const item = box(0, 0, 0, 0.8, 1, { storable:{} });
  item.stored = true;
  const carry = new context.window.CarryCharacteristic();
  carry.storedEntities.push(item);
  game.entities.push(player, floor, item);
  game.scene = { add:function(){} };
  assert.equal(carry.release(game, player), false);
  assert.equal(item.stored, true);
  assert.deepEqual(player.getPosition(), { x:0, y:0, z:0 });
  assert.equal(elevator.getPosition().y, 1.5);
});

test('colocar un objeto no hace atravesar un ascensor al jugador', function(){
  const { elevator, game } = fixture();
  elevator.getPosition().x = 0.75;
  elevator.getPosition().y = 1.5;
  const player = box(0, 0, 0, 1, 0.4);
  const item = box(0, 0, 0, 0.2, 3, { storable:{} });
  item.stored = true;
  const floor = box(0, -1, 0, 3, 1);
  const carry = new context.window.CarryCharacteristic();
  carry.storedEntities.push(item);
  game.entities.push(player, floor, item);
  game.scene = { add:function(){} };
  assert.equal(carry.release(game, player), false);
  assert.equal(item.stored, true);
  assert.deepEqual(player.getPosition(), { x:0, y:0, z:0 });
  assert.deepEqual(elevator.getPosition(), { x:0.75, y:1.5, z:0 });
});

test('el ascensor sigue siendo inmóvil ante empujes, impactos, cintas y trampas', function(){
  const { elevator, game } = fixture();
  const pushable = new context.window.PushableCharacteristic({ resistance:0 });
  const conveyor = new context.window.ConveyorCharacteristic({ direction:'east', speed:2 });
  const repulsion = new context.window.RepulsionTrapCharacteristic({ direction:'east', speed:2 });
  const subsidence = new context.window.SubsidenceTrapCharacteristic({ amount:1 });
  const throwable = new context.window.ThrowableCharacteristic({ speed:2 });
  const pusher = box(-1, 0, 0, 1, 1);
  game.entities.push(pusher);
  game._entityCollides = function(){ return false; };
  elevator.characteristics.pushable = pushable;
  elevator.characteristics.throwable = throwable;
  elevator.characteristics.storable = {};
  assert.equal(pushable.push(game, elevator, 1, 0, pusher, 'apply'), 0);
  conveyor.moveEntity(game, elevator, 1);
  repulsion.repulseEntity(game, elevator, 1);
  assert.equal(subsidence.sink(game, elevator), false);
  throwable.receiveImpact(pusher, 1, 0);
  throwable.update(game, elevator, 1);
  const carry = new context.window.CarryCharacteristic();
  assert.equal(carry.store(game, elevator), false);
  assert.deepEqual(elevator.getPosition(), { x:0, y:0, z:0 });
  assert.equal(elevator.velocityY, 0);
});

test('una colisión lateral no empuja al ascensor y permite salir de un solapamiento previo', function(){
  const { elevator, game } = fixture();
  const pushable = new context.window.PushableCharacteristic({ resistance:0 });
  const throwable = new context.window.ThrowableCharacteristic();
  elevator.characteristics.pushable = pushable;
  elevator.characteristics.throwable = throwable;
  const player = box(-0.9, 0, 0, 0.8, 1, {
    collision:new context.CollisionCharacteristic({ boundingBox:{ width:0.8, height:1, depth:0.8 } })
  });
  player.instance = {};
  game.entities.push(player);
  const collision = player.getCharacteristic('collision');
  assert.equal(collision.collidesAt(game, player, -0.7, 0, undefined, 'apply'), true);
  assert.equal(throwable.active, false);
  assert.equal(elevator.getPosition().x, 0);
  player.getPosition().x = -0.7;
  assert.equal(collision.collidesAt(game, player, -0.6, 0, undefined, 'apply'), true);
  assert.equal(collision.collidesAt(game, player, -0.8, 0, undefined, 'apply'), false);
  assert.equal(elevator.getPosition().x, 0);
});

test('un ascensor apoyado en otro es un obstáculo y no un pasajero', function(){
  const { elevator, game } = fixture();
  const other = box(0, 1, 0, 1, 1, { elevator:new Elevator({ speed:1, minY:1, maxY:3 }) });
  game.entities.push(other);
  elevator.getCharacteristic('elevator').update(game, elevator, 0.5);
  assert.deepEqual(heights([elevator, other]), [0, 1]);
});

test('un pasajero en salto o fuera de la superficie no forma parte del grupo', function(){
  const { elevator, game } = fixture();
  const jumper = box(0, 1, 0, 0.3, 1);
  jumper.isGrounded = false;
  jumper.velocityY = 4;
  const off = box(3, 1, 0, 0.3, 1);
  game.entities.push(jumper, off);
  Elevator.updateAll(game, 0.5);
  // El pasajero que salta es un obstáculo, no debe ser empujado ni penetrado.
  assert.deepEqual(heights([elevator, jumper, off]), [0, 1, 1]);
  jumper.group.position.y = 3;
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, jumper, off]), [1, 3, 1]);
  clear(game.entities);
});

test('el ascensor mantiene velocidad y dirección al cambiar el tamaño de los frames', function(){
  const first = fixture({ speed:3, maxY:2 });
  const second = fixture({ speed:3, maxY:2 });
  const riderA = box(0, 1, 0, 0.8, 1);
  const riderB = box(0, 1, 0, 0.8, 1);
  first.game.entities.push(riderA);
  second.game.entities.push(riderB);
  Elevator.updateAll(first.game, 2.5);
  for(let i = 0; i < 10; i += 1) Elevator.updateAll(second.game, 0.25);
  assert.deepEqual(heights([first.elevator, riderA]), heights([second.elevator, riderB]));
  assert.equal(first.elevator.getCharacteristic('elevator').direction, second.elevator.getCharacteristic('elevator').direction);
});

test('el límite se calcula para todas las cajas de colisión, incluso al atravesar un obstáculo fino', function(){
  const { elevator, game } = fixture({ speed:20 });
  const rider = box(0, 1, 0, 0.8, 1);
  const thin = box(0, 4.1, 0, 1, 0.01);
  game.entities.push(rider, thin);
  Elevator.updateAll(game, 1);
  assert.ok(Math.abs(elevator.getPosition().y - 2.1) < 1e-12);
  assert.ok(Math.abs(rider.getPosition().y - 3.1) < 1e-12);
  clear(game.entities);
});

test('una pared junto a una caja limita todo el conjunto aunque el ascensor no la toque', function(){
  const { elevator, game } = fixture({ speed:4 });
  const overhang = box(0.6, 1, 0, 1, 1);
  const wall = box(1.05, 2.5, 0, 0.2, 1);
  wall.definition = { type:'wall' };
  game.entities.push(overhang, wall);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, overhang]), [0.5, 1.5]);
  clear(game.entities);
});

test('el frame completo aplica gravedad y sincronización sin transportar el grupo dos veces', function(){
  const { elevator } = fixture({ minY:-5, direction:-1 });
  const a = box(0, 1, 0, 0.9, 1, { gravity:new Gravity({ acceleration:10 }) });
  const player = box(0, 2, 0, 0.8, 1, {
    gravity:new Gravity({ acceleration:10 }),
    navigation:{ getDirection:function(){ return new THREE.Vector3(); } },
    movement:{ getSpeed:function(){ return 1; } }
  });
  player.resolveMovementDirection = function(direction){ return direction; };
  player.update = function(){};
  player.advancePowerUps = function(){};
  const game = Object.assign(Object.create(context.window.Game.prototype), {
    entities:[player, a, elevator], controlledEntity:player, navigationEntity:player,
    started:true, gameOver:false, dying:false, levelLoading:false, _last:0,
    debugger:{ update:function(){} }, renderer:{ render:function(){} },
    cameraManager:{ controls:null, camera:{} }, scene:{},
    _updateHud:function(){}, _updateAnimations:function(){}, _updateSmoke:function(){},
    _updatePickupSmokes:function(){}, _getCameraRelativeDirection:function(direction){ return direction; },
    _updateNavigatedEntities:function(){}, _updateShields:function(){}, _collectDisappearTraps:function(){},
    _collectPowerUps:function(){}, _updateEntities:function(){}, _scheduleTick:function(){}
  });
  context.CheckpointCharacteristic = { collect:function(){} };
  game._tick(50);
  assert.deepEqual(heights([elevator, a, player]), [-0.1, 0.9, 1.9]);
  clear(game.entities);
  game._tick(100);
  assert.ok(Math.abs(elevator.getPosition().y + 0.2) < 1e-12, JSON.stringify(heights([elevator, a, player])));
  assert.ok(Math.abs(a.getPosition().y - 0.8) < 1e-12);
  assert.ok(Math.abs(player.getPosition().y - 1.8) < 1e-12);
  clear(game.entities);
  for(let frame = 3; frame <= 140; frame += 1){
    game._tick(frame * 50);
    const time = frame * 0.05;
    const expected = time <= 2.5 ? -2 * time : -5 + 2 * (time - 2.5);
    assert.ok(Math.abs(elevator.getPosition().y - expected) < 1e-9, 'frame ' + frame);
    assert.ok(Math.abs(a.getPosition().y - elevator.getPosition().y - 1) < 1e-9);
    assert.ok(Math.abs(player.getPosition().y - a.getPosition().y - 1) < 1e-9);
    clear(game.entities);
  }
});

test('el transporte apilado sigue avanzando durante cientos de frames', function(){
  const { elevator, game } = fixture({ speed:1.5, maxY:4 });
  const a = box(0, 1, 0, 0.9, 1);
  const player = box(0, 2, 0, 0.8, 1.95);
  game.entities.push(a, player);
  for(let i = 0; i < 120; i += 1){
    Elevator.updateAll(game, 1 / 60);
    assert.ok(Math.abs(elevator.getPosition().y - (i + 1) * 0.025) < 1e-10,
      'frame ' + i + ': ' + JSON.stringify(heights([elevator, a, player])));
    clear(game.entities);
  }
});

test('ninguna escritura de posición introduce solapamientos durante el transporte', function(){
  const { elevator, game } = fixture({ maxY:2 });
  const a = box(0, 1, 0, 0.9, 1);
  const player = box(0, 2, 0, 0.8, 1);
  game.entities.push(a, player);
  for(const entity of game.entities){
    const position = entity.getPosition();
    let y = position.y;
    Object.defineProperty(position, 'y', {
      get:function(){ return y; },
      set:function(value){ y = value; clear(game.entities); }
    });
  }
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, a, player]), [1, 2, 3]);
  Elevator.updateAll(game, 1);
  assert.deepEqual(heights([elevator, a, player]), [1, 2, 3]);
  Elevator.updateAll(game, 0.5);
  assert.deepEqual(heights([elevator, a, player]), [0, 1, 2]);
});

test('los ascensores de P01R026 pueden moverse con sus colisiones reales', function(){
  const levelContext = vm.createContext({ window:{} });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Levels', 'P01R026.js'), 'utf8'), levelContext);
  const definitions = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Entities', 'entities.json'), 'utf8'));
  const entities = levelContext.window.P01R026.entities.map(function(instance){
    const definition = definitions[instance.type];
    const configured = definition.characteristics || {};
    const collision = configured.collision && new context.CollisionCharacteristic(configured.collision);
    const entity = {
      definition, instance,
      group:{ position:{ x:instance.x || 0, y:instance.y || 0, z:instance.z || 0 } },
      collision:!!collision, stored:false, alive:true, isGrounded:true, velocityY:0,
      has:function(name){ return name === 'elevator' ? !!instance.elevator : !!configured[name]; },
      getPosition:function(){ return this.group.position; },
      getCharacteristic:function(name){ return name === 'elevator' ? this.elevator : null; },
      getCollisionBoundsAt:function(x, y, z){ return collision ? collision.getBoundsAt(this, x, y, z) : null; }
    };
    if(instance.elevator) entity.elevator = new Elevator(instance.elevator);
    return entity;
  });
  const elevators = entities.filter(function(entity){ return entity.has('elevator'); });
  assert.equal(elevators.length, 2);
  const initial = heights(elevators);
  Elevator.updateAll({ entities }, 0.1);
  for(let i = 0; i < elevators.length; i += 1){
    assert.ok(Math.abs(elevators[i].getPosition().y - initial[i] - 0.15) < 1e-10);
  }
});

test('la instancia del nivel activa elevator y el reinicio restablece su dirección', function(){
  for(const name of [
    'MovementCharacteristic', 'JumpCharacteristic', 'ChaseCharacteristic', 'PatrolCharacteristic',
    'PushableCharacteristic', 'AnimationCharacteristic', 'View3dCharacteristic',
    'NavigationCharacteristic', 'PortalCharacteristic', 'LifeCharacteristic', 'DamageCharacteristic',
    'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic', 'StorableCharacteristic',
    'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
  ]) context[name] = function(){};
  load('src/entities/Entity.js');
  const entity = new context.window.Entity(
    { characteristics:{ collision:{ boundingBox:{ width:1, height:1, depth:1 } } } },
    { x:0, y:0, z:0, elevator:{ speed:2, minY:0, maxY:1 } }
  );
  assert.equal(entity.has('elevator'), true);
  Elevator.updateAll({ entities:[entity] }, 0.5);
  assert.equal(entity.getCharacteristic('elevator').direction, -1);
  entity.reset();
  assert.equal(entity.getPosition().y, 0);
  assert.equal(entity.getCharacteristic('elevator').direction, 1);
  assert.throws(function(){
    return new context.window.Entity({ characteristics:{} }, { elevator:{ speed:1, minY:0, maxY:1 } });
  }, /Elevator necesita collision/);
});
