(function(){
  function JumpCharacteristic(options){ this.force = options.force || 6; }
  JumpCharacteristic.prototype.jump = function(entity){
    if(!entity.isGrounded) return;
    entity.velocityY = this.force;
    entity.isGrounded = false;
  };
  window.JumpCharacteristic = JumpCharacteristic;
})();
