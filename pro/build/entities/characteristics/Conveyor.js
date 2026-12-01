(function () {
    const HEADINGS = {
        north: [0, -1],
        northeast: [1, -1],
        east: [1, 0],
        southeast: [1, 1],
        south: [0, 1],
        southwest: [-1, 1],
        west: [-1, 0],
        northwest: [-1, -1]
    };
    const SUPPORT_TOLERANCE = 1e-6;
    class ConveyorCharacteristic {
        direction;
        speed;
        constructor(options) {
            options = options || {};
            const direction = String(options.direction || 'north').toLowerCase();
            if (!HEADINGS[direction])
                throw new Error('Direccion invalida para conveyor: ' + options.direction);
            const speed = options.speed === undefined ? 1.2 : Number(options.speed);
            if (!Number.isFinite(speed) || speed <= 0)
                throw new Error('Velocidad invalida para conveyor: ' + options.speed);
            this.direction = direction;
            this.speed = speed;
        }
        getDirection() {
            const heading = HEADINGS[this.direction];
            const length = Math.hypot(heading[0], heading[1]);
            return { x: heading[0] / length, z: heading[1] / length };
        }
        moveEntity(game, entity, dt) {
            const direction = this.getDirection();
            const distance = this.speed * dt;
            const moveX = direction.x * distance;
            const moveZ = direction.z * distance;
            const position = entity.getPosition();
            if (moveX && (!entity.collision || !game._entityCollides(position.x + moveX, position.z, entity, undefined, false))) {
                position.x += moveX;
            }
            if (moveZ && (!entity.collision || !game._entityCollides(position.x, position.z + moveZ, entity, undefined, false))) {
                position.z += moveZ;
            }
        }
        static isEnabled(value) { return value === true || (!!value && typeof value === 'object'); }
        static getOptions(options, instance) {
            return instance && instance.conveyor && typeof instance.conveyor === 'object'
                ? Object.assign({}, options, instance.conveyor)
                : options;
        }
        static updateAll(game, dt) {
            if (dt <= 0)
                return;
            const entities = game.entities;
            for (const entity of entities) {
                if (entity.stored || entity.alive === false || entity.isGrounded === false || entity.velocityY > 0 || !entity.collision)
                    continue;
                const position = entity.getPosition();
                const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                if (!bounds)
                    continue;
                for (const support of entities) {
                    if (support === entity || support.stored || !support.collision || !support.has('conveyor'))
                        continue;
                    const supportPosition = support.getPosition();
                    const supportBounds = support.getCollisionBoundsAt(supportPosition.x, supportPosition.y, supportPosition.z);
                    if (!supportBounds)
                        continue;
                    const isSupported = bounds.some(function (bound) {
                        return supportBounds.some(function (supportBound) {
                            return CollisionCharacteristic.overlaps2d(bound, supportBound)
                                && Math.abs(bound.minY - supportBound.maxY) <= SUPPORT_TOLERANCE;
                        });
                    });
                    if (isSupported) {
                        support.getCharacteristic('conveyor').moveEntity(game, entity, dt);
                        break;
                    }
                }
            }
        }
    }
    window.ConveyorCharacteristic = ConveyorCharacteristic;
})();
