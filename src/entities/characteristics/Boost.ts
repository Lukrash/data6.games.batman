(function(){
  const SUPPORT_TOLERANCE = 1e-6;

  class BoostCharacteristic {
  height: any;
  constructor(options: any) {
    options = options || {};
    this.height = options.height === undefined ? 0 : Number(options.height);
    if(!Number.isFinite(this.height) || this.height < 0){
      throw new Error('Altura invalida para boost: ' + options.height);
    }
    }
  static isEnabled(value: any) { return value === true || (!!value && typeof value === 'object'); }
  static getOptions(options: any, instance: any) {
    return instance && instance.boost && typeof instance.boost === 'object'
      ? Object.assign({}, options, instance.boost)
      : options;
  }
  static getExtraHeight(game: any, entity: any) {
    if(!game || !Array.isArray(game.entities) || !entity || entity.isGrounded === false || !entity.collision) return 0;
    const position = entity.getPosition();
    const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
    if(!bounds) return 0;
    let height = 0;
    for(const support of game.entities){
      if(support === entity || support.stored || !support.collision || !support.has('boost')) continue;
      const supportPosition = support.getPosition();
      const supportBounds = support.getCollisionBoundsAt(supportPosition.x, supportPosition.y, supportPosition.z);
      if(!supportBounds) continue;
      const isSupported = bounds.some(function(bound){
        return supportBounds.some(function(supportBound){
          return window.CollisionCharacteristic.overlaps2d(bound, supportBound)
            && Math.abs(bound.minY - supportBound.maxY) <= SUPPORT_TOLERANCE;
        });
      });
      if(isSupported) height = Math.max(height, support.getCharacteristic('boost').height);
    }
    return height;
  }
}
  
  
  
  window.BoostCharacteristic = BoostCharacteristic;
})();
