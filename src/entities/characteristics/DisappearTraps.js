(function(){
  function DisappearTrapsCharacteristic(){}
  DisappearTrapsCharacteristic.isEnabled = function(value){ return value === true; };
  DisappearTrapsCharacteristic.prototype.trigger = function(game, entity){
    if(!entity || entity.stored || !entity.has('disappearTraps')) return false;
    const position = entity.getPosition().clone();
    entity.stored = true;
    game.scene.remove(entity.group);
    game._spawnPickupSmoke(position);
    return true;
  };
  window.DisappearTrapsCharacteristic = DisappearTrapsCharacteristic;
})();
