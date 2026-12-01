(function () {
    class MovementCharacteristic {
        airDirection;
        speed;
        turnSpeed;
        constructor(options) {
            this.speed = options.speed || 3;
            this.turnSpeed = options.turnSpeed === undefined ? 12 : options.turnSpeed;
            this.airDirection = new THREE.Vector3();
        }
        getAirDirection() { return this.airDirection; }
        getSpeed(entity) {
            return this.speed * (window.SpeedCharacteristic ? window.SpeedCharacteristic.getMultiplier(entity) : 1);
        }
        resetState() { this.airDirection.set(0, 0, 0); }
        move(entity, direction, dt, facing) {
            if (entity.isGrounded)
                this.airDirection.copy(direction);
            const turnDirection = facing && facing.lengthSq() > 0 ? facing : direction;
            if (direction.lengthSq() > 0) {
                const movement = direction.clone().normalize().multiplyScalar(this.getSpeed(entity) * dt);
                entity.group.position.x += movement.x;
                entity.group.position.z += movement.z;
            }
            if (turnDirection.lengthSq() > 0)
                this.turn(entity, turnDirection, dt);
        }
        turn(entity, direction, dt) {
            if (!entity.has('view3d'))
                return;
            const rotation = entity.instance.rotation || {};
            const target = Math.atan2(direction.x, direction.z) - THREE.MathUtils.degToRad(Number(rotation.y) || 0);
            const twoPi = Math.PI * 2;
            const diff = ((target - entity.group.rotation.y + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
            const step = this.turnSpeed * dt;
            entity.group.rotation.y += this.turnSpeed === 0 || Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
        }
    }
    // Gira el modelo gradualmente hacia la dirección de avance por el camino más corto.
    window.MovementCharacteristic = MovementCharacteristic;
})();
