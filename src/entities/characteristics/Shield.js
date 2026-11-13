(function(){
  function ShieldCharacteristic(options){
    const seconds = options && options.seconds !== undefined ? options.seconds : 99;
    if(typeof seconds !== 'number' || !Number.isFinite(seconds)
      || (seconds < 0 && seconds !== -1)){
      throw new Error('Shield requiere seconds: -1 o un numero no negativo');
    }
    this.seconds = seconds;
    this.remaining = this.seconds;
  }
  ShieldCharacteristic.isEnabled = function(value){ return value !== false; };
  ShieldCharacteristic.isProtecting = function(entity){
    const shield = entity.getCharacteristic('shield');
    return !!shield && (shield.remaining === -1 || shield.remaining > 0);
  };
  ShieldCharacteristic.prototype.update = function(dt){
    if(this.remaining !== -1){
      this.remaining = Math.max(0, this.remaining - dt);
      if(this.remaining < 1e-9) this.remaining = 0;
    }
  };
  ShieldCharacteristic.prototype.isExpired = function(){ return this.remaining === 0; };
  ShieldCharacteristic.prototype.getPowerUpOptions = function(){ return { seconds: this.remaining }; };
  ShieldCharacteristic.prototype.preservePowerUpStateOnReset = true;
  ShieldCharacteristic.prototype.resetState = function(){ this.remaining = this.seconds; };
  window.ShieldCharacteristic = ShieldCharacteristic;
})();
