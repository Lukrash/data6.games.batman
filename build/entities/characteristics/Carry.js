(function () {
    class CarryCharacteristic {
        storedEntities;
        constructor() { this.storedEntities = []; }
        store(game, entity) {
            if (!entity || !entity.has('storable') || entity.stored)
                return false;
            entity.stored = true;
            this.storedEntities.push(entity);
            game.scene.remove(entity.group);
            return true;
        }
        release(game, carrier) {
            const entity = this.storedEntities[this.storedEntities.length - 1];
            if (!entity)
                return false;
            const position = carrier.getPosition();
            const carrierBounds = carrier.getCollisionBoundsAt(position.x, position.y, position.z);
            const supportTolerance = 1e-6;
            const supported = carrier.isGrounded && game.entities.some(function (other) {
                if (other === carrier || other.stored || !other.collision || other.has('portal'))
                    return false;
                const otherPosition = other.getPosition();
                const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                return carrierBounds.some(function (carrierBound) {
                    return otherBounds.some(function (otherBound) {
                        return CollisionCharacteristic.overlaps2d(carrierBound, otherBound)
                            && Math.abs(carrierBound.minY - otherBound.maxY) <= supportTolerance;
                    });
                });
            });
            if (!supported)
                return false;
            const itemBounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
            let lift = null;
            for (const carrierBound of carrierBounds) {
                for (const itemBound of itemBounds) {
                    if (!CollisionCharacteristic.overlaps2d(carrierBound, itemBound))
                        continue;
                    const height = itemBound.maxY - carrierBound.minY;
                    lift = lift === null ? height : Math.max(lift, height);
                }
            }
            if (lift === null || lift < 0) {
                console.warn('No se puede colocar la entidad guardada debajo del portador.');
                return false;
            }
            const blockers = game.entities.filter(function (other) {
                if (other === carrier || other === entity || other.stored || !other.collision)
                    return false;
                const bounds = other.getCollisionBoundsAt(other.getPosition().x, other.getPosition().y, other.getPosition().z);
                return CollisionCharacteristic.overlapsAny(itemBounds, bounds);
            });
            let releaseX = position.x;
            let releaseZ = position.z;
            if (blockers.length) {
                const releaseObstacles = game.entities.filter(function (other) {
                    return other !== carrier && other !== entity && !other.stored && other.collision;
                });
                const candidateXs = [position.x];
                const candidateZs = [position.z];
                for (const other of releaseObstacles) {
                    const otherPosition = other.getPosition();
                    const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                    for (const itemBound of itemBounds) {
                        for (const otherBound of otherBounds) {
                            candidateXs.push(position.x + otherBound.minX - itemBound.maxX);
                            candidateXs.push(position.x + otherBound.maxX - itemBound.minX);
                            candidateZs.push(position.z + otherBound.minZ - itemBound.maxZ);
                            candidateZs.push(position.z + otherBound.maxZ - itemBound.minZ);
                        }
                    }
                }
                const candidates = [];
                for (const x of candidateXs) {
                    for (const z of candidateZs) {
                        const bounds = entity.getCollisionBoundsAt(x, position.y, z);
                        const blocked = releaseObstacles.some(function (other) {
                            const otherPosition = other.getPosition();
                            const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                            return CollisionCharacteristic.overlapsAny(bounds, otherBounds);
                        });
                        if (blocked)
                            continue;
                        const underCarrier = bounds.some(function (bound) {
                            return carrierBounds.some(function (carrierBound) {
                                return CollisionCharacteristic.overlaps2d(bound, carrierBound);
                            });
                        });
                        if (!underCarrier)
                            continue;
                        const supported = releaseObstacles.some(function (other) {
                            const otherPosition = other.getPosition();
                            const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                            return bounds.some(function (bound) {
                                return otherBounds.some(function (otherBound) {
                                    return CollisionCharacteristic.overlaps2d(bound, otherBound)
                                        && Math.abs(bound.minY - otherBound.maxY) <= supportTolerance;
                                });
                            });
                        });
                        if (supported) {
                            candidates.push({ x, z, distance: Math.pow(x - position.x, 2) + Math.pow(z - position.z, 2) });
                        }
                    }
                }
                candidates.sort(function (first, second) { return first.distance - second.distance; });
                if (!candidates.length) {
                    console.warn('No se puede colocar la entidad guardada: el espacio está ocupado.');
                    return false;
                }
                releaseX = candidates[0].x;
                releaseZ = candidates[0].z;
            }
            entity.setPosition(releaseX, releaseZ, position.y);
            carrier.setPosition(position.x, position.z, position.y + lift);
            carrier.velocityY = 0;
            carrier.isGrounded = true;
            entity.velocityY = 0;
            entity.stored = false;
            this.storedEntities.pop();
            game.scene.add(entity.group);
            if (carrier.has('jump'))
                carrier.perform('jump', undefined, undefined, undefined, game);
            return true;
        }
        onExpire(game) {
            for (const entity of this.storedEntities) {
                entity.stored = false;
                entity.reset();
                game.scene.add(entity.group);
            }
            this.storedEntities.length = 0;
        }
        static isEnabled(value) { return value === true; }
    }
    window.CarryCharacteristic = CarryCharacteristic;
})();
