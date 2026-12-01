(function(){
  class ThrowableCharacteristic {
  active: any;
  directionX: any;
  directionZ: any;
  speed: any;
  constructor(options: any) {
    options = options || {};
    const speed = options.speed === undefined ? 3 : Number(options.speed);
    if(!Number.isFinite(speed) || speed <= 0) throw new Error('Velocidad invalida para throwable: ' + options.speed);
    this.speed = speed;
    this.directionX = 0;
    this.directionZ = 0;
    this.active = false;
    }
  validateEntity(entity: any) {
    if(!entity.collision) throw new Error('Throwable necesita collision');
  }
  receiveImpact(source: any, dx: any, dz: any) {
    if(this.active || dx === 0 && dz === 0) return false;
    const length = Math.hypot(dx, dz);
    this.directionX = dx / length;
    this.directionZ = dz / length;
    this.active = true;
    return true;
  }
  hit(source: any, dx: any, dz: any) {
    return this.receiveImpact(source, dx, dz);
  }
  update(game: any, entity: any, dt: number) {
    if(dt <= 0 || entity.stored || entity.alive === false) return;
    const position = entity.getPosition();
    if(this.active){
      const moveX = this.directionX * this.speed * dt;
      const moveZ = this.directionZ * this.speed * dt;
      if(game._entityCollides(position.x + moveX, position.z + moveZ, entity, undefined, false)){
        this.active = false;
        this.directionX = 0;
        this.directionZ = 0;
      } else {
        position.x += moveX;
        position.z += moveZ;
      }
    }
  }
  resetState() {
    this.active = false;
    this.directionX = 0;
    this.directionZ = 0;
  }
  static updateAll(game: any, dt: number) {
    if(dt <= 0) return;
    for(const entity of game.entities){
      if(entity.stored || entity.alive === false || !entity.has('throwable')) continue;
      entity.getCharacteristic('throwable').update(game, entity, dt);
    }
  }
}
  
  window.ThrowableCharacteristic = ThrowableCharacteristic;
})();
