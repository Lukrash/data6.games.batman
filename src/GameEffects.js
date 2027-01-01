// Daño, HUD y efectos visuales temporales.
(function(){
  const Game = window.Game;
  if(!Game) throw new Error('Game no encontrado para GameEffects');
  // Gestiona el daño recibido por la entidad controlada y muestra Game Over cuando corresponde.
  Game.prototype.onControlledEntityHit = function(){
    if(this.gameOver || this.dying) return;
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    if(!life) return;
    life.lose();
    const player = this.controlledEntity;
    this.dying = true;
    const fx = player.characteristics.fxSound;
    if(fx) fx.onState('dead', false);
    const animation = player.has('animation') && player.getCharacteristic('animation');
    const startSmoke = function(){
      this._deathAnimation = null;
      this._startDeathSmoke(player, life);
    }.bind(this);
    if(animation && animation.playOnce('dead', startSmoke)){
      this._deathAnimation = animation;
      return;
    }
    if(animation && animation.states.dead) console.warn('No se pudo reproducir la animacion dead');
    startSmoke();
  };
  Game.prototype._startDeathSmoke = function(player, life){
    player.group.visible = false;
    this.smoke = new SmokeEffect(player.group.position, { duration: 1 });
    this.scene.add(this.smoke.group);
    this._smokeCallback = function(){
      player.group.visible = true;
      this._finishLifeLoss(life);
    }.bind(this);
  };
  // Aplica la consecuencia de perder una vida una vez terminado el humo.
  Game.prototype._finishLifeLoss = function(life){
    if(!life.isAlive()){
      this.gameOver = true;
      this.started = false;
      this.levelManager.unloadAllLevels();
      this.cameraManager.controls.enabled = false;
      this._setNavigationEnabled(false);
      this.mainMenu.hide();
      if(window.FXManager) window.FXManager.stopAll();
      this._showRunStats(this.gameOverMenu);
      this.gameOverMenu.show();
      return;
    }
    this.resetLevel();
  };
  // Muestra el HUD solo con un nivel en pantalla y actualiza sus valores.
  Game.prototype._updateHud = function(){
    const hud = window.Hud;
    if(!hud) return;
    const visible = !!(this.started && !this.gameOver && this.entities.length);
    hud.setVisible(visible);
    if(!visible) return;
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    const shield = this.controlledEntity && this.controlledEntity.has('shield')
      ? this.controlledEntity.getCharacteristic('shield') : null;
    const player = this.controlledEntity;
    const fixedActive = function(name){
      return !!player && player.has(name) && Array.from(player.powerUpEffects.values()).some(function(effect){
        return effect.name === name && effect.fixed && !effect.entry.hudId;
      });
    };
    const counter = function(name){
      if(!player) return 0;
      return Array.from(player.powerUpEffects.values()).reduce(function(value, effect){
        return effect.name === name && !effect.fixed && !effect.entry.hudId
          ? Math.max(value, Math.ceil(effect.remaining - 1e-9)) : value;
      }, 0);
    };
    hud.setImageState('hud-batbag', fixedActive('carry'));
    hud.setImageState('hud-batboots', fixedActive('jump'));
    hud.setImageState('hud-batthruster', fixedActive('planning'));
    hud.setImageState('hud-batbelt', fixedActive('gravity'));
    hud.update({
      lives: life ? life.currentLives : '-',
      maxLives: life ? life.maxLives : '-',
      shield: shield ? (shield.remaining === -1 ? '∞' : Math.max(0, Math.ceil(shield.remaining - 1e-9))) : 0,
      speed: counter('movement'),
      jump: counter('jump'),
      level: this.currentLevelName || (this.level && this.level.name) || '-'
    });
    hud.updatePowerUps(player ? player.powerUpEffects.values() : []);
  };
  // Avanza el humo de muerte y, al terminar, ejecuta la acción pendiente.
  Game.prototype._updateSmoke = function(dt){
    if(!this.smoke) return;
    if(this.smoke.update(dt)) return;
    this.smoke.dispose();
    this.smoke = null;
    this.dying = false;
    const callback = this._smokeCallback;
    this._smokeCallback = null;
    if(callback) callback();
  };
  Game.prototype._spawnPickupSmoke = function(position){
    if(!this.pickupSmokes) this.pickupSmokes = [];
    const smoke = new SmokeEffect(position, { duration: 0.65 });
    this.scene.add(smoke.group);
    this.pickupSmokes.push(smoke);
  };
  Game.prototype._triggerDisappearTrap = function(entity){
    if(!entity || !entity.has('disappearTraps')) return false;
    return entity.getCharacteristic('disappearTraps').trigger(this, entity);
  };
  Game.prototype._collectDisappearTraps = function(dt){
    for(const trapEntity of this.entities){
      if(trapEntity.stored || !trapEntity.collision || !trapEntity.has('disappearTraps') || trapEntity.has('powerUp')) continue;
      const trapPosition = trapEntity.getPosition();
      const trap = trapEntity.getCharacteristic('disappearTraps');
      if(trap.update(this, trapEntity, dt)) continue;
      const trapBounds = trap.getTriggerBoundsAt(trapEntity, trapPosition.x, trapPosition.y, trapPosition.z);
      for(const entity of this.entities){
        if(entity === trapEntity || entity.stored || !entity.collision) continue;
        const position = entity.getPosition();
        const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
        const landedOnTrap = entity.isGrounded && bounds.some(function(entityBound){
          return trapBounds.some(function(trapBound){
            return CollisionCharacteristic.overlaps2d(entityBound, trapBound)
              && Math.abs(entityBound.minY - trapBound.maxY) <= 1e-6;
          });
        });
        const overlapsTrigger = CollisionCharacteristic.overlapsAny(bounds, trapBounds);
        if(landedOnTrap || overlapsTrigger){
          trap.arm();
          break;
        }
      }
    }
  };
  Game.prototype._updatePickupSmokes = function(dt){
    if(!this.pickupSmokes) return;
    for(let index = this.pickupSmokes.length - 1; index >= 0; index -= 1){
      const smoke = this.pickupSmokes[index];
      if(smoke.update(dt)) continue;
      smoke.dispose();
      this.pickupSmokes.splice(index, 1);
    }
  };
})();
