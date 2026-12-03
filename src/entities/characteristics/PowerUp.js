(function(){
  const allowed = ['jump', 'carry', 'pushable', 'planning', 'shield', 'speed', 'gravity'];
  function getGravityAcceleration(options){
    const acceleration = options && options.acceleration;
    if(typeof acceleration !== 'number' || !Number.isFinite(acceleration) || acceleration <= 0){
      throw new Error('PowerUp de gravity requiere acceleration positiva');
    }
    return acceleration;
  }
  function PowerUpCharacteristic(options){
    if(!options || allowed.indexOf(options.characteristic) === -1){
      throw new Error('PowerUp requiere una caracteristica valida: ' + allowed.join(', '));
    }
    const action = options.action === undefined ? 'add' : options.action;
    if(action !== 'add' && action !== 'remove'){
      throw new Error('PowerUp requiere action: add o remove');
    }
    if(action === 'add' && options.steps !== null && (!Number.isInteger(options.steps) || options.steps <= 0)){
      throw new Error('PowerUp requiere steps: null o un numero entero positivo');
    }
    if(options.options !== undefined && (!options.options || typeof options.options !== 'object' || Array.isArray(options.options))){
      throw new Error('Las opciones de PowerUp deben ser un objeto');
    }
    if(action === 'remove' && (options.steps !== undefined || options.options !== undefined
      || options.acceleration !== undefined)){
      throw new Error('PowerUp remove no admite steps ni options');
    }
    this.characteristic = options.characteristic;
    this.action = action;
    this.options = options.options || (options.acceleration !== undefined
      ? { acceleration: options.acceleration }
      : {});
    if(options.jumpAngle !== undefined){
      if(options.characteristic !== 'planning' || action !== 'add'){
        throw new Error('jumpAngle solo se admite en PowerUp add de planning');
      }
      this.options = Object.assign({}, this.options, { jumpAngle: options.jumpAngle });
    }
    if(action === 'add' && this.characteristic === 'gravity') getGravityAcceleration(this.options);
    this.steps = options.steps;
  }
  PowerUpCharacteristic.getOptions = function(options, instance){
    return Object.assign({}, options, instance.powerUp);
  };
  PowerUpCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('PowerUp requiere una colision configurada');
  };
  PowerUpCharacteristic.removeFrom = function(entity, name, effect, game, notify){
    if(notify !== false && effect.characteristic.onExpire) effect.characteristic.onExpire(game);
    if(entity.characteristics[name] !== effect.characteristic) return;
    if(effect.originalCharacteristic) entity.characteristics[name] = effect.originalCharacteristic;
    else delete entity.characteristics[name];
  };
  PowerUpCharacteristic.addTo = function(entity, powerUp, characteristicTypes, game){
    const name = powerUp.characteristic;
    if(powerUp.action === 'remove'){
      const effect = entity.powerUpEffects.get(name);
      if(!effect) return;
      PowerUpCharacteristic.removeFrom(entity, name, effect, game);
      entity.powerUpEffects.delete(name);
      return;
    }
    if(entity.powerUpEffects.has(name) || entity.has(name) && name !== 'gravity') return;
    const Characteristic = characteristicTypes[name];
    if(!Characteristic) throw new Error('Caracteristica no definida para PowerUp: ' + name);
    const originalCharacteristic = entity.characteristics[name] || null;
    const characteristicOptions = name === 'gravity'
      ? {
          accelerationUp: originalCharacteristic ? originalCharacteristic.accelerationUp : 18,
          accelerationDown: getGravityAcceleration(powerUp.options)
        }
      : powerUp.options;
    const characteristic = new Characteristic(characteristicOptions);
    entity.characteristics[name] = characteristic;
    entity.powerUpEffects.set(name, {
      characteristic: characteristic,
      originalCharacteristic: originalCharacteristic,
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
      PowerUpCharacteristic.removeFrom(entity, name, effect, game);
      entity.powerUpEffects.delete(name);
    }
  };
  PowerUpCharacteristic.expireTimed = function(entity, game){
    for(const [name, effect] of entity.powerUpEffects){
      if(!effect.characteristic.isExpired || !effect.characteristic.isExpired()) continue;
      PowerUpCharacteristic.removeFrom(entity, name, effect, game);
      entity.powerUpEffects.delete(name);
    }
  };
  window.PowerUpCharacteristic = PowerUpCharacteristic;
})();
