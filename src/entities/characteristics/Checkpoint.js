(function(){
  const CHECKPOINT_COOKIE = 'batman-checkpoint';
  function CheckpointCharacteristic(){}
  CheckpointCharacteristic.isEnabled = function(value){ return value === true; };
  CheckpointCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('Checkpoint requiere una colision configurada');
  };
  CheckpointCharacteristic.isValid = function(checkpoint){
    const isNumber = Number.isFinite;
    if(!checkpoint || typeof checkpoint.level !== 'string' || !checkpoint.level
      || !checkpoint.position || !checkpoint.rotation
      || !isNumber(checkpoint.position.x) || !isNumber(checkpoint.position.y) || !isNumber(checkpoint.position.z)
      || !isNumber(checkpoint.rotation.x) || !isNumber(checkpoint.rotation.y) || !isNumber(checkpoint.rotation.z)
      || !Number.isInteger(checkpoint.lives) || checkpoint.lives <= 0
      || !Array.isArray(checkpoint.powerUps) || !Array.isArray(checkpoint.consumedPowerUps)) return false;
    if(checkpoint.runStats !== undefined){
      const stats = checkpoint.runStats;
      if(!stats || !Array.isArray(stats.visitedRooms) || !stats.visitedRooms.every(function(room){ return typeof room === 'string'; })
        || !Array.isArray(stats.collectedPowerUpKeys) || !stats.collectedPowerUpKeys.every(function(key){ return typeof key === 'string'; })
        || !Array.isArray(stats.collectedPowerUps) || !stats.collectedPowerUps.every(function(name){ return typeof name === 'string'; })
        || (stats.collectedEasterEggKeys !== undefined && (!Array.isArray(stats.collectedEasterEggKeys) || !stats.collectedEasterEggKeys.every(function(key){ return typeof key === 'string'; })))
        || (stats.collectedEasterEggs !== undefined && (!Array.isArray(stats.collectedEasterEggs) || !stats.collectedEasterEggs.every(function(name){ return typeof name === 'string'; })))
        || (stats.collectedEasterEggKeys === undefined) !== (stats.collectedEasterEggs === undefined)
        || !isNumber(stats.elapsedSeconds) || stats.elapsedSeconds < 0) return false;
    }
    if(checkpoint.entryPoint !== null && checkpoint.entryPoint !== undefined){
      const direction = checkpoint.entryPoint.direction;
      if(direction && (!isNumber(direction.x) || !isNumber(direction.z))) return false;
    }
    return checkpoint.powerUps.every(function(powerUp){
      return powerUp && typeof powerUp.characteristic === 'string' && typeof powerUp.fixed === 'boolean'
        && !!powerUp.options && typeof powerUp.options === 'object'
        && (powerUp.fixed ? powerUp.remaining === null : isNumber(powerUp.remaining));
    }) && checkpoint.consumedPowerUps.every(function(key){ return typeof key === 'string'; });
  };
  CheckpointCharacteristic.readSaved = function(){
    if(!window.Helper) throw new Error('Helper de cookies no encontrado');
    if(window.Helper.getCookieConsent() !== 'accepted') return null;
    let checkpoint;
    try {
      checkpoint = window.Helper.getCookie(CHECKPOINT_COOKIE);
    } catch(error){
      console.error('No se pudo leer el checkpoint guardado', error);
      window.Helper.deleteCookie(CHECKPOINT_COOKIE);
      return null;
    }
    if(checkpoint === null) return null;
    if(CheckpointCharacteristic.isValid(checkpoint)) return checkpoint;
    console.error('El checkpoint guardado no tiene un formato valido');
    window.Helper.deleteCookie(CHECKPOINT_COOKIE);
    return null;
  };
  CheckpointCharacteristic.chooseCookieConsent = function(game, allowed){
    if(!window.Helper) throw new Error('Helper de cookies no encontrado');
    window.Helper.setCookieConsent(allowed);
    if(allowed){
      game.checkpoint = CheckpointCharacteristic.readSaved();
    } else {
      window.Helper.deleteCookie(CHECKPOINT_COOKIE);
      game.checkpoint = null;
    }
    if(game.mainMenu) game.mainMenu.setEntityVisible('continue-checkpoint', !!game.checkpoint);
  };
  CheckpointCharacteristic.initialize = function(game){
    game._consumedCheckpoints = new Set();
    game.mainMenu.setAction('continueCheckpoint', function(){ CheckpointCharacteristic.continueGame(game); });
    game.checkpoint = CheckpointCharacteristic.readSaved();
    game.mainMenu.setEntityVisible('continue-checkpoint', !!game.checkpoint);
  };
  CheckpointCharacteristic.startNewGame = function(game){
    game.checkpoint = null;
    if(window.Helper) window.Helper.deleteCookie(CHECKPOINT_COOKIE);
    if(game.mainMenu) game.mainMenu.setEntityVisible('continue-checkpoint', false);
  };
  CheckpointCharacteristic.restore = function(game, checkpoint){
    game.gameOver = false;
    game.gameOverMenu.hide();
    game.mainMenu.hide();
    game._consumedPowerUps = new Set(checkpoint.consumedPowerUps || []);
    if(checkpoint.entryPoint){
      game.loadLevel(checkpoint.level, checkpoint.position, checkpoint.entryPoint.direction);
    } else {
      game.loadLevel(checkpoint.level);
    }
    if(game.runStats && checkpoint.runStats) game.runStats.restore(checkpoint.runStats);
    const player = game.controlledEntity;
    if(!player) throw new Error('No se pudo restaurar el jugador del checkpoint');
    const life = player.getCharacteristic('life');
    if(!life) throw new Error('El jugador del checkpoint no tiene vidas');
    if(!checkpoint.entryPoint) player.setPosition(checkpoint.position.x, checkpoint.position.z, checkpoint.position.y);
    if(!checkpoint.entryPoint || !checkpoint.entryPoint.direction){
      player.group.rotation.set(
        checkpoint.rotation.x,
        checkpoint.rotation.y,
        checkpoint.rotation.z
      );
    }
    player.velocityY = 0;
    player.isGrounded = true;
    life.currentLives = checkpoint.lives;
    player.restorePowerUps(checkpoint.powerUps);
    game.checkpoint = checkpoint;
    game.cameraManager.reset();
    game.started = true;
    if(window.MusicManager) window.MusicManager.play('game');
    game.cameraManager.controls.enabled = true;
    game._setNavigationEnabled(true);
    game._scheduleTick();
  };
  CheckpointCharacteristic.continueGame = function(game){
    if(game.started || game.gameOver) return;
    const checkpoint = game.checkpoint || CheckpointCharacteristic.readSaved();
    if(!checkpoint){
      game.mainMenu.setEntityVisible('continue-checkpoint', false);
      return;
    }
    CheckpointCharacteristic.restore(game, checkpoint);
  };
  CheckpointCharacteristic.applyConsumed = function(game, levelName){
    if(!game._consumedCheckpoints) game._consumedCheckpoints = new Set();
    for(let index = 0; index < game.entities.length; index += 1){
      const entity = game.entities[index];
      if(entity.has('checkpoint') && game._consumedCheckpoints.has(game._powerUpKey(levelName, index))) entity.stored = true;
    }
  };
  CheckpointCharacteristic.collect = function(game){
    const player = game.controlledEntity;
    if(!player || !player.collision || !player.has('navigation') || game.paused) return;
    const levelName = game.currentLevelName || (game.level && game.level.name);
    if(!levelName) throw new Error('No se puede guardar el Checkpoint sin nombre de nivel');
    const playerPosition = player.getPosition();
    const playerBounds = player.getCollisionBoundsAt(playerPosition.x, playerPosition.y, playerPosition.z);
    for(let index = 0; index < game.entities.length; index += 1){
      const checkpoint = game.entities[index];
      if(checkpoint === player || checkpoint.stored || !checkpoint.collision || !checkpoint.has('checkpoint')) continue;
      const position = checkpoint.getPosition();
      const bounds = checkpoint.getCollisionBoundsAt(position.x, position.y, position.z);
      if(!CollisionCharacteristic.overlapsAny(playerBounds, bounds)) continue;
      const life = player.getCharacteristic('life');
      if(!life) throw new Error('No se puede guardar el Checkpoint: el jugador no tiene vidas');
      const rotation = player.group.rotation;
      const entryPoint = game.levelManager && game.levelManager.entryPoint;
      const respawnPosition = entryPoint ? entryPoint.position : playerPosition;
      game.checkpoint = {
        level: levelName,
        position: { x: respawnPosition.x, y: respawnPosition.y, z: respawnPosition.z },
        entryPoint: entryPoint ? {
          direction: entryPoint.direction && {
            x: entryPoint.direction.x,
            z: entryPoint.direction.z
          }
        } : null,
        rotation: { x: rotation.x, y: rotation.y, z: rotation.z },
        lives: life.currentLives,
        powerUps: game._getCheckpointPowerUpSnapshot
          ? game._getCheckpointPowerUpSnapshot(player)
          : player.getPowerUpSnapshot(),
        consumedPowerUps: Array.from(game._consumedPowerUps || [])
      };
      if(game.runStats) game.checkpoint.runStats = game.runStats.getSnapshot();
      const canPersistCheckpoint = window.Helper.getCookieConsent() === 'accepted';
      if(canPersistCheckpoint){
        window.Helper.saveCookie(CHECKPOINT_COOKIE, game.checkpoint);
      }
      if(game.mainMenu) game.mainMenu.setEntityVisible('continue-checkpoint', canPersistCheckpoint);
      if(!game._consumedCheckpoints) game._consumedCheckpoints = new Set();
      game._consumedCheckpoints.add(game._powerUpKey(levelName, index));
      checkpoint.stored = true;
      game.scene.remove(checkpoint.group);
      game._spawnPickupSmoke(position);
      if(checkpoint.has('showMenu') && ShowMenuCharacteristic.show(game, checkpoint, index)) return;
    }
  };
  window.CheckpointCharacteristic = CheckpointCharacteristic;
})();
