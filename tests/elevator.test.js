const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const context = vm.createContext({ window:{} });
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Elevator.js'), 'utf8'),
  context,
  { filename:'Elevator.js' }
);
context.ElevatorCharacteristic = context.window.ElevatorCharacteristic;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Gravity.js'), 'utf8'),
  context,
  { filename:'Gravity.js' }
);
for(const name of [
  'MovementCharacteristic', 'GravityCharacteristic', 'CollisionCharacteristic', 'JumpCharacteristic',
  'ChaseCharacteristic', 'PatrolCharacteristic', 'PushableCharacteristic', 'AnimationCharacteristic',
  'View3dCharacteristic', 'NavigationCharacteristic', 'PortalCharacteristic', 'LifeCharacteristic',
  'DamageCharacteristic', 'HurtCharacteristic', 'ShieldCharacteristic', 'CarryCharacteristic',
  'StorableCharacteristic', 'PowerUpCharacteristic', 'CheckpointCharacteristic', 'PlanningCharacteristic'
]) context[name] = function(){};
context.PortalCharacteristic.checkEntry = function(){ return false; };
context.window.ConveyorCharacteristic = null;
context.window.BoostCharacteristic = null;
context.window.RepulsionTrapCharacteristic = null;
context.window.SubsidenceTrapCharacteristic = null;
context.window.DisappearTrapsCharacteristic = null;
context.window.ThrowableCharacteristic = null;
context.CollisionCharacteristic = {
  overlaps2d:function(first, second){
    return first.minX < second.maxX && first.maxX > second.minX
      && first.minZ < second.maxZ && first.maxZ > second.minZ;
  },
  overlapsY:function(first, second){
    return first.minY < second.maxY && first.maxY > second.minY;
  },
  overlapsAny:function(first, second){
    return first.some(function(a){
      return second.some(function(b){
        return context.CollisionCharacteristic.overlaps2d(a, b)
          && context.CollisionCharacteristic.overlapsY(a, b);
      });
    });
  }
};
class Game {
  static extend(extension){
    for(const name of Object.getOwnPropertyNames(extension.prototype)){
      if(name !== 'constructor') this.prototype[name] = extension.prototype[name];
    }
  }
}
context.window.Game = Game;
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'Entity.js'), 'utf8'),
  context,
  { filename:'Entity.js' }
);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'build', 'GamePhysics.js'), 'utf8'),
  context,
  { filename:'GamePhysics.js' }
);

