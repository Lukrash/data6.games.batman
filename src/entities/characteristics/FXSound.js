(function(){
  // Asocia a cada estado de animación (idle, walk, jump, fall) el identificador de un FX de GameSettings.json.
  function FXSoundCharacteristic(options){
    options = options || {};
    this.sounds = {};
    for(const key of Object.keys(options)){
      if(key === 'active') continue;
      if(!FXSoundCharacteristic.STATES.includes(key)) throw new Error('fxSound: animacion desconocida ' + key);
      const entry = typeof options[key] === 'string' ? { id: options[key] } : options[key];
      if(!entry || typeof entry.id !== 'string' || !entry.id.trim()) throw new Error('fxSound.' + key + ' requiere un identificador de FX');
      const speed = entry.speed === undefined ? 1 : entry.speed;
      if(typeof speed !== 'number' || !Number.isFinite(speed) || speed <= 0) throw new Error('fxSound.' + key + '.speed debe ser un numero mayor que 0');
      this.sounds[key] = { id: entry.id, speed: speed };
    }
    this.current = null;
    this.currentState = null;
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
    if(!animation) throw new Error('fxSound requiere la caracteristica animation');
    const manager = window.FXManager;
    for(const [state, sound] of Object.entries(this.sounds)){
      if(!animation.states[state]) throw new Error('fxSound.' + state + ' no tiene animacion asociada');
      if(manager && !manager.has(sound.id)) throw new Error('fxSound.' + state + ' usa un FX no definido: ' + sound.id);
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
  FXSoundCharacteristic.prototype.resetState = function(){ this.stop(); };
  window.FXSoundCharacteristic = FXSoundCharacteristic;
})();
