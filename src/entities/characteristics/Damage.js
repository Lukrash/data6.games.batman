// Hace que una entidad reste una vida al jugador al tocarlo.
(function(){
  const MARGIN = 0.05;
  function DamageCharacteristic(){}
  DamageCharacteristic.isEnabled = function(value){ return value === true; };
  // Comprueba el contacto con la entidad controlada y le aplica el daño.
  DamageCharacteristic.prototype.update = function(game, entity){
    const player = game.controlledEntity;
    if(!player || !player.collision) return;
    const position = player.getPosition();
    const playerBounds = player.getCollisionBoundsAt(position.x, position.y, position.z).map(function(b){
      return { minX:b.minX - MARGIN, maxX:b.maxX + MARGIN, minY:b.minY - MARGIN, maxY:b.maxY, minZ:b.minZ - MARGIN, maxZ:b.maxZ + MARGIN };
    });
    const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
    if(!entityBounds || !CollisionCharacteristic.overlapsAny(playerBounds, entityBounds)) return;
    entity.alive = false;
    game.onControlledEntityHit();
  };
  window.DamageCharacteristic = DamageCharacteristic;
})();
