// Daño, HUD y efectos visuales temporales.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GameEffects');
    // Gestiona el daño recibido por la entidad controlada y muestra Game Over cuando corresponde.
    // Aplica la consecuencia de perder una vida una vez terminado el humo.
    // Muestra el HUD solo con un nivel en pantalla y actualiza sus valores.
    // Avanza el humo de muerte y, al terminar, ejecuta la acción pendiente.
    class GameEffectsExtension {
        onControlledEntityHit() {
            if (this.gameOver || this.dying)
                return;
            const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
            if (!life)
                return;
            life.lose();
            const player = this.controlledEntity;
            this.dying = true;
            player.group.visible = false;
            this.smoke = new SmokeEffect(player.group.position, { duration: 1 });
            this.scene.add(this.smoke.group);
            this._smokeCallback = function () {
                player.group.visible = true;
                this._finishLifeLoss(life);
            }.bind(this);
        }
        _finishLifeLoss(life) {
            if (!life.isAlive()) {
                this.gameOver = true;
                this.started = false;
                this.levelManager.unloadAllLevels();
                this.cameraManager.controls.enabled = false;
                this._setNavigationEnabled(false);
                this.mainMenu.hide();
                this.gameOverMenu.show();
                return;
            }
            this.resetLevel();
        }
        _updateHud() {
            const hud = window.Hud;
            if (!hud)
                return;
            const visible = !!(this.started && !this.gameOver && this.entities.length);
            hud.setVisible(visible);
            if (!visible)
                return;
            const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
            const shield = this.controlledEntity && this.controlledEntity.getCharacteristic('shield');
            const speedEffect = this.controlledEntity && this.controlledEntity.powerUpEffects.get('speed');
            hud.setImageState('hud-batbag', !!(this.controlledEntity && this.controlledEntity.has('carry')));
            hud.setImageState('hud-batboots', !!(this.controlledEntity && this.controlledEntity.has('jump')));
            hud.setImageState('hud-batthruster', !!(this.controlledEntity && this.controlledEntity.has('planning')));
            hud.update({
                lives: life ? life.currentLives : '-',
                maxLives: life ? life.maxLives : '-',
                shield: shield ? (shield.remaining === -1 ? '∞' : Math.max(0, Math.ceil(shield.remaining - 1e-9))) : 0,
                speed: speedEffect
                    ? (speedEffect.remaining === null ? '∞' : Math.max(0, Math.ceil(speedEffect.remaining - 1e-9)))
                    : 0,
                level: this.currentLevelName || (this.level && this.level.name) || '-'
            });
        }
        _updateSmoke(dt) {
            if (!this.smoke)
                return;
            if (this.smoke.update(dt))
                return;
            this.smoke.dispose();
            this.smoke = null;
            this.dying = false;
            const callback = this._smokeCallback;
            this._smokeCallback = null;
            if (callback)
                callback();
        }
        _spawnPickupSmoke(position) {
            if (!this.pickupSmokes)
                this.pickupSmokes = [];
            const smoke = new SmokeEffect(position, { duration: 0.65 });
            this.scene.add(smoke.group);
            this.pickupSmokes.push(smoke);
        }
        _triggerDisappearTrap(entity) {
            if (!entity || !entity.has('disappearTraps'))
                return false;
            return entity.getCharacteristic('disappearTraps').trigger(this, entity);
        }
        _collectDisappearTraps(dt) {
            for (const trapEntity of this.entities) {
                if (trapEntity.stored || !trapEntity.collision || !trapEntity.has('disappearTraps'))
                    continue;
                const trapPosition = trapEntity.getPosition();
                const trap = trapEntity.getCharacteristic('disappearTraps');
                if (trap.update(this, trapEntity, dt))
                    continue;
                const trapBounds = trap.getTriggerBoundsAt(trapEntity, trapPosition.x, trapPosition.y, trapPosition.z);
                for (const entity of this.entities) {
                    if (entity === trapEntity || entity.stored || !entity.collision)
                        continue;
                    const position = entity.getPosition();
                    const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                    const landedOnTrap = entity.isGrounded && bounds.some(function (entityBound) {
                        return trapBounds.some(function (trapBound) {
                            return CollisionCharacteristic.overlaps2d(entityBound, trapBound)
                                && Math.abs(entityBound.minY - trapBound.maxY) <= 1e-6;
                        });
                    });
                    const overlapsTrigger = CollisionCharacteristic.overlapsAny(bounds, trapBounds);
                    if (landedOnTrap || overlapsTrigger) {
                        trap.arm();
                        break;
                    }
                }
            }
        }
        _updatePickupSmokes(dt) {
            if (!this.pickupSmokes)
                return;
            for (let index = this.pickupSmokes.length - 1; index >= 0; index -= 1) {
                const smoke = this.pickupSmokes[index];
                if (smoke.update(dt))
                    continue;
                smoke.dispose();
                this.pickupSmokes.splice(index, 1);
            }
        }
    }
    Game.extend(GameEffectsExtension);
})();
