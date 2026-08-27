(function(){
  function GravityCharacteristic(options){ this.acceleration = options.acceleration || 18; }
  GravityCharacteristic.prototype.update = function(entity, dt, groundY){
    entity.velocityY -= this.acceleration * dt;
    entity.group.position.y += entity.velocityY * dt;
    if(entity.group.position.y <= groundY){
      entity.group.position.y = groundY;
      entity.velocityY = 0;
      entity.isGrounded = true;
    }
  };
  window.GravityCharacteristic = GravityCharacteristic;
})();
