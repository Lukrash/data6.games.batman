(function () {
    // Vectores unitarios sobre el plano XZ (norte = -z, este = +x).
    const DIRECTIONS = {
        north: [0, -1], northeast: [1, -1], east: [1, 0], southeast: [1, 1],
        south: [0, 1], southwest: [-1, 1], west: [-1, 0], northwest: [-1, -1]
    };
    const ORDER_4 = ['north', 'east', 'south', 'west'];
    const ORDER_8 = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
    // Opciones: { direction: 'north', directions: 2 | 4 | 8, facingY: grados }. facingY (rotación del nivel) tiene prioridad sobre direction.
    // Con directions 2 solo se alterna entre la dirección inicial y su opuesta.
    class ChaseCharacteristic {
        available;
        current;
        directions;
        initialDirection;
        constructor(options) {
            options = options || {};
            const count = Number(options.directions);
            this.directions = count === 8 ? 8 : count === 2 ? 2 : 4;
            const searchable = this.directions === 8 ? ORDER_8 : ORDER_4;
            let initial = String(options.direction || 'north').toLowerCase();
            if (options.facingY !== undefined) {
                // Con rotación Y = a, el modelo mira hacia (sin a, cos a) en XZ.
                const a = THREE.MathUtils.degToRad(options.facingY);
                const fx = Math.sin(a), fz = Math.cos(a);
                let best = -Infinity;
                for (const name of searchable) {
                    const v = DIRECTIONS[name];
                    const dot = (v[0] * fx + v[1] * fz) / Math.hypot(v[0], v[1]);
                    if (dot > best) {
                        best = dot;
                        initial = name;
                    }
                }
            }
            if (!searchable.includes(initial))
                throw new Error('Direccion invalida para chase (' + this.directions + '): ' + options.direction);
            this.available = this.directions === 2 ? [initial, ORDER_4[(ORDER_4.indexOf(initial) + 2) % 4]] : searchable;
            this.initialDirection = initial;
            this.current = initial;
        }
        reset() { this.current = this.initialDirection; }
        getDirection() {
            const v = DIRECTIONS[this.current];
            return new THREE.Vector3(v[0], 0, v[1]).normalize();
        }
        changeDirection(isFree) {
            const candidates = this.available.filter((name) => {
                if (name === this.current)
                    return false;
                const v = DIRECTIONS[name];
                return isFree(new THREE.Vector3(v[0], 0, v[1]).normalize());
            });
            if (!candidates.length)
                return false;
            this.current = candidates[Math.floor(Math.random() * candidates.length)];
            return true;
        }
        getMove(game, entity, dt) {
            const speed = entity.characteristics.movement.getSpeed(entity);
            const position = entity.group.position;
            const nextOf = function (dir) { return { x: position.x + dir.x * speed * dt, z: position.z + dir.z * speed * dt }; };
            const isFree = function (dir) {
                const next = nextOf(dir);
                return !entity.collision || !game._entityCollides(next.x, next.z, entity, undefined, false);
            };
            let direction = entity.resolveMovementDirection(this.getDirection());
            const canChangeDirection = PlanningCharacteristic.canChangeDirection(entity);
            if (!isFree(direction) && canChangeDirection && this.changeDirection(isFree))
                direction = this.getDirection();
            const next = nextOf(direction);
            const blocked = entity.collision && game._entityCollides(next.x, next.z, entity, undefined, false);
            return blocked ? new THREE.Vector3() : direction;
        }
        update(game, entity, dt) {
            const move = this.getMove(game, entity, dt);
            entity.update(move, dt);
        }
        static getOptions(options, instance) {
            if (!instance.rotation || instance.rotation.y === undefined)
                return options;
            return Object.assign({}, options, { facingY: Number(instance.rotation.y) || 0 });
        }
    }
    // Elige al azar una direccion distinta de la actual entre las libres; devuelve false si ninguna lo esta.
    // Devuelve el movimiento del frame: sigue recto y cambia de dirección al colisionar; los Pushable cuentan como paredes.
    // Mueve la entidad un frame siguiendo getMove y aplicando la gravedad.
    window.ChaseCharacteristic = ChaseCharacteristic;
})();
