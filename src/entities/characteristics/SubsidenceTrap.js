(function(){
  function SubsidenceTrapCharacteristic(options){
    options = options || {};
    const delay = options.delay === undefined ? 0.5 : Number(options.delay);
    if(!Number.isFinite(delay) || delay < 0) throw new Error('Delay invalido para subsidenceTrap: ' + options.delay);
    const amountValue = options.amount === undefined
      ? options.distance === undefined
        ? options.depth === undefined
          ? options.sinkAmount
          : options.depth
        : options.distance
      : options.amount;
    const amount = amountValue === undefined ? 0.1 : Number(amountValue);
    if(!Number.isFinite(amount) || amount <= 0) throw new Error('Cantidad invalida para subsidenceTrap: ' + amountValue);
    this.delay = delay;
    this.amount = amount;
    this.triggerCollision = options.boundingBox
      ? new CollisionCharacteristic({ boundingBox: options.boundingBox })
      : null;
    this.activeEntities = new Set();
    this.pendingEntities = new Map();
  }
  SubsidenceTrapCharacteristic.isEnabled = function(value){
    return value === true || !!(value && typeof value === 'object');
  };
  SubsidenceTrapCharacteristic.getOptions = function(options, instance){
    return instance && instance.subsidenceTrap && typeof instance.subsidenceTrap === 'object'
      ? Object.assign({}, options, instance.subsidenceTrap)
      : options;
  };
  SubsidenceTrapCharacteristic.prototype.getTriggerBoundsAt = function(entity, x, y, z){
    if(this.triggerCollision) return this.triggerCollision.getBoundsAt(entity, x, y, z);
    return entity.getCollisionBoundsAt(x, y, z);
  };
  SubsidenceTrapCharacteristic.prototype.arm = function(entity){
    if(!entity || this.pendingEntities.has(entity) || this.activeEntities.has(entity)) return false;
    this.activeEntities.add(entity);
    this.pendingEntities.set(entity, this.delay);
    return true;
  };
  SubsidenceTrapCharacteristic.prototype.canSink = function(game, entity, nextY){
    const position = entity.getPosition();
    const nextBounds = entity.getCollisionBoundsAt(position.x, nextY, position.z);
    if(!nextBounds) return false;
    for(const other of game.entities){
      if(other === entity || other.stored || other.alive === false || !other.collision) continue;
      const otherPosition = other.getPosition();
      const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
      if(otherBounds && CollisionCharacteristic.overlapsAny(nextBounds, otherBounds)) return false;
    }
    return true;
  };
  SubsidenceTrapCharacteristic.prototype.sink = function(game, entity){
    if(entity.has('elevator')) return false;
    const position = entity.getPosition();
    const nextY = position.y - this.amount;
    if(!this.canSink(game, entity, nextY)) return false;
    position.y = nextY;
    return true;
  };
  SubsidenceTrapCharacteristic.prototype.update = function(game, entity, dt){
    if(!Number.isFinite(dt) || dt < 0) return;
    for(const [activator, remaining] of this.pendingEntities){
      const nextRemaining = remaining - dt;
      if(nextRemaining > 1e-9){
        this.pendingEntities.set(activator, nextRemaining);
      } else {
        this.pendingEntities.delete(activator);
        if(this.sink(game, entity)) this.activeEntities.delete(activator);
      }
    }
  };
  SubsidenceTrapCharacteristic.prototype.resetState = function(){
    this.activeEntities.clear();
    this.pendingEntities.clear();
  };
  SubsidenceTrapCharacteristic.updateAll = function(game, dt){
    for(const trapEntity of game.entities){
      if(trapEntity.stored || !trapEntity.collision || !trapEntity.has('subsidenceTrap')) continue;
      const trap = trapEntity.getCharacteristic('subsidenceTrap');
      trap.update(game, trapEntity, dt);
      const trapPosition = trapEntity.getPosition();
      const triggerBounds = trap.getTriggerBoundsAt(trapEntity, trapPosition.x, trapPosition.y, trapPosition.z);
      if(!triggerBounds || !triggerBounds.length) continue;
      const colliding = new Set();
      for(const entity of game.entities){
        if(entity === trapEntity || entity.stored || entity.alive === false || !entity.collision) continue;
        const position = entity.getPosition();
        const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
        if(bounds && CollisionCharacteristic.overlapsAny(bounds, triggerBounds)) colliding.add(entity);
      }
      for(const entity of trap.activeEntities){
        if(!colliding.has(entity) && !trap.pendingEntities.has(entity)) trap.activeEntities.delete(entity);
      }
      for(const entity of colliding) trap.arm(entity);
    }
  };
  window.SubsidenceTrapCharacteristic = SubsidenceTrapCharacteristic;
})();
