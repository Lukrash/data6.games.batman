// Recogida y persistencia de PowerUps y easter eggs.
(function(){
  const Game = window.Game;
  if(!Game) throw new Error('Game no encontrado para GamePowerUps');
  Game.prototype._powerUpKey = function(levelName, index){
    return JSON.stringify([levelName, index]);
  };
  Game.prototype._applyConsumedPowerUps = function(levelName){
    if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
    for(let index = 0; index < this.entities.length; index += 1){
      const entity = this.entities[index];
      const key = this._powerUpKey(levelName, index);
      if((entity.has('powerUp') || (entity.definition && entity.definition.type === 'easterEgg')) && this._consumedPowerUps.has(key)) entity.stored = true;
    }
    CheckpointCharacteristic.applyConsumed(this, levelName);
    if(typeof ShowMenuCharacteristic !== 'undefined') ShowMenuCharacteristic.applyConsumed(this, levelName);
  };
  Game.prototype._commitPendingEquipment = function(){
    if(!this._pendingEquipmentPowerUps) this._pendingEquipmentPowerUps = new Map();
    if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
    for(const key of this._pendingEquipmentPowerUps.keys()) this._consumedPowerUps.add(key);
    this._pendingEquipmentPowerUps.clear();
  };
  Game.prototype._rollbackPendingEquipment = function(){
    if(!this._pendingEquipmentPowerUps) return;
    for(const pending of this._pendingEquipmentPowerUps.values()){
      for(const effect of pending.effects) pending.carrier.removePowerUpEffect(effect, this);
      pending.item.stored = false;
      if(pending.item.group.parent !== this.scene) this.scene.add(pending.item.group);
    }
    this._pendingEquipmentPowerUps.clear();
  };
  Game.prototype._getCheckpointPowerUpSnapshot = function(entity){
    const pendingEntries = new Set();
    if(this._pendingEquipmentPowerUps){
      for(const pending of this._pendingEquipmentPowerUps.values()){
        if(pending.carrier === entity) pending.effects.forEach(function(effect){ pendingEntries.add(effect.entry); });
      }
    }
    return entity.getPowerUpSnapshot(pendingEntries);
  };
  Game.prototype._collectPowerUps = function(dt){
    const levelName = this.currentLevelName || (this.level && this.level.name);
    for(let index = 0; index < this.entities.length; index += 1){
      const item = this.entities[index];
      if(item.stored || !item.has('powerUp')) continue;
      const powerUp = item.getCharacteristic('powerUp');
      if(!powerUp.collector || !Number.isFinite(dt) || dt < 0) continue;
      powerUp.remaining -= dt;
      if(powerUp.remaining > 1e-9) continue;
      this._finishPowerUpPickup(powerUp.collector, item, index, levelName, false);
      if(this.paused) return;
    }
    for(const entity of this.entities){
      if(entity.stored || !entity.collision || !entity.has('navigation')) continue;
      const position = entity.getPosition();
      const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
      for(let index = 0; index < this.entities.length; index += 1){
        const item = this.entities[index];
        const isEasterEgg = item.definition && item.definition.type === 'easterEgg';
        if(item === entity || item.stored || !item.collision || (!item.has('powerUp') && !isEasterEgg)) continue;
        if(isEasterEgg && entity !== this.controlledEntity) continue;
        const itemPosition = item.getPosition();
        const itemBounds = item.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
        const touches = bounds.some(function(bound){
          return itemBounds.some(function(itemBound){
            return CollisionCharacteristic.overlaps2d(bound, itemBound)
              && bound.minY <= itemBound.maxY + 1e-6 && bound.maxY >= itemBound.minY - 1e-6;
          });
        });
        if(!touches) continue;
        if(isEasterEgg){
          this._finishPowerUpPickup(entity, item, index, levelName, true);
          if(this.paused) return;
        } else {
          const powerUp = item.getCharacteristic('powerUp');
          if(!powerUp.collector && window.FXSoundCharacteristic) window.FXSoundCharacteristic.contact(this, entity, item);
          powerUp.arm(entity);
        }
      }
    }
  };
  Game.prototype._finishPowerUpPickup = function(entity, item, index, levelName, isEasterEgg){
    if(!levelName) throw new Error('No se puede guardar el objeto recogido sin nombre de nivel');
    if(isEasterEgg && window.FXSoundCharacteristic) window.FXSoundCharacteristic.contact(this, entity, item);
    const powerUp = isEasterEgg ? null : item.getCharacteristic('powerUp');
    const key = this._powerUpKey(levelName, index);
    const equipmentKey = item.definition && item.definition.type === 'equipment' ? key : undefined;
    const effects = powerUp ? entity.addPowerUp(powerUp, this, equipmentKey) : null;
    if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
    if(powerUp && powerUp.legacy && item.definition && item.definition.type === 'equipment'){
      if(!this._pendingEquipmentPowerUps) this._pendingEquipmentPowerUps = new Map();
      this._pendingEquipmentPowerUps.set(key, { item: item, carrier: entity, effects: effects });
    } else {
      this._consumedPowerUps.add(key);
    }
    if(this.runStats){
      if(isEasterEgg) this.runStats.collectEasterEgg(item.type, key);
      else this.runStats.collectPowerUp((item.definition && (item.definition.name || item.definition.type)) || 'powerUp', key);
    }
    item.stored = true;
    this.scene.remove(item.group);
    this._spawnPickupSmoke(item.getPosition());
    if(entity === this.controlledEntity && item.has('showMenu') && !this.paused){
      ShowMenuCharacteristic.show(this, item, index);
    }
  };
})();
