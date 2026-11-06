(function(){
  const allowed = ['jump', 'carry', 'pushable'];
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
  window.PowerUpCharacteristic = PowerUpCharacteristic;
})();
