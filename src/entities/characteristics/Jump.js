(function(){
  function JumpCharacteristic(options){
    this.force = options.force || 6.2;
    this.phase = null;
    this.direction = null;
  }
  JumpCharacteristic.isEnabled = function(value){ return value !== false; };
  JumpCharacteristic.prototype.jump = function(entity, direction){
    if(!entity.isGrounded) return;
    entity.velocityY = this.force;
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
  };
  window.JumpCharacteristic = JumpCharacteristic;
})();
