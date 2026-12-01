// Gestiona la navegación de una entidad mediante las teclas de dirección.
// El estado de las teclas es compartido para que se mantenga al cambiar de nivel y crear nuevas entidades.
(function () {
    const shared = { enabled: false, keys: { ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false }, keyOrder: [] };
    window.addEventListener('keydown', function (event) {
        if (!shared.enabled || !Object.prototype.hasOwnProperty.call(shared.keys, event.key))
            return;
        if (!shared.keys[event.key])
            shared.keyOrder.push(event.key);
        shared.keys[event.key] = true;
    });
    window.addEventListener('keyup', function (event) {
        if (!Object.prototype.hasOwnProperty.call(shared.keys, event.key))
            return;
        shared.keys[event.key] = false;
        shared.keyOrder = shared.keyOrder.filter(function (key) { return key !== event.key; });
    });
    class NavigationCharacteristic {
        enabled;
        constructor() {
            this.enabled = false;
        }
        setEnabled(enabled) {
            this.enabled = enabled;
            shared.enabled = enabled;
            if (!enabled)
                this.clear();
        }
        clear() {
            for (const key of Object.keys(shared.keys))
                shared.keys[key] = false;
            shared.keyOrder = [];
        }
        getDirection() {
            const direction = new THREE.Vector3();
            if (!this.enabled)
                return direction;
            const key = shared.keyOrder[shared.keyOrder.length - 1];
            if (key === 'ArrowUp')
                direction.z = -1;
            if (key === 'ArrowDown')
                direction.z = 1;
            if (key === 'ArrowLeft')
                direction.x = -1;
            if (key === 'ArrowRight')
                direction.x = 1;
            return direction;
        }
        turnToDirection(entity, direction) {
            if (direction.lengthSq() === 0 || !entity.has('view3d'))
                return;
            const rotation = entity.instance.rotation || {};
            const modelRotationY = THREE.MathUtils.degToRad(Number(rotation.y) || 0);
            entity.group.rotation.y = Math.atan2(direction.x, direction.z) - modelRotationY;
        }
        update(game, entity, dt) {
            let move = entity.resolveMovementDirection(this.getDirection());
            const facing = move.clone();
            const position = entity.getPosition();
            const speed = entity.characteristics.movement.getSpeed(entity);
            const nextX = position.x + move.x * speed * dt;
            const nextZ = position.z + move.z * speed * dt;
            if (game._entityCollides(nextX, position.z, entity, undefined, 'apply'))
                move.x = 0;
            if (game._entityCollides(position.x, nextZ, entity, undefined, 'apply'))
                move.z = 0;
            entity.update(move, dt, facing);
        }
    }
    // Activa o desactiva la respuesta a las teclas de dirección.
    // Borra todas las teclas retenidas, por ejemplo al abrir un menú.
    // Devuelve el vector de movimiento solicitado por las teclas actuales.
    // Mueve una entidad navegable no controlada por el bucle principal y aplica sus colisiones.
    window.NavigationCharacteristic = NavigationCharacteristic;
})();
