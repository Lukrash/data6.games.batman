// Hace que una entidad cause daño al tocar al jugador o una entidad con hurt.
(function () {
    const MARGIN = 0.05;
    class DamageCharacteristic {
        contacts;
        staminaDamage;
        constructor(options) {
            options = options || {};
            const stamina = Number(options.stamina);
            this.staminaDamage = Number.isFinite(stamina) && stamina > 0 ? stamina : 1;
            this.contacts = new Set();
        }
        update(game, entity) {
            const entityPosition = entity.getPosition();
            const entityBounds = entity.getCollisionBoundsAt(entityPosition.x, entityPosition.y, entityPosition.z);
            if (!entityBounds)
                return;
            for (const target of this.contacts) {
                if (!overlaps(entityBounds, target))
                    this.contacts.delete(target);
            }
            const player = game.controlledEntity;
            if (player && player.collision) {
                if (overlaps(entityBounds, player)) {
                    if (!this.contacts.has(player)) {
                        if (ShieldCharacteristic.isProtecting(player))
                            return;
                        registerContact(this, player);
                        if (player.has('hurt')) {
                            const stamina = player.getCharacteristic('hurt').takeDamage(player, this.staminaDamage);
                            if (stamina === 0)
                                game.onControlledEntityHit();
                        }
                        else {
                            game.onControlledEntityHit();
                        }
                    }
                    return;
                }
            }
            for (const target of game.entities) {
                if (target === entity || target === player || target.alive === false || target.stored || !target.has('hurt') || !target.collision)
                    continue;
                if (!overlaps(entityBounds, target))
                    continue;
                if (this.contacts.has(target))
                    return;
                if (ShieldCharacteristic.isProtecting(target))
                    continue;
                registerContact(this, target);
                target.getCharacteristic('hurt').takeDamage(target, this.staminaDamage);
                return;
            }
        }
        static isEnabled(value) { return value === true || (!!value && typeof value === 'object'); }
    }
    function expandBounds(bounds) {
        return bounds.map(function (b) {
            return { minX: b.minX - MARGIN, maxX: b.maxX + MARGIN, minY: b.minY - MARGIN, maxY: b.maxY, minZ: b.minZ - MARGIN, maxZ: b.maxZ + MARGIN };
        });
    }
    function overlaps(bounds, target) {
        if (!target || target.alive === false || target.stored || !target.collision)
            return false;
        const position = target.getPosition();
        const targetBounds = target.getCollisionBoundsAt(position.x, position.y, position.z);
        return !!targetBounds && CollisionCharacteristic.overlapsAny(expandBounds(targetBounds), bounds);
    }
    function registerContact(characteristic, target) {
        characteristic.contacts.add(target);
    }
    // Comprueba el contacto con el jugador o una entidad con hurt y le aplica daño.
    window.DamageCharacteristic = DamageCharacteristic;
})();
