// Bucle de actualización y sistemas por frame.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GameLoop');
    // Ejecuta un frame de simulación, renderizado y actualización Debug.
    // Renderiza el nuevo nivel y reanuda el ciclo en el siguiente frame.
    // Actualiza el movimiento de persecución y el contacto con los enemigos.
    // Mueve las entidades controladas por Navigation y aplica sus colisiones.
    class GameLoopExtension {
        _scheduleTick() {
            if (this._rafId !== null)
                return;
            const self = this;
            this._rafId = requestAnimationFrame(function (t) {
                self._rafId = null;
                self._tick(t);
            });
        }
        _tick(t) {
            var dt = Math.min((t - this._last) / 1000, 0.05);
            this._last = t;
            this.dt = dt;
            this.debugger.update(t);
            this._updateHud();
            if (this.levelLoading)
                return this._continueAfterLevelTransition(t);
            this._updateAnimations(dt);
            this._updateSmoke(dt);
            this._updatePickupSmokes(dt);
            this._collisionContacts = new Set();
            let supportSnapshot = null;
            if (this.started && !this.gameOver && !this.dying)
                supportSnapshot = this._snapshotEntitySupports();
            if (this.started && !this.gameOver && !this.dying && this.controlledEntity) {
                const navigation = this.controlledEntity.getCharacteristic('navigation');
                var move = this.controlledEntity.resolveMovementDirection(this._getCameraRelativeDirection(navigation.getDirection()));
                const facing = move.clone();
                const position = this.controlledEntity.getPosition();
                const speed = this.controlledEntity.characteristics.movement.getSpeed(this.controlledEntity);
                const startX = position.x;
                const startZ = position.z;
                let nextX = position.x + move.x * speed * dt;
                let nextZ = position.z + move.z * speed * dt;
                const doorContactThisFrame = !!this._respondToDoorEntry(nextX, nextZ, position.y, move, dt);
                if (doorContactThisFrame) {
                    nextX = position.x + move.x * speed * dt;
                    nextZ = position.z + move.z * speed * dt;
                }
                if (move.x !== 0 && this._entityCollides(nextX, position.z, this.controlledEntity, undefined, 'apply')) {
                    move.x = 0;
                }
                if (this.levelTransitioned)
                    return this._continueAfterLevelTransition(t);
                if (move.z !== 0 && this._entityCollides(position.x, nextZ, this.controlledEntity, undefined, 'apply')) {
                    move.z = 0;
                }
                if (this.levelTransitioned)
                    return this._continueAfterLevelTransition(t);
                if (!doorContactThisFrame)
                    this._doorBounceContact = null;
                this.controlledEntity.update(move, dt, facing);
                this.controlledEntity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
            }
            if (this.started && !this.gameOver && !this.dying) {
                this._updateNavigatedEntities(dt);
                if (this.levelTransitioned)
                    return this._continueAfterLevelTransition(t);
                if (typeof ConveyorCharacteristic !== 'undefined')
                    ConveyorCharacteristic.updateAll(this, dt);
                if (typeof RepulsionTrapCharacteristic !== 'undefined')
                    RepulsionTrapCharacteristic.updateAll(this, dt);
                if (typeof SubsidenceTrapCharacteristic !== 'undefined')
                    SubsidenceTrapCharacteristic.updateAll(this, dt);
                this._updateShields(dt);
                this._collectDisappearTraps(dt);
                this._collectPowerUps();
                CheckpointCharacteristic.collect(this);
                this._updateEntities(dt, true);
                if (typeof ThrowableCharacteristic !== 'undefined')
                    ThrowableCharacteristic.updateAll(this, dt);
                if (typeof ElevatorCharacteristic !== 'undefined')
                    ElevatorCharacteristic.updateAll(this, dt);
                GravityCharacteristic.updateAll(this, dt);
                if (supportSnapshot)
                    this._syncEntitySupports(supportSnapshot);
                if (this._hasNavigationEntityFallen())
                    this.onControlledEntityHit();
            }
            this._updateHud();
            if (this.cameraManager.controls && this.cameraManager.controls.update)
                this.cameraManager.controls.update();
            this.renderer.render(this.scene, this.cameraManager.camera);
            this._scheduleTick();
        }
        _continueAfterLevelTransition(t) {
            if (this.levelLoading) {
                this.renderer.render(this.scene, this.cameraManager.camera);
                this._scheduleTick();
                return;
            }
            this.levelTransitioned = false;
            this._last = t;
            this.renderer.render(this.scene, this.cameraManager.camera);
            this._scheduleTick();
        }
        _updateShields(dt) {
            for (const entity of this.entities) {
                if (entity.alive === false || entity.stored || !entity.has('shield'))
                    continue;
                entity.getCharacteristic('shield').update(dt);
                entity.expireTimedPowerUps(this);
            }
        }
        _updateEntities(dt, shieldsUpdated) {
            if (!this.controlledEntity)
                return;
            if (!shieldsUpdated)
                this._updateShields(dt);
            for (const entity of this.entities) {
                if (entity === this.controlledEntity || entity.alive === false || entity.stored)
                    continue;
                if (entity.has('chase'))
                    entity.getCharacteristic('chase').update(this, entity, dt);
                if (entity.has('patrol'))
                    entity.getCharacteristic('patrol').update(this, entity, dt);
                if (entity.has('damage'))
                    entity.getCharacteristic('damage').update(this, entity);
            }
        }
        _updateAnimations(dt) {
            for (const entity of this.entities) {
                if (!entity.stored && entity.has('animation'))
                    entity.getCharacteristic('animation').update(dt);
            }
        }
        _updateNavigatedEntities(dt) {
            for (const entity of this.entities) {
                if (entity === this.controlledEntity || entity.stored || !entity.has('navigation') || !entity.has('movement'))
                    continue;
                const position = entity.getPosition();
                const startX = position.x;
                const startZ = position.z;
                entity.getCharacteristic('navigation').update(this, entity, dt);
                if (this.levelTransitioned)
                    return;
                entity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
            }
        }
    }
    Game.extend(GameLoopExtension);
})();
