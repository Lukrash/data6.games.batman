(function(){
  function GravityCharacteristic(options){
    options = options || {};
    const acceleration = options.acceleration === undefined ? 18 : options.acceleration;
    this.accelerationUp = options.accelerationUp === undefined ? acceleration : options.accelerationUp;
    this.accelerationDown = options.accelerationDown === undefined ? acceleration : options.accelerationDown;
    if(typeof this.accelerationUp !== 'number' || !Number.isFinite(this.accelerationUp) || this.accelerationUp <= 0
      || typeof this.accelerationDown !== 'number' || !Number.isFinite(this.accelerationDown) || this.accelerationDown <= 0){
      throw new Error('Gravity requiere aceleraciones numericas positivas');
    }
  }
  GravityCharacteristic.prototype.getNextVelocity = function(velocityY, dt){
    const acceleration = velocityY > 0 ? this.accelerationUp : this.accelerationDown;
    return velocityY - acceleration * dt;
  };
  GravityCharacteristic.prototype.update = function(entity, dt, groundY){
    if(dt <= 0) return;
    entity.velocityY = this.getNextVelocity(entity.velocityY, dt);
    const nextY = entity.group.position.y + entity.velocityY * dt;
    if(Number.isFinite(groundY) && nextY <= groundY){
      entity.group.position.y = groundY;
      entity.velocityY = 0;
      entity.isGrounded = true;
    } else {
      entity.group.position.y = nextY;
      entity.isGrounded = false;
    }
  };
  // Devuelve la altura de aterrizaje de cualquier entidad al pasar de oldY a nextY.
  GravityCharacteristic.prototype.getLandingHeight = function(game, entity, x, z, oldY, nextY){
    if(nextY >= oldY) return null;
    const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
    const oldBounds = entity.getCollisionBoundsAt(x, oldY, z);
    if(!nextBounds || !oldBounds) return null;
    let landingY = null;
    let landingEntities = [];
    for(const other of game.entities){
      if(other === entity || other.stored || !other.collision || other.has('portal')) continue;
      if(entity.has('navigation') && !other.has('elevator') && (other.has('checkpoint') || (other.has('showMenu') && !other.has('powerUp')) || (other.definition && other.definition.type === 'easterEgg'))) continue;
      const otherBounds = other.getCollisionBoundsAt(other.group.position.x, other.group.position.y, other.group.position.z);
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        for(const otherBound of otherBounds){
          if(!CollisionCharacteristic.overlaps2d(nextBound, otherBound)) continue;
          if(oldBound.minY >= otherBound.maxY && nextBound.minY <= otherBound.maxY){
            const candidate = nextY + (otherBound.maxY - nextBound.minY);
            if(landingY === null || candidate > landingY){
              landingY = candidate;
              landingEntities = [other];
            } else if(candidate === landingY && !landingEntities.includes(other)){
              landingEntities.push(other);
            }
          }
        }
      }
    }
    for(const other of landingEntities){
      if(other.has('powerUp')) other.getCharacteristic('powerUp').arm(entity);
      if(window.FXSoundCharacteristic){
        window.FXSoundCharacteristic.contact(game, entity, other);
        window.FXSoundCharacteristic.contact(game, other, entity);
      }
    }
    return landingY;
  };
  // Altura de suelo para el frame actual si la entidad tiene gravedad (null si no hay suelo o no aplica).
  GravityCharacteristic.getGroundY = function(game, entity, dt, x, z){
    const gravity = entity.getCharacteristic('gravity');
    if(!gravity) return null;
    const y = entity.group.position.y;
    const nextY = y + gravity.getNextVelocity(entity.velocityY, dt) * dt;
    return gravity.getLandingHeight(game, entity, x, z, y, nextY);
  };
  // Si al subir la entidad golpea con la cabeza la parte inferior de otra, la detiene contra ella y anula su impulso.
  GravityCharacteristic.applyCeiling = function(game, entity, dt, x, z){
    const gravity = entity.getCharacteristic('gravity');
    if(!gravity || dt <= 0 || entity.velocityY <= 0) return;
    const y = entity.group.position.y;
    const nextY = y + gravity.getNextVelocity(entity.velocityY, dt) * dt;
    if(nextY <= y) return;
    const oldBounds = entity.getCollisionBoundsAt(x, y, z);
    const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
    if(!oldBounds || !nextBounds) return;
    const epsilon = 1e-6;
    let limitY = null;
    let ceilingEntities = [];
    for(const other of game.entities){
      if(other === entity || other.stored || !other.collision || other.has('portal')) continue;
      if(entity.has('navigation') && !other.has('elevator') && (other.has('checkpoint') || (other.has('showMenu') && !other.has('powerUp')) || (other.definition && other.definition.type === 'easterEgg'))) continue;
      const otherPosition = other.group.position;
      if(other.has('disappearTraps')){
        const trap = other.getCharacteristic('disappearTraps');
        const triggerBounds = trap.getTriggerBoundsAt(other, otherPosition.x, otherPosition.y, otherPosition.z);
        if(CollisionCharacteristic.overlapsAny(nextBounds, triggerBounds)){
          trap.arm();
        }
      }
      const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        for(const otherBound of otherBounds){
          if(!CollisionCharacteristic.overlaps2d(nextBound, otherBound)) continue;
          if(oldBound.maxY <= otherBound.minY + epsilon && nextBound.maxY > otherBound.minY){
            const candidate = nextY - (nextBound.maxY - otherBound.minY);
            if(limitY === null || candidate < limitY){
              limitY = candidate;
              ceilingEntities = [other];
            } else if(candidate === limitY && !ceilingEntities.includes(other)){
              ceilingEntities.push(other);
            }
          }
        }
      }
    }
    if(limitY === null) return;
    for(const other of ceilingEntities){
      if(other.has('powerUp')) other.getCharacteristic('powerUp').arm(entity);
    }
    if(window.FXSoundCharacteristic){
      for(const other of ceilingEntities){
        window.FXSoundCharacteristic.contact(game, entity, other);
        window.FXSoundCharacteristic.contact(game, other, entity);
      }
    }
    entity.group.position.y = Math.max(y, limitY);
    entity.velocityY = 0;
  };
  GravityCharacteristic.updateAll = function(game, dt){
    if(dt <= 0) return;
    for(const entity of game.entities){
      if(entity.stored || entity.alive === false || !entity.has('gravity') || entity.has('elevator')) continue;
      const position = entity.getPosition();
      const gravity = entity.getCharacteristic('gravity');
      const nextY = position.y + gravity.getNextVelocity(entity.velocityY, dt) * dt;
      const currentBounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
      const nextBounds = entity.getCollisionBoundsAt(position.x, nextY, position.z);
      const sweptBounds = currentBounds && nextBounds ? nextBounds.map(function(bound, index){
        const previous = currentBounds[index];
        if(!previous) return bound;
        return Object.assign({}, bound, {
          minY:Math.min(previous.minY, bound.minY),
          maxY:Math.max(previous.maxY, bound.maxY)
        });
      }) : nextBounds;
      if(sweptBounds && typeof PortalCharacteristic !== 'undefined'
        && PortalCharacteristic.checkEntry(game, entity, sweptBounds, nextY < position.y ? currentBounds : null)){
        return;
      }
      GravityCharacteristic.applyCeiling(game, entity, dt, position.x, position.z);
      const groundY = GravityCharacteristic.getGroundY(game, entity, dt, position.x, position.z);
      entity.getCharacteristic('gravity').update(entity, dt, groundY);
    }
  };
  window.GravityCharacteristic = GravityCharacteristic;
})();
