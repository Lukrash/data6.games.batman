(function(){
  // Vectores unitarios sobre el plano XZ (norte = -z, este = +x).
  const DIRECTIONS = {
    north: [0, -1], northeast: [1, -1], east: [1, 0], southeast: [1, 1],
    south: [0, 1], southwest: [-1, 1], west: [-1, 0], northwest: [-1, -1]
  };
  const ORDER_4 = ['north', 'east', 'south', 'west'];
  const ORDER_8 = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  // Opciones: { direction: 'north', directions: 4 | 8, facingY: grados }. facingY (rotación del nivel) tiene prioridad sobre direction.
  function ChaseCharacteristic(options){
    options = options || {};
    this.directions = Number(options.directions) === 8 ? 8 : 4;
    this.available = this.directions === 8 ? ORDER_8 : ORDER_4;
    let initial = String(options.direction || 'north').toLowerCase();
    if(options.facingY !== undefined){
      // Con rotación Y = a, el modelo mira hacia (sin a, cos a) en XZ.
      const a = THREE.MathUtils.degToRad(options.facingY);
      const fx = Math.sin(a), fz = Math.cos(a);
      let best = -Infinity;
      for(const name of this.available){
        const v = DIRECTIONS[name];
        const dot = (v[0] * fx + v[1] * fz) / Math.hypot(v[0], v[1]);
        if(dot > best){ best = dot; initial = name; }
      }
    }
    if(!this.available.includes(initial)) throw new Error('Direccion invalida para chase (' + this.directions + '): ' + options.direction);
    this.initialDirection = initial;
    this.current = initial;
  }
  ChaseCharacteristic.prototype.reset = function(){ this.current = this.initialDirection; };
  ChaseCharacteristic.prototype.getDirection = function(){
    const v = DIRECTIONS[this.current];
    return new THREE.Vector3(v[0], 0, v[1]).normalize();
  };
  // Elige al azar una direccion distinta de la actual entre las libres; devuelve false si ninguna lo esta.
  ChaseCharacteristic.prototype.changeDirection = function(isFree){
    const candidates = this.available.filter((name) => {
      if(name === this.current) return false;
      const v = DIRECTIONS[name];
      return isFree(new THREE.Vector3(v[0], 0, v[1]).normalize());
    });
    if(!candidates.length) return false;
    this.current = candidates[Math.floor(Math.random() * candidates.length)];
    return true;
  };
  // Devuelve el movimiento del frame: sigue recto y cambia de dirección al colisionar; la entidad empuja lo que sea Pushable.
  ChaseCharacteristic.prototype.getMove = function(game, entity, dt){
    const speed = entity.characteristics.movement.speed;
    const position = entity.group.position;
    const nextOf = function(dir){ return { x: position.x + dir.x * speed * dt, z: position.z + dir.z * speed * dt }; };
    // 'test' no empuja nada, para evaluar direcciones candidatas.
    const isFree = function(dir){
      const next = nextOf(dir);
      return !entity.collision || !game._entityCollides(next.x, next.z, entity, game.controlledEntity, 'test');
    };
    let direction = this.getDirection();
    if(!isFree(direction) && this.changeDirection(isFree)) direction = this.getDirection();
    const next = nextOf(direction);
    const blocked = entity.collision && game._entityCollides(next.x, next.z, entity, game.controlledEntity, 'apply');
    return blocked ? new THREE.Vector3() : direction;
  };
  // Mueve la entidad un frame siguiendo getMove y aplicando la gravedad.
  ChaseCharacteristic.prototype.update = function(game, entity, dt){
    const move = this.getMove(game, entity, dt);
    const position = entity.group.position;
    entity.update(move, dt, GravityCharacteristic.getGroundY(game, entity, dt, position.x, position.z));
  };
  window.ChaseCharacteristic = ChaseCharacteristic;
})();
