// Recogida y persistencia de PowerUps.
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
      if(entity.has('powerUp') && this._consumedPowerUps.has(key)) entity.stored = true;
    }
    CheckpointCharacteristic.applyConsumed(this, levelName);
  };
  Game.prototype._collectPowerUps = function(){
    const levelName = this.currentLevelName || (this.level && this.level.name);
    for(const entity of this.entities){
      if(entity.stored || !entity.collision || !entity.has('navigation')) continue;
      const position = entity.getPosition();
      const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
      for(let index = 0; index < this.entities.length; index += 1){
        const item = this.entities[index];
        if(item === entity || item.stored || !item.collision || !item.has('powerUp')) continue;
        const itemPosition = item.getPosition();
        const itemBounds = item.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
        const touches = bounds.some(function(bound){
          return itemBounds.some(function(itemBound){
            return CollisionCharacteristic.overlaps2d(bound, itemBound)
              && bound.minY <= itemBound.maxY + 1e-6 && bound.maxY >= itemBound.minY - 1e-6;
          });
        });
        if(!touches) continue;
        if(!levelName) throw new Error('No se puede guardar el PowerUp sin nombre de nivel');
        entity.addPowerUp(item.getCharacteristic('powerUp'), this);
        if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
        this._consumedPowerUps.add(this._powerUpKey(levelName, index));
        item.stored = true;
        this.scene.remove(item.group);
        this._spawnPickupSmoke(itemPosition);
      }
    }
  };
})();
