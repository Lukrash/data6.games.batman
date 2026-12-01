// Resuelve el portal de destino y coloca al jugador delante, orientado al interior del nivel.
(function () {
    const ARRIVAL_CLEARANCE = 0.05;
    const INWARD_DIRECTIONS = {
        Oeste: { x: 1, z: 0 },
        Este: { x: -1, z: 0 },
        Norte: { x: 0, z: 1 },
        Sur: { x: 0, z: -1 }
    };
    class PortalCharacteristic {
        door;
        floor;
        level;
        constructor(options) {
            options = options || {};
            this.level = options.level || options.targetLevel;
            this.door = options.door;
            this.floor = options.floor;
        }
        getDestination() {
            return { level: this.level, door: this.door, floor: this.floor };
        }
        static getOptions(options, instance) {
            return instance.portal ? Object.assign({}, options, instance.portal) : options;
        }
        static _getFloorArrival(destination, entry) {
            const floor = Number(destination.floor);
            const position = entry && entry.position;
            const x = Number(position && position.x);
            const z = Number(position && position.z);
            if (!Number.isFinite(floor) || !Number.isFinite(x) || !Number.isFinite(z)) {
                throw new Error('Destino floor no válido para el nivel ' + destination.level);
            }
            return {
                position: { x: x, y: floor, z: z },
                direction: { x: 0, z: 0 }
            };
        }
        static _getArrival(destinationLevel, doorName, entityBounds, entry = null) {
            const door = destinationLevel.entities.find(function (entity) {
                return entity.type === 'Portal' && entity.name === doorName;
            });
            if (!door)
                throw new Error('Portal destino no encontrado: ' + doorName);
            const doorX = Number(door.x);
            const doorY = Number(door.y);
            const doorZ = Number(door.z);
            if (!Number.isFinite(doorX) || !Number.isFinite(doorY) || !Number.isFinite(doorZ)) {
                throw new Error('Posición del portal destino no válida: ' + doorName);
            }
            if (entry && entry.axis === 'y') {
                const sourceY = Number(entry.position && entry.position.y);
                const sourceX = Number(entry.position && entry.position.x);
                const sourceZ = Number(entry.position && entry.position.z);
                if (!Number.isFinite(sourceX) || !Number.isFinite(sourceY) || !Number.isFinite(sourceZ)
                    || (entry.direction !== 1 && entry.direction !== -1)) {
                    throw new Error('Entrada vertical no válida: ' + doorName);
                }
                const doorHeight = Number(door.height);
                if (!Number.isFinite(doorHeight) || doorHeight <= 0)
                    throw new Error('Dimensión vertical del portal destino no válida: ' + doorName);
                const verticalBounds = entityBounds.reduce(function (result, bound) {
                    if (!Number.isFinite(bound.minY) || !Number.isFinite(bound.maxY))
                        return result;
                    result.min = Math.min(result.min, bound.minY - sourceY);
                    result.max = Math.max(result.max, bound.maxY - sourceY);
                    return result;
                }, { min: Infinity, max: -Infinity });
                if (!Number.isFinite(verticalBounds.min) || !Number.isFinite(verticalBounds.max)) {
                    throw new Error('Colisión vertical del jugador no válida al entrar en ' + doorName);
                }
                return {
                    position: {
                        x: sourceX,
                        y: entry.direction > 0
                            ? doorY - verticalBounds.max - ARRIVAL_CLEARANCE
                            : doorY + doorHeight + ARRIVAL_CLEARANCE - verticalBounds.min,
                        z: sourceZ
                    },
                    direction: { x: 0, z: 0 }
                };
            }
            const sideMatch = /^Portal_(Oeste|Este|Norte|Sur)_/.exec(door.name || '');
            const direction = sideMatch && INWARD_DIRECTIONS[sideMatch[1]];
            if (!direction)
                throw new Error('Nombre de portal destino no válido: ' + doorName);
            const axis = direction.x ? 'x' : 'z';
            const doorSize = Number(direction.x ? door.width : door.depth);
            if (!Number.isFinite(doorSize) || doorSize <= 0)
                throw new Error('Dimensión del portal destino no válida: ' + doorName);
            const playerHalfExtent = entityBounds.reduce(function (maxExtent, bound) {
                const extent = (bound['max' + axis.toUpperCase()] - bound['min' + axis.toUpperCase()]) / 2;
                return Math.max(maxExtent, extent);
            }, 0);
            if (!Number.isFinite(playerHalfExtent) || playerHalfExtent <= 0)
                throw new Error('Colisión del jugador no válida al entrar en ' + doorName);
            const offset = doorSize / 2 + playerHalfExtent + ARRIVAL_CLEARANCE;
            return {
                position: {
                    x: doorX + direction.x * offset,
                    y: doorY,
                    z: doorZ + direction.z * offset
                },
                direction: direction
            };
        }
        static _crossesVertically(previousBounds, nextBounds, portalBounds, direction) {
            if (!previousBounds)
                return CollisionCharacteristic.overlapsAny(nextBounds, portalBounds);
            return nextBounds.some(function (nextBound) {
                return portalBounds.some(function (portalBound) {
                    const samePreviousBound = previousBounds.find(function (previousBound) {
                        return CollisionCharacteristic.overlaps2d(previousBound, portalBound);
                    });
                    if (!samePreviousBound || !CollisionCharacteristic.overlaps2d(nextBound, portalBound))
                        return false;
                    if (direction > 0) {
                        return samePreviousBound.maxY <= portalBound.minY && nextBound.maxY >= portalBound.minY;
                    }
                    return samePreviousBound.minY >= portalBound.maxY && nextBound.minY <= portalBound.maxY;
                });
            });
        }
        static checkEntry(game, entity, bounds, entry = null) {
            if (!entity.has('navigation'))
                return false;
            for (const portal of game.entities) {
                if (!portal.has('portal') || !portal.collision)
                    continue;
                const destination = portal.getCharacteristic('portal').getDestination();
                if (!destination || !destination.level)
                    continue;
                const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
                const collides = entry && entry.axis === 'y'
                    ? PortalCharacteristic._crossesVertically(entry.previousBounds, bounds, portalBounds, entry.direction)
                    : CollisionCharacteristic.overlapsAny(bounds, portalBounds);
                if (!collides)
                    continue;
                const destinationLevel = game.levelManager.getLevel(destination.level);
                if (!destinationLevel)
                    throw new Error('Nivel destino no encontrado: ' + destination.level);
                let arrival;
                if (destination.door) {
                    arrival = PortalCharacteristic._getArrival(destinationLevel, destination.door, bounds, entry);
                }
                else if (destination.floor !== undefined && destination.floor !== null) {
                    arrival = PortalCharacteristic._getFloorArrival(destination, entry || {
                        position: {
                            x: entity.group.position.x,
                            y: entity.group.position.y,
                            z: entity.group.position.z
                        }
                    });
                }
                else {
                    throw new Error('Portal sin destino válido para el nivel ' + destination.level);
                }
                game.loadLevel(destination.level, arrival.position, arrival.direction, { keepLives: true });
                return true;
            }
            return false;
        }
    }
    // Cambia de nivel cuando una entidad navegable entra en un portal.
    window.PortalCharacteristic = PortalCharacteristic;
})();
