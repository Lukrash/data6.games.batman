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
        level;
        constructor(options) {
            options = options || {};
            this.level = options.level || options.targetLevel;
            this.door = options.door;
        }
        getDestination() {
            return { level: this.level, door: this.door };
        }
        static getOptions(options, instance) {
            return instance.portal ? Object.assign({}, options, instance.portal) : options;
        }
        static _getArrival(destinationLevel, doorName, entityBounds) {
            const door = destinationLevel.entities.find(function (entity) {
                return entity.type === 'Portal' && entity.name === doorName;
            });
            if (!door)
                throw new Error('Portal destino no encontrado: ' + doorName);
            const sideMatch = /^Portal_(Oeste|Este|Norte|Sur)_/.exec(door.name || '');
            const direction = sideMatch && INWARD_DIRECTIONS[sideMatch[1]];
            if (!direction)
                throw new Error('Nombre de portal destino no válido: ' + doorName);
            const axis = direction.x ? 'x' : 'z';
            const doorSize = Number(direction.x ? door.width : door.depth);
            if (!Number.isFinite(doorSize) || doorSize <= 0)
                throw new Error('Dimensión del portal destino no válida: ' + doorName);
            const doorX = Number(door.x);
            const doorY = Number(door.y);
            const doorZ = Number(door.z);
            if (!Number.isFinite(doorX) || !Number.isFinite(doorY) || !Number.isFinite(doorZ)) {
                throw new Error('Posición del portal destino no válida: ' + doorName);
            }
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
        static checkEntry(game, entity, bounds) {
            if (!entity.has('navigation'))
                return false;
            for (const portal of game.entities) {
                if (!portal.has('portal') || !portal.collision)
                    continue;
                const destination = portal.getCharacteristic('portal').getDestination();
                if (!destination || !destination.level)
                    continue;
                const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
                if (!CollisionCharacteristic.overlapsAny(bounds, portalBounds))
                    continue;
                const destinationLevel = game.levelManager.getLevel(destination.level);
                if (!destinationLevel)
                    throw new Error('Nivel destino no encontrado: ' + destination.level);
                const arrival = PortalCharacteristic._getArrival(destinationLevel, destination.door, bounds);
                game.loadLevel(destination.level, arrival.position, arrival.direction, { keepLives: true });
                return true;
            }
            return false;
        }
    }
    // Cambia de nivel cuando una entidad navegable entra en un portal.
    window.PortalCharacteristic = PortalCharacteristic;
})();
