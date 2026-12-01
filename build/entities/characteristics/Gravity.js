(function () {
    class GravityCharacteristic {
        acceleration;
        constructor(options) { this.acceleration = options.acceleration || 18; }
        update(entity, dt, groundY) {
            if (dt <= 0)
                return;
            entity.velocityY -= this.acceleration * dt;
            entity.group.position.y += entity.velocityY * dt;
            if (Number.isFinite(groundY) && entity.group.position.y <= groundY) {
                entity.group.position.y = groundY;
                entity.velocityY = 0;
                entity.isGrounded = true;
            }
            else {
                entity.isGrounded = false;
            }
        }
        getLandingHeight(game, entity, x, z, oldY, nextY) {
            if (nextY >= oldY)
                return null;
            const epsilon = 1e-6;
            const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
            const oldBounds = entity.getCollisionBoundsAt(x, oldY, z);
            if (!nextBounds || !oldBounds)
                return null;
            let landingY = null;
            for (const other of game.entities) {
                if (other === entity || other.stored || !other.collision)
                    continue;
                const otherBounds = other.getCollisionBoundsAt(other.group.position.x, other.group.position.y, other.group.position.z);
                if (!otherBounds)
                    continue;
                for (let index = 0; index < nextBounds.length; index += 1) {
                    const oldBound = oldBounds[index];
                    const nextBound = nextBounds[index];
                    if (!oldBound || !nextBound)
                        continue;
                    for (const otherBound of otherBounds) {
                        if (!CollisionCharacteristic.overlaps2d(nextBound, otherBound))
                            continue;
                        if (oldBound.minY >= otherBound.maxY - epsilon
                            && nextBound.minY <= otherBound.maxY + epsilon) {
                            const candidate = nextY + (otherBound.maxY - nextBound.minY);
                            landingY = landingY === null ? candidate : Math.max(landingY, candidate);
                        }
                    }
                }
            }
            return landingY;
        }
        static getGroundY(game, entity, dt, x, z) {
            const gravity = entity.getCharacteristic('gravity');
            if (!gravity)
                return null;
            const y = entity.group.position.y;
            const nextY = y + (entity.velocityY - gravity.acceleration * dt) * dt;
            return gravity.getLandingHeight(game, entity, x, z, y, nextY);
        }
        static applyCeiling(game, entity, dt, x, z) {
            const gravity = entity.getCharacteristic('gravity');
            if (!gravity || dt <= 0 || entity.velocityY <= 0)
                return;
            const y = entity.group.position.y;
            const nextY = y + (entity.velocityY - gravity.acceleration * dt) * dt;
            if (nextY <= y)
                return;
            const oldBounds = entity.getCollisionBoundsAt(x, y, z);
            const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
            if (!oldBounds || !nextBounds)
                return;
            const epsilon = 1e-6;
            let limitY = null;
            for (const other of game.entities) {
                if (other === entity || other.stored || !other.collision)
                    continue;
                const otherPosition = other.group.position;
                if (other.has('disappearTraps')) {
                    const trap = other.getCharacteristic('disappearTraps');
                    const triggerBounds = trap.getTriggerBoundsAt(other, otherPosition.x, otherPosition.y, otherPosition.z);
                    if (CollisionCharacteristic.overlapsAny(nextBounds, triggerBounds)) {
                        trap.arm();
                    }
                }
                const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                if (!otherBounds)
                    continue;
                for (let index = 0; index < nextBounds.length; index += 1) {
                    const oldBound = oldBounds[index];
                    const nextBound = nextBounds[index];
                    if (!oldBound || !nextBound)
                        continue;
                    for (const otherBound of otherBounds) {
                        if (!CollisionCharacteristic.overlaps2d(nextBound, otherBound))
                            continue;
                        if (oldBound.maxY <= otherBound.minY + epsilon && nextBound.maxY > otherBound.minY) {
                            const candidate = nextY - (nextBound.maxY - otherBound.minY);
                            limitY = limitY === null ? candidate : Math.min(limitY, candidate);
                        }
                    }
                }
            }
            if (limitY === null)
                return;
            entity.group.position.y = Math.max(y, limitY);
            entity.velocityY = 0;
        }
        static updateAll(game, dt) {
            if (dt <= 0)
                return;
            for (const entity of game.entities) {
                if (entity.stored || entity.alive === false || !entity.has('gravity'))
                    continue;
                const position = entity.group.position;
                const gravity = entity.getCharacteristic('gravity');
                if (typeof PortalCharacteristic !== 'undefined' && gravity) {
                    const nextY = position.y + (entity.velocityY - gravity.acceleration * dt) * dt;
                    const verticalDirection = Math.sign(nextY - position.y);
                    if (verticalDirection) {
                        const previousBounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                        const nextBounds = entity.getCollisionBoundsAt(position.x, nextY, position.z);
                        if (previousBounds && nextBounds && PortalCharacteristic.checkEntry(game, entity, nextBounds, {
                            axis: 'y',
                            direction: verticalDirection,
                            position: { x: position.x, y: nextY, z: position.z },
                            previousBounds: previousBounds
                        }))
                            return;
                    }
                }
                GravityCharacteristic.applyCeiling(game, entity, dt, position.x, position.z);
                const groundY = GravityCharacteristic.getGroundY(game, entity, dt, position.x, position.z);
                gravity.update(entity, dt, groundY);
            }
        }
    }
    // Devuelve la altura de aterrizaje de una entidad al pasar de oldY a nextY.
    // Altura de suelo para el frame actual si la entidad tiene gravedad (null si no hay suelo o no aplica).
    // Si al subir la entidad golpea con la cabeza la parte inferior de otra, la detiene contra ella y anula su impulso.
    // Aplica la gravedad una sola vez por frame a todas las entidades que la declaran.
    window.GravityCharacteristic = GravityCharacteristic;
})();
