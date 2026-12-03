(function(){
  function ThrowableCharacteristic(options){
    options = options || {};
    const speed = options.speed === undefined ? 3 : Number(options.speed);
    if(!Number.isFinite(speed) || speed <= 0) throw new Error('Velocidad invalida para throwable: ' + options.speed);
    this.speed = speed;
    this.directionX = 0;
    this.directionZ = 0;
    this.moving = false;
  }
  ThrowableCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('Throwable necesita collision');
  };
  ThrowableCharacteristic.prototype.receiveImpact = function(source, dx, dz){
    if(this.moving || dx === 0 && dz === 0) return false;
    const length = Math.hypot(dx, dz);
    this.directionX = dx / length;
    this.directionZ = dz / length;
    this.moving = true;
    return true;
  };
  ThrowableCharacteristic.prototype.hit = ThrowableCharacteristic.prototype.receiveImpact;
  ThrowableCharacteristic.prototype.update = function(game, entity, dt, skipGravity){
    if(dt <= 0 || entity.stored || entity.alive === false || entity.has('elevator')) return;
    const position = entity.getPosition();
    if(this.moving){
      const moveX = this.directionX * this.speed * dt;
      const moveZ = this.directionZ * this.speed * dt;
      if(game._entityCollides(position.x + moveX, position.z + moveZ, entity, undefined, false)){
        this.moving = false;
        this.directionX = 0;
        this.directionZ = 0;
      } else {
        position.x += moveX;
        position.z += moveZ;
      }
    }
    if(!skipGravity && entity.has('gravity') && !entity.has('movement')){
      GravityCharacteristic.applyCeiling(game, entity, dt, position.x, position.z);
      const groundY = GravityCharacteristic.getGroundY(game, entity, dt, position.x, position.z);
      entity.getCharacteristic('gravity').update(entity, dt, groundY);
    }
  };
  ThrowableCharacteristic.prototype.resetState = function(){
    this.moving = false;
    this.directionX = 0;
    this.directionZ = 0;
  };
  ThrowableCharacteristic.updateAll = function(game, dt, skipGravity){
    if(dt <= 0) return;
    for(const entity of game.entities){
      if(entity.stored || entity.alive === false || !entity.has('throwable')) continue;
      entity.getCharacteristic('throwable').update(game, entity, dt, skipGravity);
    }
  };
  window.ThrowableCharacteristic = ThrowableCharacteristic;
})();
