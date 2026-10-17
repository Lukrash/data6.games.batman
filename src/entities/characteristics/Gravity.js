(function(){
  function GravityCharacteristic(options){ this.acceleration = options.acceleration || 18; }
  GravityCharacteristic.prototype.update = function(entity, dt, groundY){
    if(dt <= 0) return;
    entity.velocityY -= this.acceleration * dt;
    entity.group.position.y += entity.velocityY * dt;
    if(Number.isFinite(groundY) && entity.group.position.y <= groundY){
      entity.group.position.y = groundY;
      entity.velocityY = 0;
      entity.isGrounded = true;
    } else {
      entity.isGrounded = false;
    }
  };
  // Devuelve la altura de otra entidad sobre la que puede aterrizar la entidad al pasar de oldY a nextY.
  GravityCharacteristic.prototype.getLandingHeight = function(game, entity, x, z, oldY, nextY){
    if(nextY >= oldY) return null;
    const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
    const oldBounds = entity.getCollisionBoundsAt(x, oldY, z);
    if(!nextBounds || !oldBounds) return null;
    let landingY = null;
    for(const other of game.entities){
      if(other === entity || !other.collision) continue;
      const otherBounds = other.getCollisionBoundsAt(other.group.position.x, other.group.position.y, other.group.position.z);
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        for(const otherBound of otherBounds){
          if(!CollisionCharacteristic.overlaps2d(nextBound, otherBound)) continue;
          if(oldBound.minY >= otherBound.maxY && nextBound.minY <= otherBound.maxY){
            const candidate = nextY + (otherBound.maxY - nextBound.minY);
            landingY = landingY === null ? candidate : Math.max(landingY, candidate);
          }
        }
      }
    }
    return landingY;
  };
  // Altura de suelo para el frame actual si la entidad tiene gravedad (null si no hay suelo o no aplica).
  GravityCharacteristic.getGroundY = function(game, entity, dt, x, z){
    const gravity = entity.getCharacteristic('gravity');
    if(!gravity) return null;
    const y = entity.group.position.y;
    const nextY = y + (entity.velocityY - gravity.acceleration * dt) * dt;
    return gravity.getLandingHeight(game, entity, x, z, y, nextY);
  };
  window.GravityCharacteristic = GravityCharacteristic;
})();
