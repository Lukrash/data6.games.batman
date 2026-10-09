(function(){
  // Opciones: { resistance: 0..1 } (0 = se mueve como el empujador, 1 = inamovible).
  function PushableCharacteristic(options){
    const resistance = Number(options && options.resistance) || 0;
    this.resistance = Math.min(1, Math.max(0, resistance));
  }
  window.PushableCharacteristic = PushableCharacteristic;
})();
