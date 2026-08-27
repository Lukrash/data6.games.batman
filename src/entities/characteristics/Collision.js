(function(){
  function CollisionCharacteristic(options){ this.radius = options.radius || 0.6; }
  CollisionCharacteristic.prototype.isEnabled = function(){ return true; };
  window.CollisionCharacteristic = CollisionCharacteristic;
})();