function entity(y, characteristic){
  return {
    group:{ position:{ x:0, y:y, z:0 } },
    alive:true,
    stored:false,
    has:function(name){ return name === 'elevator' && !!this.characteristics.elevator; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    characteristics:{ elevator:characteristic }
  };
}

test('mueve en Y y cambia de sentido al alcanzar los limites', function(){
  const elevator = new context.ElevatorCharacteristic({ speed:2, minY:0, maxY:4 });
  const subject = entity(1, elevator);

  elevator.update(subject, 1);
  assert.equal(subject.getPosition().y, 3);
  elevator.update(subject, 1);
  assert.equal(subject.getPosition().y, 3);
  elevator.update(subject, 1);
  assert.equal(subject.getPosition().y, 1);
});

test('conserva el recorrido completo para intervalos mayores que un ciclo', function(){
  const elevator = new context.ElevatorCharacteristic({ speed:2, minY:1, maxY:3 });
  const subject = entity(1, elevator);

  elevator.update(subject, 5.5);
  assert.equal(subject.getPosition().y, 2);
  assert.equal(elevator.direction, -1);
});

test('fuerza las posiciones iniciales al intervalo y reinicia el sentido', function(){
  const elevator = new context.ElevatorCharacteristic({ speed:1, minY:0, maxY:2 });
  const subject = entity(5, elevator);
  elevator.direction = -1;

  elevator.resetState();
  elevator.update(subject, 0.5);
  assert.equal(subject.getPosition().y, 1.5);
  assert.equal(elevator.direction, -1);
});

test('valida la configuracion y sobrescribe opciones desde la instancia', function(){
  const options = context.ElevatorCharacteristic.getOptions(
    { speed:1, minY:0, maxY:2 },
    { elevator:{ speed:3, maxY:6 } }
  );
  assert.deepEqual(JSON.parse(JSON.stringify(options)), { speed:3, minY:0, maxY:6 });
  assert.throws(function(){ new context.ElevatorCharacteristic({ speed:0, minY:0, maxY:2 }); }, /Velocidad invalida/);
  assert.throws(function(){ new context.ElevatorCharacteristic({ speed:1, minY:2, maxY:2 }); }, /maxY invalido/);
  assert.throws(function(){ new context.ElevatorCharacteristic({ speed:1, maxY:2 }); }, /minY invalido/);
});

test('una entidad activa elevator configurado solo en la instancia del nivel', function(){
  const subject = {
    definition:{ characteristics:{} },
    instance:{ elevator:{ speed:3, minY:1, maxY:5 } },
    characteristics:{}
  };

  context.window.Entity.prototype._addCharacteristics.call(subject);
  assert.ok(subject.characteristics.elevator instanceof context.ElevatorCharacteristic);
  assert.equal(subject.characteristics.elevator.speed, 3);
  assert.equal(subject.characteristics.elevator.minY, 1);
  assert.equal(subject.characteristics.elevator.maxY, 5);
});

test('updateAll ignora entidades almacenadas o sin elevator', function(){
  const elevator = new context.ElevatorCharacteristic({ speed:1, minY:0, maxY:4 });
  const active = entity(0, elevator);
  const stored = entity(0, new context.ElevatorCharacteristic({ speed:1, minY:0, maxY:4 }));
  stored.stored = true;
  const inactive = entity(0, null);
  const game = { entities:[active, stored, inactive] };

  context.ElevatorCharacteristic.updateAll(game, 1);
  assert.equal(active.getPosition().y, 1);
  assert.equal(stored.getPosition().y, 0);
  assert.equal(inactive.getPosition().y, 0);
});

test('cualquier entidad apoyada sube y baja con el elevator', function(){
  const elevatorCharacteristic = new context.ElevatorCharacteristic({ speed:2, minY:0, maxY:4 });
  const makeSupportEntity = function(x, y, z, width, height, characteristics){
    const subject = {
      group:{ position:{ x:x, y:y, z:z } },
      characteristics:characteristics || {},
      collision:true,
      stored:false,
      alive:true,
      velocityY:0,
      isGrounded:true,
      has:function(name){ return !!this.characteristics[name]; },
      getCharacteristic:function(name){ return this.characteristics[name]; },
      getPosition:function(){ return this.group.position; },
      setPosition:function(nextX, nextZ, nextY){ this.group.position.x = nextX; this.group.position.y = nextY; this.group.position.z = nextZ; },
      getCollisionBoundsAt:function(targetX, targetY, targetZ){
        return [{
          minX:targetX - width / 2, maxX:targetX + width / 2,
          minY:targetY, maxY:targetY + height,
          minZ:targetZ - width / 2, maxZ:targetZ + width / 2
        }];
      }
    };
    return subject;
  };
  const elevator = makeSupportEntity(0, 0, 0, 2, 1, { elevator:elevatorCharacteristic });
  const rider = makeSupportEntity(0, 1, 0, 0.5, 1, {});
  const game = Object.assign(new Game(), { entities:[elevator, rider] });

  const snapshot = game._snapshotEntitySupports();
  context.ElevatorCharacteristic.updateAll(game, 0.5);
  game._syncEntitySupports(snapshot);
  assert.equal(elevator.getPosition().y, 1);
  assert.equal(rider.getPosition().y, 2);

  const nextSnapshot = game._snapshotEntitySupports();
  elevatorCharacteristic.direction = -1;
  context.ElevatorCharacteristic.updateAll(game, 0.5);
  game._syncEntitySupports(nextSnapshot);
  assert.equal(elevator.getPosition().y, 0);
  assert.equal(rider.getPosition().y, 1);
});

test('la gravedad aterriza sobre la nueva altura del elevator sin atravesarlo', function(){
  const elevatorCharacteristic = new context.ElevatorCharacteristic({ speed:1, minY:0, maxY:4 });
  const gravity = new context.window.GravityCharacteristic({ acceleration:15 });
  const bounds = function(position, width, height){
    return [{
      minX:position.x - width / 2, maxX:position.x + width / 2,
      minY:position.y, maxY:position.y + height,
      minZ:position.z - width / 2, maxZ:position.z + width / 2
    }];
  };
  const elevator = {
    stored:false,
    alive:true,
    collision:true,
    group:{ position:{ x:0, y:0, z:0 } },
    characteristics:{ elevator:elevatorCharacteristic },
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(x, y, z){ return bounds({ x:x, y:y, z:z }, 2, 1); }
  };
  const rider = {
    stored:false,
    alive:true,
    collision:true,
    group:{ position:{ x:0, y:1.1, z:0 } },
    characteristics:{ gravity:gravity },
    velocityY:0,
    isGrounded:false,
    has:function(name){ return !!this.characteristics[name]; },
    getCharacteristic:function(name){ return this.characteristics[name]; },
    getPosition:function(){ return this.group.position; },
    getCollisionBoundsAt:function(x, y, z){ return bounds({ x:x, y:y, z:z }, 0.5, 1); }
  };
  const game = { entities:[elevator, rider] };

  context.ElevatorCharacteristic.updateAll(game, 0.1);
  context.window.GravityCharacteristic.updateAll(game, 0.1);

  assert.equal(elevator.getPosition().y, 0.1);
  assert.equal(rider.getPosition().y, 1.1);
  assert.equal(rider.isGrounded, true);
});

test('un elevator ascendente arrastra al player si colisiona con el', function(){
  const elevatorCharacteristic = new context.ElevatorCharacteristic({ speed:4, minY:0, maxY:4 });
  const makeEntity = function(y, height, characteristics){
    return {
      stored:false,
      alive:true,
      collision:true,
      group:{ position:{ x:0, y:y, z:0 } },
      characteristics:characteristics || {},
      velocityY:-2,
      isGrounded:false,
      has:function(name){ return !!this.characteristics[name]; },
      getCharacteristic:function(name){ return this.characteristics[name]; },
      getPosition:function(){ return this.group.position; },
      getCollisionBoundsAt:function(x, nextY, z){
        return [{
          minX:x - 0.5, maxX:x + 0.5,
          minY:nextY, maxY:nextY + height,
          minZ:z - 0.5, maxZ:z + 0.5
        }];
      }
    };
  };
  const elevator = makeEntity(0, 1, { elevator:elevatorCharacteristic });
  const player = makeEntity(1.1, 2, {});
  const game = { entities:[elevator, player] };

  context.ElevatorCharacteristic.updateAll(game, 0.1);

  assert.equal(elevator.getPosition().y, 0.4);
  assert.equal(player.getPosition().y, 1.4);
  assert.equal(player.velocityY, 0);
  assert.equal(player.isGrounded, true);
});

test('el sincronizador no mueve dos veces a un pasajero ya arrastrado', function(){
  const elevatorCharacteristic = new context.ElevatorCharacteristic({ speed:2, minY:0, maxY:4 });
  const makeEntity = function(y, characteristics){
    return {
      stored:false,
      alive:true,
      collision:true,
      group:{ position:{ x:0, y:y, z:0 } },
      characteristics:characteristics || {},
      velocityY:0,
      isGrounded:true,
      has:function(name){ return !!this.characteristics[name]; },
      getCharacteristic:function(name){ return this.characteristics[name]; },
      getPosition:function(){ return this.group.position; },
      setPosition:function(x, z, nextY){ this.group.position.set ? this.group.position.set(x, nextY, z) : (this.group.position.x = x, this.group.position.y = nextY, this.group.position.z = z); },
      getCollisionBoundsAt:function(x, nextY, z){
        return [{ minX:x - 0.5, maxX:x + 0.5, minY:nextY, maxY:nextY + 1, minZ:z - 0.5, maxZ:z + 0.5 }];
      }
    };
  };
  const elevator = makeEntity(0, { elevator:elevatorCharacteristic });
  const player = makeEntity(1, {});
  const game = Object.assign(new Game(), { entities:[elevator, player] });
  const snapshot = game._snapshotEntitySupports();

  context.ElevatorCharacteristic.updateAll(game, 0.5);
  game._syncEntitySupports(snapshot);

  assert.equal(elevator.getPosition().y, 1);
  assert.equal(player.getPosition().y, 2);
});
