(function(){
  function MovementCharacteristic(options){ this.speed = options.speed || 3; }
  MovementCharacteristic.prototype.move = function(entity, direction, dt){
    if(direction.lengthSq() === 0) return;
    const movement = direction.clone().normalize().multiplyScalar(this.speed * dt);
    if(entity.has('navigation')){
      const rotation = entity.instance.rotation || {};
      const modelRotationY = entity.has('view3d') ? THREE.MathUtils.degToRad(Number(rotation.y) || 0) : 0;
      entity.group.rotation.y = Math.atan2(movement.x, movement.z) - modelRotationY;
    }
    entity.group.position.x += movement.x;
    entity.group.position.z += movement.z;
  };
  window.MovementCharacteristic = MovementCharacteristic;
})();
