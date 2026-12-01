(function () {
    const allowed = ['jump', 'carry', 'pushable', 'planning', 'shield', 'speed'];
    class PowerUpCharacteristic {
        action;
        characteristic;
        options;
        steps;
        constructor(options) {
            if (!options || allowed.indexOf(options.characteristic) === -1) {
                throw new Error('PowerUp requiere una caracteristica valida: ' + allowed.join(', '));
            }
            const action = options.action === undefined ? 'add' : options.action;
            if (action !== 'add' && action !== 'remove') {
                throw new Error('PowerUp requiere action: add o remove');
            }
            if (action === 'add' && options.steps !== null && (!Number.isInteger(options.steps) || options.steps <= 0)) {
                throw new Error('PowerUp requiere steps: null o un numero entero positivo');
            }
            if (options.options !== undefined && (!options.options || typeof options.options !== 'object' || Array.isArray(options.options))) {
                throw new Error('Las opciones de PowerUp deben ser un objeto');
            }
            if (action === 'remove' && (options.steps !== undefined || options.options !== undefined)) {
                throw new Error('PowerUp remove no admite steps ni options');
            }
            this.characteristic = options.characteristic;
            this.action = action;
            this.options = options.options || {};
            this.steps = options.steps;
        }
        validateEntity(entity) {
            if (!entity.collision)
                throw new Error('PowerUp requiere una colision configurada');
        }
        static getOptions(options, instance) {
            return Object.assign({}, options, instance.powerUp);
        }
        static addTo(entity, powerUp, characteristicTypes, game) {
            const name = powerUp.characteristic;
            if (powerUp.action === 'remove') {
                const effect = entity.powerUpEffects.get(name);
                if (!effect)
                    return;
                if (effect.characteristic.onExpire)
                    effect.characteristic.onExpire(game);
                if (entity.characteristics[name] === effect.characteristic)
                    delete entity.characteristics[name];
                entity.powerUpEffects.delete(name);
                return;
            }
            if (entity.has(name) || entity.powerUpEffects.has(name))
                return;
            const Characteristic = characteristicTypes[name];
            if (!Characteristic)
                throw new Error('Caracteristica no definida para PowerUp: ' + name);
            const characteristic = new Characteristic(powerUp.options);
            entity.characteristics[name] = characteristic;
            entity.powerUpEffects.set(name, {
                characteristic: characteristic,
                options: Object.assign({}, powerUp.options || {}),
                remaining: powerUp.steps
            });
        }
        static advance(entity, distance, game) {
            for (const effect of entity.powerUpEffects.values()) {
                if (effect.remaining === null)
                    continue;
                if (distance > 0)
                    effect.remaining -= distance;
            }
            for (const [name, effect] of entity.powerUpEffects) {
                if (effect.remaining === null || effect.remaining > 1e-9)
                    continue;
                if (effect.characteristic.canExpire && !effect.characteristic.canExpire(entity))
                    continue;
                if (effect.characteristic.onExpire)
                    effect.characteristic.onExpire(game);
                if (entity.characteristics[name] === effect.characteristic)
                    delete entity.characteristics[name];
                entity.powerUpEffects.delete(name);
            }
        }
        static expireTimed(entity, game) {
            for (const [name, effect] of entity.powerUpEffects) {
                if (!effect.characteristic.isExpired || !effect.characteristic.isExpired())
                    continue;
                if (effect.characteristic.onExpire)
                    effect.characteristic.onExpire(game);
                if (entity.characteristics[name] === effect.characteristic)
                    delete entity.characteristics[name];
                entity.powerUpEffects.delete(name);
            }
        }
    }
    window.PowerUpCharacteristic = PowerUpCharacteristic;
})();
