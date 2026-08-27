(function(){
  function ChaseCharacteristic(){ }
  ChaseCharacteristic.prototype.getDirection = function(entity, target){
    return new THREE.Vector3(target.x - entity.group.position.x, 0, target.z - entity.group.position.z);
  };
  window.ChaseCharacteristic = ChaseCharacteristic;
})();
