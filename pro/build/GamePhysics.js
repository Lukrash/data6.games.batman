// Colisiones, soportes y movimiento inducido por el mundo.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GamePhysics');
    // Recuerda la superficie bajo cada entidad antes de mover las plataformas.
    // Traslada a las entidades apoyadas sobre plataformas que se movieron durante este frame.
    // Comprueba la colisión de una entidad con el resto de entidades del mapa (delegada en Collision).
    // Resta una vida si la entidad navegable cae fuera del nivel.
    class GamePhysicsExtension {
        _respondToDoorEntry(x, z, y, direction, dt) {
            const player = this.controlledEntity;
            if (!player || !player.collision || direction.lengthSq() === 0)
                return null;
            const playerBounds = player.getCollisionBoundsAt(x, y, z);
            for (const door of this.entities) {
                if (!door.definition || door.definition.type !== 'door' || !door.collision)
                    continue;
                const doorPosition = door.group.position;
                const doorBounds = door.getCollisionBoundsAt(doorPosition.x, doorPosition.y, doorPosition.z);
                if (!CollisionCharacteristic.overlapsAny(playerBounds, doorBounds))
                    continue;
                const rotationY = Number((door.instance.rotation || {}).y) || 0;
                const rotationRadians = rotationY * Math.PI / 180;
                const facesAlongZ = Math.abs(Math.abs(rotationY) % 180 - 90) < 1e-6;
                const towardDoorX = -Math.cos(rotationRadians);
                const towardDoorZ = Math.sin(rotationRadians);
                const directionLength = Math.hypot(direction.x, direction.z);
                if (directionLength === 0 || direction.x * towardDoorX + direction.z * towardDoorZ <= 0)
                    continue;
                if (this._doorBounceContact !== door) {
                    this.controlledEntity.group.position.x -= towardDoorX * 0.025;
                    this.controlledEntity.group.position.z -= towardDoorZ * 0.025;
                    this._doorBounceContact = door;
                }
                const axis = facesAlongZ ? 'x' : 'z';
                const offset = doorPosition[axis] - this.controlledEntity.group.position[axis];
                const speed = player.characteristics.movement.getSpeed(player) || 3;
                const shift = Math.sign(offset) * Math.min(Math.abs(offset), speed * 0.5 * dt);
                if (shift !== 0)
                    this.controlledEntity.group.position[axis] += shift;
                return door;
            }
            return null;
        }
        _snapshotEntitySupports() {
            const snapshot = new Map();
            const tolerance = 1e-6;
            for (const entity of this.entities) {
                const position = entity.getPosition();
                const record = {
                    position: { x: position.x, y: position.y, z: position.z },
                    support: null
                };
                snapshot.set(entity, record);
                if (entity.stored || !entity.collision || !entity.isGrounded)
                    continue;
                const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                if (!bounds)
                    continue;
                for (const support of this.entities) {
                    if (support === entity || support.stored || !support.collision || support.has('portal'))
                        continue;
                    const supportPosition = support.getPosition();
                    const supportBounds = support.getCollisionBoundsAt(supportPosition.x, supportPosition.y, supportPosition.z);
                    if (!supportBounds)
                        continue;
                    const touching = bounds.some(function (bound) {
                        return supportBounds.some(function (supportBound) {
                            return CollisionCharacteristic.overlaps2d(bound, supportBound)
                                && Math.abs(bound.minY - supportBound.maxY) <= tolerance;
                        });
                    });
                    if (touching) {
                        record.support = support;
                        break;
                    }
                }
            }
            return snapshot;
        }
        _syncEntitySupports(snapshot) {
            const processed = new Set();
            const processing = new Set();
            const sync = function (entity) {
                if (processed.has(entity) || processing.has(entity))
                    return;
                const record = snapshot.get(entity);
                if (!record || !record.support || entity.stored || record.support.stored)
                    return;
                processing.add(entity);
                sync(record.support);
                const supportRecord = snapshot.get(record.support);
                const supportPosition = record.support.getPosition();
                const supportStart = supportRecord ? supportRecord.position : supportPosition;
                const supportDelta = {
                    x: supportPosition.x - supportStart.x,
                    y: supportPosition.y - supportStart.y,
                    z: supportPosition.z - supportStart.z
                };
                const position = entity.getPosition();
                const movedBySelf = Math.abs(position.x - record.position.x) > 1e-6
                    || Math.abs(position.z - record.position.z) > 1e-6;
                if ((supportDelta.x || supportDelta.y || supportDelta.z) && !movedBySelf && !(entity.velocityY > 0)) {
                    const target = {
                        x: record.position.x + supportDelta.x,
                        y: record.position.y + supportDelta.y,
                        z: record.position.z + supportDelta.z
                    };
                    const bounds = entity.getCollisionBoundsAt(target.x, target.y, target.z);
                    let blocked = false;
                    if (bounds) {
                        for (const other of this.entities) {
                            if (other === entity || other === record.support || other.stored || !other.collision)
                                continue;
                            if (entity.has('navigation') && (other.has('powerUp') || other.has('checkpoint')))
                                continue;
                            const otherPosition = other.getPosition();
                            const otherBounds = other.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
                            if (otherBounds && CollisionCharacteristic.overlapsAny(bounds, otherBounds)) {
                                blocked = true;
                                break;
                            }
                        }
                    }
                    if (blocked) {
                        entity.isGrounded = false;
                        if (entity.velocityY > 0)
                            entity.velocityY = 0;
                    }
                    else {
                        entity.setPosition(target.x, target.z, target.y);
                        entity.velocityY = 0;
                        entity.isGrounded = true;
                    }
                }
                processing.delete(entity);
                processed.add(entity);
            }.bind(this);
            for (const entity of snapshot.keys())
                sync(entity);
        }
        _setNavigationEnabled(enabled) {
            for (const entity of this.entities) {
                const navigation = entity.getCharacteristic('navigation');
                if (navigation)
                    navigation.setEnabled(enabled);
            }
        }
        _entityCollides(x, z, entity, excludedEntity, canPush) {
            if (!entity.collision)
                return false;
            return entity.getCharacteristic('collision').collidesAt(this, entity, x, z, excludedEntity, canPush);
        }
        _hasNavigationEntityFallen() {
            return this.navigationEntity && this.navigationEntity.getPosition().y < -20;
        }
    }
    Game.extend(GamePhysicsExtension);
})();
