// Configura el nivel y la posición de destino de un portal.
(function(){
  function PortalCharacteristic(options){
    options = options || {};
    this.level = options.level || options.targetLevel;
    this.position = options.position || options.spawn || {};
  }
  PortalCharacteristic.prototype.getDestination = function(){
    return { level:this.level, position:this.position };
  };
  window.PortalCharacteristic = PortalCharacteristic;
})();
