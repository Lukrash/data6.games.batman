// Gestiona el aguante de una entidad que puede recibir daño.
(function(){
  class HurtCharacteristic {
  currentStamina: any;
  maxStamina: any;
  constructor(options: any) {
    options = options || {};
    const stamina = Number(options.stamina);
    this.maxStamina = Number.isFinite(stamina) && stamina > 0 ? stamina : 1;
    this.currentStamina = this.maxStamina;
    }
  takeDamage(entity: any, amount: any) {
    if(ShieldCharacteristic.isProtecting(entity)) return this.currentStamina;
    this.currentStamina = Math.max(0, this.currentStamina - (Number(amount) > 0 ? Number(amount) : 1));
    if(this.currentStamina === 0) entity.alive = false;
    return this.currentStamina;
  }
  resetState() { this.currentStamina = this.maxStamina; }
  static isEnabled(value: any) { return value !== false; }
}
  
  
  
  window.HurtCharacteristic = HurtCharacteristic;
})();
