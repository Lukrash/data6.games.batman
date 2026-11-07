// Configura el nivel, la posición y la dirección de destino de un portal.
(function(){
  function PortalCharacteristic(options){
    options = options || {};
    this.level = options.level || options.targetLevel;
    this.position = options.position || options.spawn || {};
    this.direction = options.direction;
  }
  PortalCharacteristic.getOptions = function(options, instance){
    return instance.portal ? Object.assign({}, options, instance.portal) : options;
  };
  PortalCharacteristic.prototype.getDestination = function(){
    return { level:this.level, position:this.position, direction:this.direction };
  };
  // Cambia de nivel si una entidad navegable con esas cajas entra en un portal; devuelve true si lo hace.
  PortalCharacteristic.checkEntry = function(game, entity, bounds){
    if(!entity.has('navigation')) return false;
    for(const portal of game.entities){
      if(!portal.has('portal') || !portal.collision) continue;
      const destination = portal.getCharacteristic('portal').getDestination();
      if(!destination || !destination.level) continue;
      const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
      if(!CollisionCharacteristic.overlapsAny(bounds, portalBounds)) continue;
      game.loadLevel(destination.level, destination.position, destination.direction, { keepLives: true });
      return true;
    }
    return false;
  };
  window.PortalCharacteristic = PortalCharacteristic;
})();
