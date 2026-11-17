(function(){
  function SpeedCharacteristic(){}
  SpeedCharacteristic.isEnabled = function(value){ return value !== false; };
  SpeedCharacteristic.getMultiplier = function(entity){
    return entity.has('speed') ? 2 : 1;
  };
  window.SpeedCharacteristic = SpeedCharacteristic;
})();
