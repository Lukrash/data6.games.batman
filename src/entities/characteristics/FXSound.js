(function(){
  // Asocia sonidos a estados de animación o al contacto con el jugador.
  function FXSoundCharacteristic(options){
    options = options || {};
    this.sounds = {};
    for(const key of Object.keys(options)){
      if(key === 'active') continue;
      if(key !== 'collision' && !FXSoundCharacteristic.STATES.includes(key)) throw new Error('fxSound: animacion desconocida ' + key);
      const entry = typeof options[key] === 'string' ? { id: options[key] } : options[key];
      if(!entry || typeof entry.id !== 'string' || !entry.id.trim()) throw new Error('fxSound.' + key + ' requiere un identificador de FX');
      const speed = entry.speed === undefined ? 1 : entry.speed;
      if(typeof speed !== 'number' || !Number.isFinite(speed) || speed <= 0) throw new Error('fxSound.' + key + '.speed debe ser un numero mayor que 0');
      this.sounds[key] = { id: entry.id, speed: speed };
    }
    this.current = null;
    this.currentState = null;
    this.collisionFrame = null;
    this.collisionPlayer = null;
  }
  FXSoundCharacteristic.STATES = ['idle', 'walk', 'jump', 'fall', 'dead'];
  // El fxSound de la instancia en el nivel sobrescribe por estado el de la entidad (string, id o { id, speed }).
  FXSoundCharacteristic.getOptions = function(options, instance){
    const override = instance && instance.fxSound;
    if(!override || typeof override !== 'object') return options;
    const merged = Object.assign({}, options);
    for(const key of Object.keys(override)){
      const base = typeof merged[key] === 'string' ? { id: merged[key] } : merged[key];
      const value = typeof override[key] === 'string' ? { id: override[key] } : override[key];
      merged[key] = Object.assign({}, base, value);
    }
    return merged;
  };
  FXSoundCharacteristic.prototype.validateEntity = function(entity){
    const animation = entity.characteristics.animation;
    if(!animation && !this.sounds.collision) throw new Error('fxSound requiere la caracteristica animation');
    const manager = window.FXManager;
    for(const [state, sound] of Object.entries(this.sounds)){
      if(state !== 'collision'){
        if(!animation) throw new Error('fxSound requiere la caracteristica animation');
        if(!animation.states[state]) throw new Error('fxSound.' + state + ' no tiene animacion asociada');
      }
      if(manager && !manager.has(sound.id)) throw new Error('fxSound.' + state + ' usa un FX no definido: ' + sound.id);
    }
    if(this.sounds.collision && !entity.collision) throw new Error('fxSound.collision requiere collision');
  };
  FXSoundCharacteristic.contact = function(game, player, entity){
    if(player !== game.controlledEntity || !entity || entity === player || !entity.has('fxSound')) return;
    const fx = entity.getCharacteristic('fxSound');
    const sound = fx.sounds.collision;
    if(!sound) return;
    const frame = game._fxCollisionFrame || 0;
    const continuing = fx.collisionPlayer === player
      && (fx.collisionFrame === frame || fx.collisionFrame === frame - 1);
    fx.collisionFrame = frame;
    fx.collisionPlayer = player;
    if(!continuing && window.FXManager) window.FXManager.play(sound.id, false, sound.speed);
  };
  FXSoundCharacteristic.updateContacts = function(game){
    const player = game.controlledEntity;
    if(!player || !player.collision || player.stored || player.alive === false) return;
    const position = player.getPosition();
    const bounds = player.getCollisionBoundsAt(position.x, position.y, position.z);
    if(!bounds) return;
    for(const entity of game.entities){
      if(entity === player || entity.stored || !entity.collision || !entity.has('fxSound')) continue;
      const fx = entity.getCharacteristic('fxSound');
      if(!fx.sounds.collision) continue;
      const other = entity.getPosition();
      const otherBounds = entity.getCollisionBoundsAt(other.x, other.y, other.z);
      if(otherBounds && CollisionCharacteristic.overlapsAny(bounds, otherBounds)){
        FXSoundCharacteristic.contact(game, player, entity);
      }
    }
  };
  FXSoundCharacteristic.prototype.stop = function(){
    if(this.current){
      if(window.FXManager) window.FXManager.stop(this.current); else this.current.pause();
      this.current = null;
    }
    this.currentState = null;
  };
  FXSoundCharacteristic.prototype.onState = function(state, loop){
    if(window.FXManager && window.FXManager.isMuted()){
      this.stop();
      return;
    }
    if(state === this.currentState) return;
    this.stop();
    this.currentState = state;
    const sound = this.sounds[state];
    if(sound && window.FXManager) this.current = window.FXManager.play(sound.id, loop, sound.speed);
  };
  FXSoundCharacteristic.prototype.resetState = function(){
    this.stop();
    this.collisionFrame = null;
    this.collisionPlayer = null;
  };
  window.FXSoundCharacteristic = FXSoundCharacteristic;
})();
