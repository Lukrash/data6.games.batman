(function(){
  const allowed = ['jump', 'carry', 'pushable', 'planning', 'shield', 'movement', 'gravity'];
  const units = ['segs', 'steps', 'jumps'];
  const reserved = ['characteristic', 'active', 'fixed'].concat(units);
  const EPSILON = 1e-9;
  function normalizeEntry(raw, general){
    if(!raw || typeof raw.characteristic !== 'string' || !raw.characteristic
      || (!general && allowed.indexOf(raw.characteristic) === -1)){
      throw new Error('PowerUp requiere una caracteristica valida: ' + allowed.join(', '));
    }
    const active = raw.active === undefined ? true : raw.active;
    const fixed = raw.fixed === undefined ? true : raw.fixed;
    if(typeof active !== 'boolean') throw new Error('PowerUp requiere active booleano');
    if(typeof fixed !== 'boolean') throw new Error('PowerUp requiere fixed booleano');
    const options = {};
    for(const key of Object.keys(raw)){
      if(reserved.indexOf(key) !== -1) continue;
      if(typeof raw[key] === 'number' && !Number.isFinite(raw[key])){
        throw new Error('La propiedad ' + key + ' de PowerUp debe ser finita');
      }
      options[key] = raw[key];
    }
    const present = units.filter(function(unit){ return raw[unit] !== undefined; });
    let unit = null;
    let amount = null;
    if(fixed){
      if(present.length) throw new Error('PowerUp fixed no admite ' + units.join(', '));
    } else {
      if(present.length !== 1) throw new Error('PowerUp no fixed requiere exactamente una de: ' + units.join(', '));
      unit = present[0];
      amount = raw[unit];
      if(typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0){
        throw new Error('PowerUp requiere ' + unit + ' positivo');
      }
    }
    return { characteristic: raw.characteristic, active: active, fixed: fixed, unit: unit, amount: amount, options: options };
  }
  function PowerUpCharacteristic(options){
    const config = options && options.entries;
    this.legacy = Array.isArray(config);
    if(this.legacy){
      if(!config.length) throw new Error('PowerUp requiere un array de caracteristicas');
      this.entries = config.map(function(entry){ return normalizeEntry(entry); });
      return;
    }
    if(!config || typeof config !== 'object' || !Array.isArray(config.characteristics) || !config.characteristics.length){
      throw new Error('PowerUp requiere un objeto con un array de caracteristicas');
    }
    if(typeof config.hudId !== 'string' || !config.hudId.trim()) throw new Error('PowerUp requiere hudId');
    if(typeof config.fixed !== 'boolean') throw new Error('PowerUp requiere fixed booleano');
    const present = units.filter(function(unit){ return config[unit] !== undefined; });
    if(!config.fixed && present.length !== 1) throw new Error('PowerUp no fixed requiere exactamente una de: ' + units.join(', '));
    const seen = new Set();
    this.entries = config.characteristics.map(function(characteristic){
      if(!characteristic || typeof characteristic !== 'object' || Array.isArray(characteristic)){
        throw new Error('PowerUp requiere una caracteristica valida');
      }
      if(seen.has(characteristic.name)) throw new Error('PowerUp contiene una caracteristica duplicada: ' + characteristic.name);
      seen.add(characteristic.name);
      const raw = Object.assign({}, characteristic, { characteristic: characteristic.name, fixed: config.fixed });
      delete raw.name;
      if(!config.fixed) raw[present[0]] = config[present[0]];
      const entry = normalizeEntry(raw, true);
      entry.hudId = config.hudId;
      entry.stepScale = 2;
      entry.general = true;
      return entry;
    });
  }
  PowerUpCharacteristic.normalizeEntry = normalizeEntry;
  PowerUpCharacteristic.getOptions = function(options, instance){
    return Object.assign({}, options, { entries: instance.powerUp });
  };
  PowerUpCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('PowerUp requiere una colision configurada');
  };
  PowerUpCharacteristic.prototype.arm = function(entity){
    if(this.collector || !entity.has('navigation')) return;
    this.collector = entity;
    this.remaining = 0.3;
  };
  PowerUpCharacteristic.prototype.resetState = function(){
    this.collector = null;
    this.remaining = null;
  };

  function keyOf(name, fixed){ return fixed ? 'fixed:' + name : name; }
  function syncCollision(entity, name){
    if(name !== 'collision') return;
    const collision = entity.characteristics.collision;
    entity.collision = !!collision && collision.active !== false && collision.isEnabled();
    entity.radius = entity.collision ? collision.radius : 0;
  }
  // Los efectos fijos se aplican siempre antes que los temporales de la misma caracteristica.
  function effectsOf(entity, name){
    const effects = Array.from(entity.powerUpEffects.values()).filter(function(effect){ return effect.name === name; });
    return effects.filter(function(effect){ return effect.fixed; }).concat(effects.filter(function(effect){ return !effect.fixed; }));
  }
  PowerUpCharacteristic.getEffect = function(entity, name, fixed){
    return entity.powerUpEffects.get(keyOf(name, fixed));
  };
  PowerUpCharacteristic.hasEffect = function(entity, name){
    return effectsOf(entity, name).length > 0;
  };

  // Traduce las propiedades del nivel a los campos reales de la caracteristica.
  function toFields(name, entry, amount){
    const fields = Object.assign({}, entry.options);
    if(name === 'jump'){
      if(fields.height !== undefined) fields.force = null;
      else if(fields.force !== undefined) fields.height = null;
    }
    if(name === 'gravity' && fields.acceleration !== undefined){
      if(fields.accelerationUp === undefined) fields.accelerationUp = fields.acceleration;
      if(fields.accelerationDown === undefined) fields.accelerationDown = fields.acceleration;
      delete fields.acceleration;
    }
    if(name === 'shield' && entry.active){
      fields.seconds = entry.unit === 'segs' ? amount : -1;
      fields.remaining = fields.seconds;
    }
    return fields;
  }
  function applyEntry(entity, entry, amount, characteristicTypes){
    const name = entry.characteristic;
    const effect = {
      name: name,
      entry: entry,
      fixed: entry.fixed,
      remaining: entry.fixed ? null : amount,
      char: entity.characteristics[name] || null,
      created: false,
      snapshot: {},
      prevActive: true
    };
    const fields = toFields(name, entry, amount);
    if(!effect.char){
      const Characteristic = characteristicTypes[name];
      if(!Characteristic) throw new Error('Caracteristica no definida para PowerUp: ' + name);
      const options = name === 'shield' ? { seconds: fields.seconds === undefined ? 99 : fields.seconds } : entry.options;
      effect.char = new Characteristic(options);
      effect.created = true;
    } else {
      effect.prevActive = effect.char.active !== false;
    }
    for(const key of Object.keys(fields)){
      if(!(key in effect.char) || typeof effect.char[key] === 'function') throw new Error('Propiedad no valida para PowerUp de ' + name + ': ' + key);
    }
    if(effect.created) entity.characteristics[name] = effect.char;
    for(const key of Object.keys(fields)){
      if(!effect.created){
        effect.snapshot[key] = effect.char[key];
      }
      effect.char[key] = fields[key];
    }
    effect.char.active = entry.active;
    effect.key = keyOf(name, entry.fixed);
    if(entity.powerUpEffects.has(effect.key)) effect.key = JSON.stringify([effect.key, entry.equipmentKey]);
    entity.powerUpEffects.set(effect.key, effect);
    syncCollision(entity, name);
    return effect;
  }
  function revertEffect(entity, effect){
    entity.powerUpEffects.delete(effect.key);
    if(effect.created){
      if(entity.characteristics[effect.name] === effect.char) delete entity.characteristics[effect.name];
      syncCollision(entity, effect.name);
      return;
    }
    Object.assign(effect.char, effect.snapshot);
    effect.char.active = effect.prevActive;
    syncCollision(entity, effect.name);
  }
  // Revierte los efectos de la caracteristica y los reaplica en orden, descartando o anadiendo el indicado.
  function rebuild(entity, name, characteristicTypes, game, options){
    const before = entity.characteristics[name];
    const wasActive = !!before && before.active !== false;
    const list = effectsOf(entity, name);
    for(let index = list.length - 1; index >= 0; index -= 1) revertEffect(entity, list[index]);
    let specs = list.filter(function(effect){ return !options.drop || !options.drop(effect); }).map(function(effect){
      return { entry: effect.entry, amount: effect.remaining };
    });
    const added = options.add;
    if(added){
      specs = specs.filter(function(spec){
        if(spec.entry.fixed !== added.fixed) return true;
        return added.equipmentKey !== undefined && spec.entry.equipmentKey !== added.equipmentKey;
      });
      const spec = { entry: added, amount: options.amount === undefined ? added.amount : options.amount };
      if(added.fixed){
        const index = specs.findIndex(function(existing){ return !existing.entry.fixed; });
        if(index === -1) specs.push(spec); else specs.splice(index, 0, spec);
      } else specs.push(spec);
    }
    let created = null;
    for(const spec of specs){
      const effect = applyEntry(entity, spec.entry, spec.amount, characteristicTypes);
      if(added && spec.entry === added) created = effect;
    }
    const after = entity.characteristics[name];
    if(options.notify !== false && before && before.onExpire && wasActive && (!after || after.active === false)){
      before.onExpire(game);
    }
    return created;
  }
  PowerUpCharacteristic.addTo = function(entity, powerUp, characteristicTypes, game, equipmentKey){
    for(const entry of powerUp.entries){
      if(!Object.prototype.hasOwnProperty.call(characteristicTypes, entry.characteristic) || !characteristicTypes[entry.characteristic]){
        throw new Error('Caracteristica no definida para PowerUp: ' + entry.characteristic);
      }
    }
    return powerUp.entries.map(function(entry){
      if(equipmentKey !== undefined) entry = Object.assign({}, entry, { equipmentKey: equipmentKey });
      return rebuild(entity, entry.characteristic, characteristicTypes, game, { add: entry });
    });
  };
  PowerUpCharacteristic.removeEffect = function(entity, effect, characteristicTypes, game){
    const current = effectsOf(entity, effect.name).find(function(other){ return other.entry === effect.entry; });
    if(!current) return;
    rebuild(entity, effect.name, characteristicTypes, game, { drop: function(other){ return other === current; } });
  };
  PowerUpCharacteristic.clear = function(entity){
    const effects = Array.from(entity.powerUpEffects.values());
    for(let index = effects.length - 1; index >= 0; index -= 1) revertEffect(entity, effects[index]);
    entity.powerUpEffects.clear();
    return effects;
  };
  PowerUpCharacteristic.getSnapshot = function(entity, exclude){
    return Array.from(entity.powerUpEffects.values()).filter(function(effect){
      return !exclude || !exclude.has(effect.entry);
    }).map(function(effect){
      return {
        characteristic: effect.name,
        active: effect.entry.active,
        fixed: effect.fixed,
        unit: effect.entry.unit,
        hudId: effect.entry.hudId,
        equipmentKey: effect.entry.equipmentKey,
        stepScale: effect.entry.stepScale,
        general: effect.entry.general,
        options: Object.assign({}, effect.entry.options),
        remaining: effect.remaining
      };
    });
  };
  PowerUpCharacteristic.restore = function(entity, snapshot, characteristicTypes){
    PowerUpCharacteristic.clear(entity);
    for(const powerUp of snapshot){
      if(!powerUp.fixed && !(powerUp.remaining > 0)) continue;
      const raw = Object.assign({}, powerUp.options, {
        characteristic: powerUp.characteristic,
        active: powerUp.active,
        fixed: powerUp.fixed
      });
      if(!powerUp.fixed) raw[powerUp.unit] = powerUp.remaining;
      const entry = normalizeEntry(raw, powerUp.general);
      entry.hudId = powerUp.hudId;
      entry.equipmentKey = powerUp.equipmentKey;
      entry.stepScale = powerUp.stepScale;
      entry.general = powerUp.general;
      rebuild(entity, powerUp.characteristic, characteristicTypes, null, { add: entry, notify: false });
    }
  };
  PowerUpCharacteristic.transfer = function(source, target, characteristicTypes){
    const effects = PowerUpCharacteristic.clear(source);
    if(!target) return;
    for(const effect of effects){
      rebuild(target, effect.name, characteristicTypes, null, {
        add: effect.entry,
        amount: effect.remaining === null ? undefined : effect.remaining,
        notify: false
      });
    }
  };
  PowerUpCharacteristic.expireDue = function(entity, game, characteristicTypes){
    for(const effect of Array.from(entity.powerUpEffects.values())){
      if(effect.fixed || effect.remaining > EPSILON) continue;
      if(effect.char.canExpire && !effect.char.canExpire(entity)) continue;
      rebuild(entity, effect.name, characteristicTypes, game, { drop: function(other){ return other.entry === effect.entry; } });
    }
  };
  PowerUpCharacteristic.consume = function(entity, unit, amount, game, characteristicTypes){
    if(!(amount > 0) || !entity.powerUpEffects.size) return;
    for(const effect of entity.powerUpEffects.values()){
      if(!effect.fixed && effect.entry.unit === unit){
        effect.remaining -= amount * (unit === 'steps' ? (effect.entry.stepScale || 1) : 1);
      }
    }
    PowerUpCharacteristic.expireDue(entity, game, characteristicTypes);
  };
  window.PowerUpCharacteristic = PowerUpCharacteristic;
})();
