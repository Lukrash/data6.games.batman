(function(){
  // Vectores unitarios sobre el plano XZ (norte = -z, este = +x), ordenados en sentido horario.
  const HEADINGS = [
    ['north', 0, -1], ['northeast', 1, -1], ['east', 1, 0], ['southeast', 1, 1],
    ['south', 0, 1], ['southwest', -1, 1], ['west', -1, 0], ['northwest', -1, -1]
  ];
  // Opciones: { direction: 'north', turn: 'left' | 'right' }. Ambas se pueden sobrescribir en la instancia del nivel con `patrol`.
  // La entidad avanza recto y, al colisionar, gira 45 grados siempre hacia el mismo lado hasta encontrar paso libre.
  function PatrolCharacteristic(options){
    options = options || {};
    const name = String(options.direction || 'north').toLowerCase();
    const index = HEADINGS.findIndex(function(h){ return h[0] === name; });
    if(index < 0) throw new Error('Direccion invalida para patrol: ' + options.direction);
    const turn = String(options.turn || 'right').toLowerCase();
    if(turn !== 'left' && turn !== 'right') throw new Error('Giro invalido para patrol (left o right): ' + options.turn);
    this.initialIndex = index;
    this.index = index;
    this.step = turn === 'right' ? 1 : HEADINGS.length - 1;
  }
  PatrolCharacteristic.getOptions = function(options, instance){
    return instance && instance.patrol ? Object.assign({}, options, instance.patrol) : options;
  };
  PatrolCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.has('movement')) throw new Error('patrol necesita movement');
  };
  PatrolCharacteristic.prototype.resetState = function(){ this.index = this.initialIndex; };
  PatrolCharacteristic.prototype.getDirection = function(){
    const h = HEADINGS[this.index];
    return new THREE.Vector3(h[1], 0, h[2]).normalize();
  };
  // Devuelve el movimiento del frame; gira mientras la dirección actual esté bloqueada (máximo una vuelta completa).
  PatrolCharacteristic.prototype.getMove = function(game, entity, dt){
    const speed = entity.characteristics.movement.getSpeed(entity);
    const position = entity.group.position;
    const isFree = function(dir){
      return !entity.collision || !game._entityCollides(position.x + dir.x * speed * dt, position.z + dir.z * speed * dt, entity, undefined, false);
    };
    for(let turns = 0; turns < HEADINGS.length; turns++){
      const direction = entity.resolveMovementDirection(this.getDirection());
      if(isFree(direction)) return direction;
      if(!PlanningCharacteristic.canChangeDirection(entity)) break;
      this.index = (this.index + this.step) % HEADINGS.length;
    }
    return new THREE.Vector3();
  };
  PatrolCharacteristic.prototype.update = function(game, entity, dt){
    const move = this.getMove(game, entity, dt);
    const position = entity.group.position;
    entity.update(move, dt, GravityCharacteristic.getGroundY(game, entity, dt, position.x, position.z));
  };
  window.PatrolCharacteristic = PatrolCharacteristic;
})();
