// Gestiona el aguante de una entidad que puede recibir daño.
(function(){
  function HurtCharacteristic(options){
    options = options || {};
    const stamina = Number(options.stamina);
    this.maxStamina = Number.isFinite(stamina) && stamina > 0 ? stamina : 1;
    this.currentStamina = this.maxStamina;
  }
  HurtCharacteristic.isEnabled = function(value){ return value !== false; };
  HurtCharacteristic.prototype.takeDamage = function(entity, amount){
    if(ShieldCharacteristic.isProtecting(entity)) return this.currentStamina;
    this.currentStamina = Math.max(0, this.currentStamina - (Number(amount) > 0 ? Number(amount) : 1));
    if(this.currentStamina === 0) entity.alive = false;
    return this.currentStamina;
  };
  HurtCharacteristic.prototype.resetState = function(){ this.currentStamina = this.maxStamina; };
  window.HurtCharacteristic = HurtCharacteristic;
})();
