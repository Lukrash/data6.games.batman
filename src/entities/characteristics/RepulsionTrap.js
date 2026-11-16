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
  const SUPPORT_TOLERANCE = 1e-6;

  function RepulsionTrapCharacteristic(options){
    options = options || {};
    const direction = String(options.direction || 'north').toLowerCase();
    if(!HEADINGS[direction]) throw new Error('Direccion invalida para repulsionTrap: ' + options.direction);
    const speed = options.speed === undefined ? 1.2 : Number(options.speed);
    if(!Number.isFinite(speed) || speed <= 0) throw new Error('Velocidad invalida para repulsionTrap: ' + options.speed);
    this.direction = direction;
    this.speed = speed;
    this.activeEntities = new Set();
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
  RepulsionTrapCharacteristic.prototype.repulseEntity = function(game, entity, dt){
    const direction = this.getDirection();
    const distance = this.speed * dt;
    const moveX = direction.x * distance;
    const moveZ = direction.z * distance;
    const position = entity.getPosition();
    if(moveX && (!entity.collision || !game._entityCollides(position.x + moveX, position.z, entity, undefined, false))){
      position.x += moveX;
    }
    if(moveZ && (!entity.collision || !game._entityCollides(position.x, position.z + moveZ, entity, undefined, false))){
      position.z += moveZ;
    }
  };
  RepulsionTrapCharacteristic.prototype.supportsAtAll = function(entityBounds, trapBounds){
    return entityBounds.some(function(bound){
      return trapBounds.some(function(trapBound){
        return Math.abs(bound.minY - trapBound.maxY) <= SUPPORT_TOLERANCE
          && CollisionCharacteristic.overlaps2d(bound, trapBound);
      });
    });
  };
  RepulsionTrapCharacteristic.prototype.isPastActivationMidpoint = function(entityBounds, trapBounds){
    const entityCenter = getCenter(entityBounds);
    const trapCenter = getCenter(trapBounds);
    const direction = this.getDirection();
    return (entityCenter.x - trapCenter.x) * direction.x
      + (entityCenter.z - trapCenter.z) * direction.z < -SUPPORT_TOLERANCE;
  };
  function getCenter(bounds){
    let minX = Infinity; let maxX = -Infinity;
    let minZ = Infinity; let maxZ = -Infinity;
    for(const bound of bounds){
      minX = Math.min(minX, bound.minX);
      maxX = Math.max(maxX, bound.maxX);
      minZ = Math.min(minZ, bound.minZ);
      maxZ = Math.max(maxZ, bound.maxZ);
    }
    return { x:(minX + maxX) / 2, z:(minZ + maxZ) / 2 };
  }
  RepulsionTrapCharacteristic.updateAll = function(game, dt){
    if(dt <= 0) return;
    const entities = game.entities;
    for(const trap of entities){
      if(trap.stored || !trap.collision || !trap.has('repulsionTrap')) continue;
      const characteristic = trap.getCharacteristic('repulsionTrap');
      const trapPosition = trap.getPosition();
      const trapBounds = trap.getCollisionBoundsAt(trapPosition.x, trapPosition.y, trapPosition.z);
      if(!trapBounds) continue;
      for(const entity of entities){
        if(entity === trap) continue;
        if(entity.stored || entity.alive === false || entity.isGrounded === false || entity.velocityY > 0 || !entity.collision){
          characteristic.activeEntities.delete(entity);
          continue;
        }
        const position = entity.getPosition();
        const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
        if(!bounds){
          characteristic.activeEntities.delete(entity);
          continue;
        }
        const pastActivationMidpoint = characteristic.isPastActivationMidpoint(bounds, trapBounds);
        const isSupported = characteristic.supportsAtAll(bounds, trapBounds);
        if(characteristic.activeEntities.has(entity)){
          if(isSupported) characteristic.repulseEntity(game, entity, dt);
          else characteristic.activeEntities.delete(entity);
        } else if(isSupported && pastActivationMidpoint){
          characteristic.activeEntities.add(entity);
          characteristic.repulseEntity(game, entity, dt);
        }
      }
    }
  };
  window.RepulsionTrapCharacteristic = RepulsionTrapCharacteristic;
})();
