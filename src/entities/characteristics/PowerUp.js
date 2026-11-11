(function(){
  const allowed = ['jump', 'carry', 'pushable', 'planning'];
  function PowerUpCharacteristic(options){
    if(!options || allowed.indexOf(options.characteristic) === -1){
      throw new Error('PowerUp requiere una caracteristica valida: ' + allowed.join(', '));
    }
    if(options.steps !== null && (!Number.isInteger(options.steps) || options.steps <= 0)){
      throw new Error('PowerUp requiere steps: null o un numero entero positivo');
    }
    if(options.options !== undefined && (!options.options || typeof options.options !== 'object' || Array.isArray(options.options))){
      throw new Error('Las opciones de PowerUp deben ser un objeto');
    }
    this.characteristic = options.characteristic;
    this.options = options.options || {};
    this.steps = options.steps;
  }
  PowerUpCharacteristic.getOptions = function(options, instance){
    return Object.assign({}, options, instance.powerUp);
  };
  PowerUpCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('PowerUp requiere una colision configurada');
  };
  PowerUpCharacteristic.addTo = function(entity, powerUp, characteristicTypes){
    const name = powerUp.characteristic;
    if(entity.has(name) || entity.powerUpEffects.has(name)) return;
    const Characteristic = characteristicTypes[name];
    if(!Characteristic) throw new Error('Caracteristica no definida para PowerUp: ' + name);
    const characteristic = new Characteristic(powerUp.options);
    entity.characteristics[name] = characteristic;
    entity.powerUpEffects.set(name, {
      characteristic: characteristic,
      options: Object.assign({}, powerUp.options || {}),
      remaining: powerUp.steps
    });
  };
  PowerUpCharacteristic.advance = function(entity, distance, game){
    for(const effect of entity.powerUpEffects.values()){
      if(effect.remaining === null) continue;
      if(distance > 0) effect.remaining -= distance;
    }
    for(const [name, effect] of entity.powerUpEffects){
      if(effect.remaining === null || effect.remaining > 1e-9) continue;
      if(effect.characteristic.canExpire && !effect.characteristic.canExpire(entity)) continue;
      if(effect.characteristic.onExpire) effect.characteristic.onExpire(game);
      if(entity.characteristics[name] === effect.characteristic) delete entity.characteristics[name];
      entity.powerUpEffects.delete(name);
    }
  };
  window.PowerUpCharacteristic = PowerUpCharacteristic;
})();
