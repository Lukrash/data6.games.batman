(function(){
  function MovementCharacteristic(options){ this.speed = options.speed || 3; this.turnSpeed = options.turnSpeed === undefined ? 12 : options.turnSpeed; }
  MovementCharacteristic.prototype.move = function(entity, direction, dt){
    if(direction.lengthSq() === 0) return;
    const movement = direction.clone().normalize().multiplyScalar(this.speed * dt);
    entity.group.position.x += movement.x;
    entity.group.position.z += movement.z;
    this.turn(entity, direction, dt);
  };
  // Gira el modelo gradualmente hacia la dirección de avance por el camino más corto.
  MovementCharacteristic.prototype.turn = function(entity, direction, dt){
    if(!entity.has('view3d')) return;
    const rotation = entity.instance.rotation || {};
    const target = Math.atan2(direction.x, direction.z) - THREE.MathUtils.degToRad(Number(rotation.y) || 0);
    const twoPi = Math.PI * 2;
    const diff = ((target - entity.group.rotation.y + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    const step = this.turnSpeed * dt;
    entity.group.rotation.y += this.turnSpeed === 0 || Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
  };
  window.MovementCharacteristic = MovementCharacteristic;
})();
