(function(){
  function MovementCharacteristic(options){
    this.speed = options.speed || 3;
    this.turnSpeed = options.turnSpeed === undefined ? 12 : options.turnSpeed;
    this.airDirection = new THREE.Vector3();
  }
  MovementCharacteristic.prototype.getAirDirection = function(){ return this.airDirection; };
  MovementCharacteristic.prototype.getSpeed = function(entity, dt){
    const jump = entity.getCharacteristic('jump');
    if(jump && !entity.isGrounded && jump.getPhase(entity) !== null && jump.distance !== null){
      if(entity.has('planning')) return jump.horizontalSpeed;
      const remaining = Math.max(0, jump.distance - jump.distanceTravelled);
      return dt > 0 ? Math.min(jump.horizontalSpeed, remaining / dt) : jump.horizontalSpeed;
    }
    if(jump && jump.getPhase(entity) === 'ascending' && jump.horizontalSpeed !== null){
      return jump.horizontalSpeed;
    }
    return this.speed * (window.SpeedCharacteristic ? window.SpeedCharacteristic.getMultiplier(entity) : 1);
  };
  MovementCharacteristic.prototype.resetState = function(){ this.airDirection.set(0, 0, 0); };
  MovementCharacteristic.prototype.move = function(entity, direction, dt, facing){
    if(entity.isGrounded) this.airDirection.copy(direction);
    const turnDirection = facing && facing.lengthSq() > 0 ? facing : direction;
    if(direction.lengthSq() > 0){
      const movement = direction.clone().normalize().multiplyScalar(this.getSpeed(entity, dt) * dt);
      entity.group.position.x += movement.x;
      entity.group.position.z += movement.z;
      const jump = entity.getCharacteristic('jump');
      if(jump && !entity.isGrounded && jump.getPhase(entity) !== null && jump.distance !== null){
        jump.distanceTravelled += movement.length();
      }
    }
    if(turnDirection.lengthSq() > 0) this.turn(entity, turnDirection, dt);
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
