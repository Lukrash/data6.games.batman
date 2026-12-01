(function(){
  class JumpCharacteristic {
  direction: any;
  force: any;
  height: any;
  phase: any;
  constructor(options: any) {
    options = options || {};
    const hasHeight = options.height !== undefined;
    this.height = hasHeight ? Number(options.height) : null;
    this.force = hasHeight ? null : (options.force === undefined ? 6.2 : Number(options.force));
    if(hasHeight && (!Number.isFinite(this.height) || this.height <= 0))
      throw new Error('Altura invalida para jump: ' + options.height);
    if(!hasHeight && (!Number.isFinite(this.force) || this.force <= 0))
      throw new Error('Fuerza invalida para jump: ' + options.force);
    this.phase = null;
    this.direction = null;
    }
  jump(entity: any, direction: any, game: any) {
    if(!entity.isGrounded) return;
    const gravity = entity.getCharacteristic('gravity');
    const acceleration = gravity ? gravity.acceleration : 18;
    const jumpHeight = this.height === null
      ? this.force * this.force / (2 * acceleration)
      : this.height;
    const boostHeight = window.BoostCharacteristic && game
      ? window.BoostCharacteristic.getExtraHeight(game, entity)
      : 0;
    entity.velocityY = Math.sqrt(2 * acceleration * (jumpHeight + boostHeight));
    const movement = entity.getCharacteristic('movement');
    if(direction && direction.lengthSq() > 0) this.direction = direction.clone();
    else if(entity.has('view3d')){
      const rotation = entity.instance.rotation || {};
      const angle = entity.group.rotation.y + THREE.MathUtils.degToRad(Number(rotation.y) || 0);
      this.direction = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    } else this.direction = movement ? movement.getAirDirection().clone() : null;
    this.phase = 'ascending';
    entity.isGrounded = false;
  }
  getPhase(entity: any) {
    if(this.phase === 'ascending' && entity.velocityY <= 0) this.phase = 'falling';
    return this.phase;
  }
  updateState(entity: any) {
    if(entity.isGrounded) this.resetState();
    else this.getPhase(entity);
  }
  canExpire(entity: any) {
    return entity.isGrounded || this.getPhase(entity) === null;
  }
  resetState() {
    this.phase = null;
    this.direction = null;
  }
  static isEnabled(value: any) { return value !== false; }
}
  
  
  
  
  
  
  window.JumpCharacteristic = JumpCharacteristic;
})();
