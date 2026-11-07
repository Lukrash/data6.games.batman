(function(){
  function JumpCharacteristic(options){
    this.force = options.force || 6;
    this.phase = null;
    this.direction = null;
  }
  JumpCharacteristic.prototype.jump = function(entity){
    if(!entity.isGrounded) return;
    entity.velocityY = this.force;
    const movement = entity.getCharacteristic('movement');
    this.direction = movement ? movement.getAirDirection().clone() : null;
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
