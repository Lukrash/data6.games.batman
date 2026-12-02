(function(){
  const HEADINGS = {
    north: [0, -1],
    northeast: [1, -1],
    east: [1, 0],
    southeast: [1, 1],
    south: [0, 1],
    southwest: [-1, 1],
    west: [-1, 0],
    northwest: [-1, -1]
  };
  function RepulsionTrapCharacteristic(options){
    options = options || {};
    const direction = String(options.direction || 'north').toLowerCase();
    if(!HEADINGS[direction]) throw new Error('Direccion invalida para repulsionTrap: ' + options.direction);
    const speed = options.speed === undefined ? 1.2 : Number(options.speed);
    if(!Number.isFinite(speed) || speed <= 0) throw new Error('Velocidad invalida para repulsionTrap: ' + options.speed);
    this.direction = direction;
    this.speed = speed;
    this.activeEntities = new Set();
    this.triggerCollision = options.boundingBox
      ? new CollisionCharacteristic({ boundingBox: options.boundingBox })
      : null;
  }
  RepulsionTrapCharacteristic.isEnabled = function(value){ return !!value && typeof value === 'object'; };
  RepulsionTrapCharacteristic.getOptions = function(options, instance){
    return instance && instance.repulsionTrap && typeof instance.repulsionTrap === 'object'
      ? Object.assign({}, options, instance.repulsionTrap)
      : options;
  };
  RepulsionTrapCharacteristic.prototype.getDirection = function(){
    const heading = HEADINGS[this.direction];
    const length = Math.hypot(heading[0], heading[1]);
    return { x:heading[0] / length, z:heading[1] / length };
  };
  RepulsionTrapCharacteristic.prototype.getTriggerBoundsAt = function(entity, x, y, z){
    if(this.triggerCollision) return this.triggerCollision.getBoundsAt(entity, x, y, z);
    return entity.getCollisionBoundsAt(x, y, z);
  };
  RepulsionTrapCharacteristic.prototype.supportsAtAll = function(entityBounds, trapBounds){
    return entityBounds.some(function(bound){
      return trapBounds.some(function(trapBound){
        return Math.abs(bound.minY - trapBound.maxY) <= 1e-6
          && CollisionCharacteristic.overlaps2d(bound, trapBound);
      });
    });
  };
  RepulsionTrapCharacteristic.prototype.repulseEntity = function(game, entity, dt){
    if(entity.has('elevator')) return;
    const direction = this.getDirection();
    const distance = this.speed * dt;
    const moveX = direction.x * distance;
    const moveZ = direction.z * distance;
    const position = entity.getPosition();
    if(moveX){
      const blocked = entity.collision && game._entityCollides(position.x + moveX, position.z, entity, undefined, false);
      if(game.levelTransitioned) return;
      if(!blocked) position.x += moveX;
    }
    if(moveZ){
      const blocked = entity.collision && game._entityCollides(position.x, position.z + moveZ, entity, undefined, false);
      if(game.levelTransitioned) return;
      if(!blocked) position.z += moveZ;
    }
  };
  RepulsionTrapCharacteristic.updateAll = function(game, dt){
    if(dt <= 0) return;
    const entities = game.entities;
    for(const trap of entities){
      if(trap.stored || !trap.collision || !trap.has('repulsionTrap')) continue;
      const characteristic = trap.getCharacteristic('repulsionTrap');
      const trapPosition = trap.getPosition();
      const trapBounds = characteristic.getTriggerBoundsAt(trap, trapPosition.x, trapPosition.y, trapPosition.z);
      if(!trapBounds || !trapBounds.length) continue;
      const supportBounds = trap.getCollisionBoundsAt(trapPosition.x, trapPosition.y, trapPosition.z);
      for(const entity of entities){
        if(entity === trap) continue;
        if(entity.stored || entity.alive === false || !entity.collision || entity.has('elevator')){
          characteristic.activeEntities.delete(entity);
          continue;
        }
        const position = entity.getPosition();
        const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
        if(!bounds){
          characteristic.activeEntities.delete(entity);
          continue;
        }
        const isSupported = characteristic.supportsAtAll(bounds, supportBounds);
        if(characteristic.activeEntities.has(entity)){
          if(isSupported && entity.isGrounded !== false && !(entity.velocityY > 0)){
            characteristic.repulseEntity(game, entity, dt);
            if(game.levelTransitioned) return;
          } else {
            characteristic.activeEntities.delete(entity);
          }
        } else if(CollisionCharacteristic.overlapsAny(bounds, trapBounds)){
          characteristic.activeEntities.add(entity);
          characteristic.repulseEntity(game, entity, dt);
          if(game.levelTransitioned) return;
        }
      }
    }
  };
  window.RepulsionTrapCharacteristic = RepulsionTrapCharacteristic;
})();
