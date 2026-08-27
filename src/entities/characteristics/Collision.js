(function(){
  function CollisionCharacteristic(options){
    options = options || {};
    this.radius = options.radius || 0.6;
    this.boundingBox = options.boundingBox || options.box || null;
  }
  CollisionCharacteristic.prototype.isEnabled = function(){ return !!this.boundingBox; };
  CollisionCharacteristic.prototype.getBoundsAt = function(entity, x, y, z){
    const box = this.boundingBox;
    if(!box) return null;
    const resolve = function(value){
      if(typeof value !== 'string' || value.indexOf('instance.') !== 0) return Number(value) || 0;
      return Number(entity.instance[value.slice(9)]) || 0;
    };
    const offset = box.offset || {};
    const width = resolve(box.width);
    const height = resolve(box.height);
    const depth = resolve(box.depth);
    return {
      minX: x + (offset.x || 0) - width / 2, maxX: x + (offset.x || 0) + width / 2,
      minY: y + (offset.y || 0), maxY: y + (offset.y || 0) + height,
      minZ: z + (offset.z || 0) - depth / 2, maxZ: z + (offset.z || 0) + depth / 2
    };
  };
  window.CollisionCharacteristic = CollisionCharacteristic;
})();
