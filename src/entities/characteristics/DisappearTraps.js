(function(){
  function DisappearTrapsCharacteristic(options){
    this.triggerCollision = options && options.boundingBox
      ? new CollisionCharacteristic({ boundingBox: options.boundingBox })
      : null;
  }
  DisappearTrapsCharacteristic.isEnabled = function(value){
    return value === true || !!(value && typeof value === 'object' && value.boundingBox);
  };
  DisappearTrapsCharacteristic.prototype.getTriggerBoundsAt = function(entity, x, y, z){
    if(this.triggerCollision) return this.triggerCollision.getBoundsAt(entity, x, y, z);
    return entity.getCollisionBoundsAt(x, y, z);
  };
  DisappearTrapsCharacteristic.prototype.trigger = function(game, entity){
    if(!entity || entity.stored || !entity.has('disappearTraps')) return false;
    const position = entity.getPosition().clone();
    entity.stored = true;
    game.scene.remove(entity.group);
    game._spawnPickupSmoke(position);
    return true;
  };
  window.DisappearTrapsCharacteristic = DisappearTrapsCharacteristic;
})();
