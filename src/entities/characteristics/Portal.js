// Configura el nivel, la posición y la dirección de destino de un portal.
(function(){
  function PortalCharacteristic(options){
    options = options || {};
    this.level = options.level || options.targetLevel;
    this.position = options.position || options.spawn || {};
    this.direction = options.direction;
  }
  PortalCharacteristic.prototype.getDestination = function(){
    return { level:this.level, position:this.position, direction:this.direction };
  };
  window.PortalCharacteristic = PortalCharacteristic;
})();
