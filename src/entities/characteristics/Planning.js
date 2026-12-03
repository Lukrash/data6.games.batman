(function(){
  function PlanningCharacteristic(options){
    options = options || {};
    this.jumpAngle = options.jumpAngle === undefined ? null : Number(options.jumpAngle);
    if(this.jumpAngle !== null && (!Number.isFinite(this.jumpAngle) || this.jumpAngle <= 0 || this.jumpAngle > 90)){
      throw new Error('Angulo invalido para planning: ' + options.jumpAngle);
    }
  }
  PlanningCharacteristic.isEnabled = function(value){ return value === true || !!value && typeof value === 'object'; };
  PlanningCharacteristic.resolveMovementDirection = function(entity, direction){
    const jump = entity.getCharacteristic('jump');
    const phase = jump && jump.getPhase(entity);
    if(!entity.isGrounded && phase && jump.distance !== null){
      return entity.has('planning') && direction.lengthSq() > 0
        ? direction.clone()
        : jump.direction ? jump.direction.clone() : new THREE.Vector3();
    }
    if(phase === 'ascending'){
      if(jump.horizontalSpeed !== null){
        return entity.has('planning') && direction.lengthSq() > 0
          ? direction.clone()
          : jump.direction ? jump.direction.clone() : new THREE.Vector3();
      }
      return entity.has('planning') ? direction.clone() : direction.lengthSq() > 0 && jump.direction ? jump.direction.clone() : new THREE.Vector3();
    }
    if(phase === 'falling') return entity.has('planning') ? direction.clone() : new THREE.Vector3();
    const movement = entity.getCharacteristic('movement');
    const airDirection = movement ? movement.getAirDirection() : new THREE.Vector3();
    return !entity.isGrounded && !entity.has('planning') ? airDirection.clone() : direction.clone();
  };
  PlanningCharacteristic.resolveFacing = function(entity, move, facing){
    if(!entity.isGrounded && !entity.has('planning')) return move;
    return facing && facing.lengthSq() > 0 ? facing : move;
  };
  PlanningCharacteristic.canChangeDirection = function(entity){ return entity.isGrounded || entity.has('planning'); };
  window.PlanningCharacteristic = PlanningCharacteristic;
})();
