(function () {
    class ElevatorCharacteristic {
        direction;
        maxY;
        minY;
        speed;
        constructor(options) {
            options = options || {};
            const speed = options.speed === undefined ? 1 : Number(options.speed);
            const minY = Number(options.minY);
            const maxY = Number(options.maxY);
            if (!Number.isFinite(speed) || speed <= 0)
                throw new Error('Velocidad invalida para elevator: ' + options.speed);
            if (!Number.isFinite(minY))
                throw new Error('minY invalido para elevator: ' + options.minY);
            if (!Number.isFinite(maxY) || maxY <= minY)
                throw new Error('maxY invalido para elevator: ' + options.maxY);
            this.speed = speed;
            this.minY = minY;
            this.maxY = maxY;
            this.direction = 1;
        }
        update(entity, dt) {
            if (!Number.isFinite(dt) || dt <= 0)
                return;
            const position = entity.getPosition();
            const span = this.maxY - this.minY;
            const y = Math.max(this.minY, Math.min(this.maxY, position.y));
            const cycle = span * 2;
            const phase = this.direction > 0 ? y - this.minY : cycle - (y - this.minY);
            const nextPhase = (phase + this.speed * dt) % cycle;
            position.y = this.minY + (nextPhase <= span ? nextPhase : cycle - nextPhase);
            this.direction = nextPhase < span ? 1 : -1;
        }
        resetState() { this.direction = 1; }
        static isEnabled(value) {
            return value === true || !!(value && typeof value === 'object');
        }
        static getOptions(options, instance) {
            return instance && instance.elevator && typeof instance.elevator === 'object'
                ? Object.assign({}, options, instance.elevator)
                : options;
        }
        static updateAll(game, dt) {
            if (!Number.isFinite(dt) || dt <= 0)
                return;
            for (const entity of game.entities) {
                if (entity.stored || entity.alive === false || !entity.has('elevator'))
                    continue;
                const position = entity.getPosition();
                const previousY = position.y;
                const previousBounds = entity.collision
                    ? entity.getCollisionBoundsAt(position.x, previousY, position.z)
                    : null;
                entity.getCharacteristic('elevator').update(entity, dt);
                if (!previousBounds)
                    continue;
                const currentBounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                if (!currentBounds)
                    continue;
                const deltaY = position.y - previousY;
                if (!deltaY)
                    continue;
                for (const passenger of game.entities) {
                    if (passenger === entity || passenger.stored || passenger.alive === false || !passenger.collision)
                        continue;
                    const passengerPosition = passenger.getPosition();
                    const passengerBounds = passenger.getCollisionBoundsAt(passengerPosition.x, passengerPosition.y, passengerPosition.z);
                    if (!passengerBounds)
                        continue;
                    let wasSupported = false;
                    let sweptCollision = false;
                    let nextTop = -Infinity;
                    for (const previousBound of previousBounds) {
                        for (const currentBound of currentBounds) {
                            nextTop = Math.max(nextTop, currentBound.maxY);
                            for (const passengerBound of passengerBounds) {
                                if (!CollisionCharacteristic.overlaps2d(passengerBound, previousBound)
                                    && !CollisionCharacteristic.overlaps2d(passengerBound, currentBound))
                                    continue;
                                wasSupported = wasSupported
                                    || Math.abs(passengerBound.minY - previousBound.maxY) <= 1e-6;
                                const sweptMinY = Math.min(previousBound.minY, currentBound.minY);
                                const sweptMaxY = Math.max(previousBound.maxY, currentBound.maxY);
                                sweptCollision = sweptCollision
                                    || passengerBound.minY < sweptMaxY
                                        && passengerBound.maxY > sweptMinY;
                            }
                        }
                    }
                    if (wasSupported) {
                        passengerPosition.y += deltaY;
                        passenger.velocityY = 0;
                        passenger.isGrounded = true;
                    }
                    else if (deltaY > 0 && sweptCollision) {
                        const passengerBottom = Math.min.apply(null, passengerBounds.map(function (bound) { return bound.minY; }));
                        passengerPosition.y += nextTop - passengerBottom;
                        passenger.velocityY = 0;
                        passenger.isGrounded = true;
                    }
                }
            }
        }
    }
    window.ElevatorCharacteristic = ElevatorCharacteristic;
})();
