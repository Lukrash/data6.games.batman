// Recogida y persistencia de PowerUps.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GamePowerUps');
    class GamePowerUpsExtension {
        _powerUpKey(levelName, index) {
            return JSON.stringify([levelName, index]);
        }
        _applyConsumedPowerUps(levelName) {
            if (!this._consumedPowerUps)
                this._consumedPowerUps = new Set();
            for (let index = 0; index < this.entities.length; index += 1) {
                const entity = this.entities[index];
                const key = this._powerUpKey(levelName, index);
                if (entity.has('powerUp') && this._consumedPowerUps.has(key))
                    entity.stored = true;
            }
            CheckpointCharacteristic.applyConsumed(this, levelName);
        }
        _commitPendingEquipment() {
            if (!this._pendingEquipmentPowerUps)
                this._pendingEquipmentPowerUps = new Map();
            if (!this._consumedPowerUps)
                this._consumedPowerUps = new Set();
            for (const key of this._pendingEquipmentPowerUps.keys())
                this._consumedPowerUps.add(key);
            this._pendingEquipmentPowerUps.clear();
        }
        _rollbackPendingEquipment() {
            if (!this._pendingEquipmentPowerUps)
                return;
            for (const [key, pending] of this._pendingEquipmentPowerUps) {
                const effect = pending.carrier.powerUpEffects.get(pending.characteristic);
                if (pending.effect && effect === pending.effect) {
                    pending.carrier.addPowerUp(new PowerUpCharacteristic({
                        action: 'remove',
                        characteristic: pending.characteristic
                    }), this);
                }
                pending.item.stored = false;
                if (pending.item.group.parent !== this.scene)
                    this.scene.add(pending.item.group);
            }
            this._pendingEquipmentPowerUps.clear();
        }
        _getCheckpointPowerUpSnapshot(entity) {
            const snapshot = entity.getPowerUpSnapshot();
            if (!this._pendingEquipmentPowerUps)
                return snapshot;
            return snapshot.filter(function (powerUp) {
                for (const pending of this._pendingEquipmentPowerUps.values()) {
                    if (pending.carrier === entity && pending.effect
                        && pending.characteristic === powerUp.characteristic
                        && entity.powerUpEffects.get(pending.characteristic) === pending.effect)
                        return false;
                }
                return true;
            }, this);
        }
        _collectPowerUps() {
            const levelName = this.currentLevelName || (this.level && this.level.name);
            for (const entity of this.entities) {
                if (entity.stored || !entity.collision || !entity.has('navigation'))
                    continue;
                const position = entity.getPosition();
                const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                for (let index = 0; index < this.entities.length; index += 1) {
                    const item = this.entities[index];
                    if (item === entity || item.stored || !item.collision || !item.has('powerUp'))
                        continue;
                    const itemPosition = item.getPosition();
                    const itemBounds = item.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
                    const touches = bounds.some(function (bound) {
                        return itemBounds.some(function (itemBound) {
                            return CollisionCharacteristic.overlaps2d(bound, itemBound)
                                && bound.minY <= itemBound.maxY + 1e-6 && bound.maxY >= itemBound.minY - 1e-6;
                        });
                    });
                    if (!touches && !(this._collisionContacts && this._collisionContacts.has(item)))
                        continue;
                    if (!levelName)
                        throw new Error('No se puede guardar el PowerUp sin nombre de nivel');
                    const powerUp = item.getCharacteristic('powerUp');
                    const previousEffect = entity.powerUpEffects.get(powerUp.characteristic);
                    entity.addPowerUp(powerUp, this);
                    if (!this._consumedPowerUps)
                        this._consumedPowerUps = new Set();
                    const key = this._powerUpKey(levelName, index);
                    if (item.definition && item.definition.type === 'equipment') {
                        if (!this._pendingEquipmentPowerUps)
                            this._pendingEquipmentPowerUps = new Map();
                        const effect = entity.powerUpEffects.get(powerUp.characteristic);
                        this._pendingEquipmentPowerUps.set(key, {
                            item: item,
                            carrier: entity,
                            characteristic: powerUp.characteristic,
                            effect: effect !== previousEffect ? effect : null
                        });
                    }
                    else {
                        this._consumedPowerUps.add(key);
                    }
                    item.stored = true;
                    this.scene.remove(item.group);
                    this._spawnPickupSmoke(itemPosition);
                }
            }
        }
    }
    Game.extend(GamePowerUpsExtension);
})();
