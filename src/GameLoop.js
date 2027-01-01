// Bucle de actualización y sistemas por frame.
(function(){
  const Game = window.Game;
  if(!Game) throw new Error('Game no encontrado para GameLoop');
  Game.prototype._scheduleTick = function(){
    if(this._rafId !== null) return;
    const self = this;
    this._rafId = requestAnimationFrame(function(t){
      self._rafId = null;
      self._tick(t);
    });
  };
  // Ejecuta un frame de simulación, renderizado y actualización Debug.
  Game.prototype._tick = function(t){
    var dt = Math.min((t - this._last) / 1000, 0.05); this._last = t; this.dt = dt;
    if(this.paused){
      this._scheduleTick();
      return;
    }
    this.debugger.update(t);
    this._updateHud();
    if(this.levelLoading) return this._continueAfterLevelTransition(t);
    if(this.lightManager && this.lightManager.update) this.lightManager.update(dt);
    if(this.runStats && this.started && !this.gameOver && !this.dying) this.runStats.addTime(dt);
    this._updateAnimations(dt);
    this._updateSmoke(dt);
    this._updatePickupSmokes(dt);
    let supportSnapshot = null;
    if(this.started && !this.gameOver && !this.dying && this.controlledEntity){
      this._fxCollisionFrame = (this._fxCollisionFrame || 0) + 1;
      supportSnapshot = this._snapshotEntitySupports();
    }
    if(this.started && !this.gameOver && !this.dying && this.controlledEntity && !this.controlledEntity.has('elevator')){
      const navigation = this.controlledEntity.getCharacteristic('navigation');
      var move = this.controlledEntity.resolveMovementDirection(this._getCameraRelativeDirection(navigation.getDirection()));
      const facing = move.clone();
      const position = this.controlledEntity.getPosition();
      const speed = this.controlledEntity.characteristics.movement.getSpeed(this.controlledEntity, dt);
      const startX = position.x; const startZ = position.z;
      let nextX = position.x + move.x * speed * dt; let nextZ = position.z + move.z * speed * dt;
      const doorContactThisFrame = !!this._respondToDoorEntry(nextX, nextZ, position.y, move, dt);
      if(doorContactThisFrame){
        nextX = position.x + move.x * speed * dt;
        nextZ = position.z + move.z * speed * dt;
      }
      if(move.x !== 0 && this._entityCollides(nextX, position.z, this.controlledEntity, undefined, 'apply')){
        move.x = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(move.z !== 0 && this._entityCollides(position.x, nextZ, this.controlledEntity, undefined, 'apply')){
        move.z = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(!doorContactThisFrame) this._doorBounceContact = null;
      this.controlledEntity.update(move, dt, null, facing);
      this.controlledEntity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
    }
    if(this.started && !this.gameOver && !this.dying){
      this._updateNavigatedEntities(dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(typeof ConveyorCharacteristic !== 'undefined') ConveyorCharacteristic.updateAll(this, dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(typeof RepulsionTrapCharacteristic !== 'undefined') RepulsionTrapCharacteristic.updateAll(this, dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(typeof SubsidenceTrapCharacteristic !== 'undefined') SubsidenceTrapCharacteristic.updateAll(this, dt);
      this._updateShields(dt);
      if(window.FXSoundCharacteristic) window.FXSoundCharacteristic.updateContacts(this);
      this._collectDisappearTraps(dt);
      this._collectPowerUps(dt);
      CheckpointCharacteristic.collect(this);
      if(typeof ShowMenuCharacteristic !== 'undefined') ShowMenuCharacteristic.collect(this);
      this._updateEntities(dt, true);
      if(typeof ThrowableCharacteristic !== 'undefined') ThrowableCharacteristic.updateAll(this, dt, true);
      GravityCharacteristic.updateAll(this, dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(supportSnapshot) this._syncEntitySupports(supportSnapshot);
      if(typeof ElevatorCharacteristic !== 'undefined') ElevatorCharacteristic.updateAll(this, dt);
      if(this._hasNavigationEntityFallen()) this.onControlledEntityHit();
    }
    this._updateHud();
    if(this.cameraManager.controls && this.cameraManager.controls.update) this.cameraManager.controls.update(); this.renderer.render(this.scene, this.cameraManager.camera);
    this._scheduleTick();
  };
  // Renderiza el nuevo nivel y reanuda el ciclo en el siguiente frame.
  Game.prototype._continueAfterLevelTransition = function(t){
    if(this.levelLoading){
      this.renderer.render(this.scene, this.cameraManager.camera);
      this._scheduleTick();
      return;
    }
    this.levelTransitioned = false;
    this._last = t;
    this.renderer.render(this.scene, this.cameraManager.camera);
    this._scheduleTick();
  };
  Game.prototype._updateShields = function(dt){
    for(const entity of this.entities){
      if(entity.alive === false || entity.stored) continue;
      if(entity.has('shield')) entity.getCharacteristic('shield').update(dt);
      entity.expireTimedPowerUps(this, dt);
    }
  };
  // Actualiza el movimiento de persecución y el contacto con los enemigos.
  Game.prototype._updateEntities = function(dt, shieldsUpdated){
    if(!this.controlledEntity) return;
    if(!shieldsUpdated) this._updateShields(dt);
    for(const entity of this.entities){
      if(entity === this.controlledEntity || entity.alive === false || entity.stored) continue;
      if(!entity.has('elevator') && entity.has('chase')) entity.getCharacteristic('chase').update(this, entity, dt);
      if(!entity.has('elevator') && entity.has('patrol')) entity.getCharacteristic('patrol').update(this, entity, dt);
      if(entity.has('damage')) entity.getCharacteristic('damage').update(this, entity);
    }
  };
  Game.prototype._updateAnimations = function(dt){
    for(const entity of this.entities){
      if(!entity.stored && entity.has('animation')) entity.getCharacteristic('animation').update(dt);
    }
  };
  // Mueve las entidades controladas por Navigation y aplica sus colisiones.
  Game.prototype._updateNavigatedEntities = function(dt){
    for(const entity of this.entities){
      if(entity === this.controlledEntity || entity.stored || entity.has('elevator') || !entity.has('navigation') || !entity.has('movement')) continue;
      const position = entity.getPosition();
      const startX = position.x; const startZ = position.z;
      entity.getCharacteristic('navigation').update(this, entity, dt);
      if(this.levelTransitioned) return;
      entity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
    }
  };
})();
