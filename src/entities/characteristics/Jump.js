(function(){
  function JumpCharacteristic(options){
    options = options || {};
    const hasHeight = options.height !== undefined;
    this.height = hasHeight ? Number(options.height) : null;
    this.force = hasHeight ? null : (options.force === undefined ? 6.2 : Number(options.force));
    this.distance = options.distance === undefined ? null : Number(options.distance);
    this.angle = options.angle === undefined ? null : Number(options.angle);
    if(hasHeight && (!Number.isFinite(this.height) || this.height <= 0))
      throw new Error('Altura invalida para jump: ' + options.height);
    if(!hasHeight && (!Number.isFinite(this.force) || this.force <= 0))
      throw new Error('Fuerza invalida para jump: ' + options.force);
    if(this.distance !== null && (!Number.isFinite(this.distance) || this.distance < 0))
      throw new Error('Distancia invalida para jump: ' + options.distance);
    if(this.angle !== null && !JumpCharacteristic.isValidAngle(this.angle))
      throw new Error('Angulo invalido para jump: ' + options.angle);
    this.phase = null;
    this.direction = null;
    this.horizontalSpeed = null;
    this.distanceTravelled = 0;
  }
  JumpCharacteristic.isEnabled = function(value){ return value !== false; };
  JumpCharacteristic.isValidAngle = function(angle){ return Number.isFinite(angle) && angle > 0 && angle <= 90; };
  // Planning con jumpAngle sustituye al ángulo base mientras está activa.
  JumpCharacteristic.prototype.getAngle = function(entity){
    const planning = entity.getCharacteristic('planning');
    return planning && planning.jumpAngle !== null && planning.jumpAngle !== undefined ? planning.jumpAngle : this.angle;
  };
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
    const angle = this.getAngle(entity);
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
