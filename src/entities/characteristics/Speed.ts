(function(){
  class SpeedCharacteristic {
  constructor() {  }
  static isEnabled(value: any) { return value !== false; }
  static getMultiplier(entity: any) {
    return entity.has('speed') ? 2 : 1;
  }
}
  
  
  window.SpeedCharacteristic = SpeedCharacteristic;
})();
