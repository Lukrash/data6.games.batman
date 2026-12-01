(function(){
  class DisappearTrapsCharacteristic {
  delay: any;
  remaining: any;
  triggerCollision: any;
  constructor(options: any) {
    options = options || {};
    const delay = options.delay === undefined ? 0.5 : Number(options.delay);
    if(!Number.isFinite(delay) || delay < 0) throw new Error('Delay invalido para disappearTrap: ' + options.delay);
    this.delay = delay;
    this.triggerCollision = options && options.boundingBox
      ? new CollisionCharacteristic({ boundingBox: options.boundingBox })
      : null;
    this.remaining = null;
    }
  getTriggerBoundsAt(entity: any, x: number, y: number, z: number) {
    if(this.triggerCollision) return this.triggerCollision.getBoundsAt(entity, x, y, z);
    return entity.getCollisionBoundsAt(x, y, z);
  }
  arm() {
    if(this.remaining !== null) return false;
    this.remaining = this.delay;
    return true;
  }
  update(game: any, entity: any, dt: number) {
    if(this.remaining === null || !Number.isFinite(dt) || dt < 0) return false;
    this.remaining -= dt;
    if(this.remaining > 1e-9) return false;
    return this.trigger(game, entity);
  }
  trigger(game: any, entity: any) {
    if(!entity || entity.stored || !entity.has('disappearTraps')) return false;
    const position = entity.getPosition().clone();
    entity.stored = true;
    this.remaining = null;
    game.scene.remove(entity.group);
    game._spawnPickupSmoke(position);
    return true;
  }
  static isEnabled(value: any) {
    return value === true || !!(value && typeof value === 'object' && (value.boundingBox || value.delay !== undefined));
  }
}
  
  
  
  
  
  window.DisappearTrapsCharacteristic = DisappearTrapsCharacteristic;
})();
