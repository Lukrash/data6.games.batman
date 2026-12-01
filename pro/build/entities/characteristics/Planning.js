(function () {
    class PlanningCharacteristic {
        constructor() { }
        static isEnabled(value) { return value === true; }
        static resolveMovementDirection(entity, direction) {
            const jump = entity.getCharacteristic('jump');
            const phase = jump && jump.getPhase(entity);
            if (phase === 'ascending')
                return entity.has('planning') ? direction.clone() : direction.lengthSq() > 0 && jump.direction ? jump.direction.clone() : new THREE.Vector3();
            if (phase === 'falling')
                return entity.has('planning') ? direction.clone() : new THREE.Vector3();
            const movement = entity.getCharacteristic('movement');
            const airDirection = movement ? movement.getAirDirection() : new THREE.Vector3();
            return !entity.isGrounded && !entity.has('planning') ? airDirection.clone() : direction.clone();
        }
        static resolveFacing(entity, move, facing) {
            if (!entity.isGrounded && !entity.has('planning'))
                return move;
            return facing && facing.lengthSq() > 0 ? facing : move;
        }
        static canChangeDirection(entity) { return entity.isGrounded || entity.has('planning'); }
    }
    window.PlanningCharacteristic = PlanningCharacteristic;
})();
