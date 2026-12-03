(function(){
  function JumpCharacteristic(options){
    options = options || {};
    const hasHeight = options.height !== undefined;
    this.height = hasHeight ? Number(options.height) : null;
    this.force = hasHeight ? null : (options.force === undefined ? 6.2 : Number(options.force));
    this.distance = options.distance === undefined ? null : Number(options.distance);
    if(hasHeight && (!Number.isFinite(this.height) || this.height <= 0))
      throw new Error('Altura invalida para jump: ' + options.height);
    if(!hasHeight && (!Number.isFinite(this.force) || this.force <= 0))
      throw new Error('Fuerza invalida para jump: ' + options.force);
    if(this.distance !== null && (!Number.isFinite(this.distance) || this.distance < 0))
      throw new Error('Distancia invalida para jump: ' + options.distance);
    this.phase = null;
    this.direction = null;
    this.horizontalSpeed = null;
    this.distanceTravelled = 0;
  }
  JumpCharacteristic.isEnabled = function(value){ return value !== false; };
  JumpCharacteristic.prototype.jump = function(entity, direction, game){
    if(!entity.isGrounded) return;
    const gravity = entity.getCharacteristic('gravity');
    const acceleration = gravity
      ? (gravity.accelerationUp === undefined ? gravity.acceleration : gravity.accelerationUp)
      : 18;
    const jumpHeight = this.height === null
      ? this.force * this.force / (2 * acceleration)
      : this.height;
    const boostHeight = window.BoostCharacteristic && game
      ? window.BoostCharacteristic.getExtraHeight(game, entity)
      : 0;
    entity.velocityY = Math.sqrt(2 * acceleration * (jumpHeight + boostHeight));
    const planning = entity.has('planning') ? entity.getCharacteristic('planning') : null;
    const angle = planning && planning.jumpAngle !== null && planning.jumpAngle !== undefined
      ? planning.jumpAngle
      : null;
    const accelerationDown = gravity
      ? (gravity.accelerationDown === undefined ? gravity.acceleration : gravity.accelerationDown)
      : 18;
    const flightTime = entity.velocityY / acceleration
      + Math.sqrt(2 * (jumpHeight + boostHeight) / accelerationDown);
    this.horizontalSpeed = this.distance !== null
      ? this.distance / flightTime
      : angle === null
      ? null
      : angle === 90 ? 0
      : entity.velocityY / Math.tan(THREE.MathUtils.degToRad(angle));
    this.distanceTravelled = 0;
    const movement = entity.getCharacteristic('movement');
    if(direction && direction.lengthSq() > 0) this.direction = direction.clone();
    else if(entity.has('view3d')){
      const rotation = entity.instance.rotation || {};
      const angle = entity.group.rotation.y + THREE.MathUtils.degToRad(Number(rotation.y) || 0);
      this.direction = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    } else this.direction = movement ? movement.getAirDirection().clone() : null;
    this.phase = 'ascending';
    entity.isGrounded = false;
  };
  JumpCharacteristic.prototype.getPhase = function(entity){
    if(this.phase === 'ascending' && entity.velocityY <= 0) this.phase = 'falling';
    return this.phase;
  };
  JumpCharacteristic.prototype.updateState = function(entity){
    if(entity.isGrounded) this.resetState();
    else this.getPhase(entity);
  };
  JumpCharacteristic.prototype.canExpire = function(entity){
    return entity.isGrounded || this.getPhase(entity) === null;
  };
  JumpCharacteristic.prototype.resetState = function(){
    this.phase = null;
    this.direction = null;
    this.horizontalSpeed = null;
    this.distanceTravelled = 0;
  };
  window.JumpCharacteristic = JumpCharacteristic;
})();
