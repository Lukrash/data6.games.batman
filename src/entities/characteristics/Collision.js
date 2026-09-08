(function(){
  function CollisionCharacteristic(options){
    options = options || {};
    this.volumes = Array.isArray(options) ? options : [options];
    this.radius = (this.volumes.find(function(volume){ return volume.radius; }) || {}).radius || 0.6;
  }
  CollisionCharacteristic.prototype.isEnabled = function(){ return this.volumes.some(function(volume){ return !!(volume.boundingBox || volume.box || volume.radius); }); };
  CollisionCharacteristic.prototype.getBoundsAt = function(entity, x, y, z){
    const bounds = [];
    const rotation = entity.instance.rotation || {};
    const euler = new THREE.Euler(
      THREE.MathUtils.degToRad(Number(rotation.x) || 0),
      THREE.MathUtils.degToRad(Number(rotation.y) || 0),
      THREE.MathUtils.degToRad(Number(rotation.z) || 0)
    );
    const resolve = function(value){
      if(typeof value !== 'string' || value.indexOf('instance.') !== 0) return Number(value) || 0;
      return Number(entity.instance[value.slice(9)]) || 0;
    };
    const rotatedBounds = function(center, width, height, depth){
      const half = { x:width / 2, y:height / 2, z:depth / 2 };
      const minimum = new THREE.Vector3(Infinity, Infinity, Infinity);
      const maximum = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      for(const xSign of [-1, 1]) for(const ySign of [-1, 1]) for(const zSign of [-1, 1]){
        const corner = new THREE.Vector3(center.x + xSign * half.x, center.y + ySign * half.y, center.z + zSign * half.z).applyEuler(euler);
        minimum.min(corner);
        maximum.max(corner);
      }
      return { minX:x + minimum.x, maxX:x + maximum.x, minY:y + minimum.y, maxY:y + maximum.y, minZ:z + minimum.z, maxZ:z + maximum.z };
    };
    for(const volume of this.volumes){
      const box = volume.boundingBox || volume.box;
      const offset = (box && box.offset) || volume.offset || {};
      if(box){
        const width = resolve(box.width);
        const height = resolve(box.height);
        const depth = resolve(box.depth);
        bounds.push(rotatedBounds(new THREE.Vector3(offset.x || 0, (offset.y || 0) + height / 2, offset.z || 0), width, height, depth));
      } else if(volume.radius){
        const radius = resolve(volume.radius);
        bounds.push(rotatedBounds(new THREE.Vector3(offset.x || 0, (offset.y || 0) + radius, offset.z || 0), radius * 2, radius * 2, radius * 2));
      }
    }
    return bounds;
  };
  window.CollisionCharacteristic = CollisionCharacteristic;
})();
