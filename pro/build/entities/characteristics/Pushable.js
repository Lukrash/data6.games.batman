(function () {
    // Opciones: { resistance: 0..1 } (0 = se mueve como el empujador, 1 = inamovible).
    class PushableCharacteristic {
        resistance;
        constructor(options) {
            const resistance = Number(options && options.resistance) || 0;
            this.resistance = Math.min(1, Math.max(0, resistance));
        }
        push(game, entity, dx, dz, pusher, mode) {
            if (dx === 0 && dz === 0)
                return 0;
            const dryRun = mode === 'test' || mode === 'testchain';
            const chained = mode === 'chain' || mode === 'testchain';
            const fraction = chained ? 1 : 1 - this.resistance;
            if (fraction <= 0)
                return 0;
            const position = entity.group.position;
            const pushX = dx * fraction;
            const pushZ = dz * fraction;
            if (game._entityCollides(position.x + pushX, position.z + pushZ, entity, pusher, dryRun ? 'testchain' : 'chain'))
                return 0;
            if (dryRun)
                return fraction;
            position.x += pushX;
            position.z += pushZ;
            // El empujador solo avanza lo mismo que la entidad empujada para no solaparse con ella.
            if (fraction < 1) {
                pusher.group.position.x += pushX;
                pusher.group.position.z += pushZ;
                // Su movimiento se anula tras el empuje, así que se gira aquí hacia la dirección del empuje.
                const movement = pusher.getCharacteristic('movement');
                if (movement)
                    movement.turn(pusher, new THREE.Vector3(dx, 0, dz), game.dt);
            }
            return fraction;
        }
        allowsPass(game, entity, dx, dz, pusher, mode) {
            // Si el empujador ya solapa la entidad y se aleja de ella, no se empuja (evita arrastrarla).
            const from = pusher.group.position;
            const to = entity.group.position;
            if ((to.x - from.x) * dx + (to.z - from.z) * dz <= 0)
                return true;
            const pushed = this.push(game, entity, dx, dz, pusher, mode);
            return mode === 'test' ? pushed > 0 : pushed === 1;
        }
    }
    // Modos: 'apply' mueve, 'test' solo comprueba; 'chain' y 'testchain' son los empujes encadenados (sin resistencia).
    // Devuelve la fracción del movimiento aplicada o posible (0 = bloqueada).
    // Indica si el empujador puede seguir avanzando tras empujar (en 'test' basta con que se mueva algo).
    window.PushableCharacteristic = PushableCharacteristic;
})();
