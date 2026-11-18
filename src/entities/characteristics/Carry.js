(function(){
  function CarryCharacteristic(){ this.storedEntities = []; }
  CarryCharacteristic.isEnabled = function(value){ return value === true; };
  CarryCharacteristic.prototype.store = function(game, entity){
    if(!entity || !entity.has('storable') || entity.stored) return false;
    entity.stored = true;
    this.storedEntities.push(entity);
    game.scene.remove(entity.group);
    return true;
  };
  CarryCharacteristic.prototype.release = function(game, carrier){
    const entity = this.storedEntities[this.storedEntities.length - 1];
    if(!entity) return false;
    const position = carrier.getPosition();
    const itemBounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
    const carrierBounds = carrier.getCollisionBoundsAt(position.x, position.y, position.z);
    const supportTolerance = 1e-6;
    const supported = carrier.isGrounded && game.entities.some(function(other){
      if(other === carrier || other.stored || !other.collision || other.has('portal')) return false;
      const otherPosition = other.getPosition();
      const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
      return carrierBounds.some(function(carrierBound){
        return otherBounds.some(function(otherBound){
          return CollisionCharacteristic.overlaps2d(carrierBound, otherBound)
            && Math.abs(carrierBound.minY - otherBound.maxY) <= supportTolerance;
        });
      });
    });
    if(!supported) return false;
    let lift = null;
    for(const carrierBound of carrierBounds){
      for(const itemBound of itemBounds){
        if(!CollisionCharacteristic.overlaps2d(carrierBound, itemBound)) continue;
        const height = itemBound.maxY - carrierBound.minY;
        lift = lift === null ? height : Math.max(lift, height);
      }
    }
    if(lift === null || lift < 0){
      console.warn('No se puede colocar la entidad guardada debajo del portador.');
      return false;
    }
    entity.setPosition(position.x, position.z, position.y);
    carrier.setPosition(position.x, position.z, position.y + lift);
    carrier.velocityY = 0;
    carrier.isGrounded = true;
    entity.velocityY = 0;
    entity.stored = false;
    this.storedEntities.pop();
    game.scene.add(entity.group);
    if(carrier.has('jump')) carrier.perform('jump', undefined, undefined, undefined, game);
    return true;
  };
  CarryCharacteristic.prototype.onExpire = function(game){
    for(const entity of this.storedEntities){
      entity.stored = false;
      entity.reset();
      game.scene.add(entity.group);
    }
    this.storedEntities.length = 0;
  };
  window.CarryCharacteristic = CarryCharacteristic;
})();
