(function(){
  function MovementCharacteristic(options){ this.speed = options.speed || 3; }
  MovementCharacteristic.prototype.move = function(entity, direction, dt){
    if(direction.lengthSq() === 0) return;
    const movement = direction.clone().normalize().multiplyScalar(this.speed * dt);
    entity.group.position.x += movement.x;
    entity.group.position.z += movement.z;
  };
  window.MovementCharacteristic = MovementCharacteristic;
})();
