(function(){
  function CollisionCharacteristic(options){
    options = options || {};
    this.volumes = Array.isArray(options) ? options : [options];
    this.radius = (this.volumes.find(function(volume){ return volume.radius; }) || {}).radius || 0.6;
  }
  CollisionCharacteristic.prototype.isEnabled = function(){ return this.volumes.some(function(volume){ return !!(volume.boundingBox || volume.box || volume.cylinder || volume.radius); }); };
  CollisionCharacteristic.prototype.getBoundsAt = function(entity, x, y, z){
    const bounds = [];
    const rotation = entity.instance.rotation || {};
    const euler = new THREE.Euler(
      THREE.MathUtils.degToRad(Number(rotation.x) || 0),
      THREE.MathUtils.degToRad(Number(rotation.y) || 0),
      THREE.MathUtils.degToRad(Number(rotation.z) || 0)
    );
    const yawEuler = new THREE.Euler(0, euler.y, 0);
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
      } else if(volume.cylinder){
        // El cilindro es vertical y solo le afecta el giro en Y (sobre su desplazamiento).
        const cylinder = volume.cylinder;
        const radius = resolve(cylinder.radius);
        const height = resolve(cylinder.height);
        const cylinderOffset = cylinder.offset || {};
        const center = new THREE.Vector3(cylinderOffset.x || 0, 0, cylinderOffset.z || 0).applyEuler(yawEuler);
        const centerX = x + center.x;
        const centerZ = z + center.z;
        const minY = y + (cylinderOffset.y || 0);
        bounds.push({ shape:'cylinder', radius:radius, centerX:centerX, centerZ:centerZ, minX:centerX - radius, maxX:centerX + radius, minY:minY, maxY:minY + height, minZ:centerZ - radius, maxZ:centerZ + radius });
      } else if(volume.radius){
        const radius = resolve(volume.radius);
        bounds.push(rotatedBounds(new THREE.Vector3(offset.x || 0, (offset.y || 0) + radius, offset.z || 0), radius * 2, radius * 2, radius * 2));
      }
    }
    return bounds;
  };
  // Determina si dos volúmenes se solapan en el plano horizontal X/Z (los cilindros usan su círculo).
  CollisionCharacteristic.overlaps2d = function(first, second){
    const firstRound = first.shape === 'cylinder';
    const secondRound = second.shape === 'cylinder';
    if(firstRound && secondRound){
      const reach = first.radius + second.radius;
      return Math.pow(first.centerX - second.centerX, 2) + Math.pow(first.centerZ - second.centerZ, 2) < reach * reach;
    }
    if(firstRound || secondRound){
      const round = firstRound ? first : second;
      const box = firstRound ? second : first;
      const closestX = Math.max(box.minX, Math.min(round.centerX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(round.centerZ, box.maxZ));
      return Math.pow(round.centerX - closestX, 2) + Math.pow(round.centerZ - closestZ, 2) < round.radius * round.radius;
    }
    return first.minX < second.maxX && first.maxX > second.minX && first.minZ < second.maxZ && first.maxZ > second.minZ;
  };
  // Determina si dos cajas se solapan verticalmente en el eje Y.
  CollisionCharacteristic.overlapsY = function(first, second){ return first.minY < second.maxY && first.maxY > second.minY; };
  // Comprueba si algún volumen de cada entidad se solapa en los tres ejes.
  CollisionCharacteristic.overlapsAny = function(firstBounds, secondBounds){
    return firstBounds.some(function(first){ return secondBounds.some(function(second){ return CollisionCharacteristic.overlaps2d(first, second) && CollisionCharacteristic.overlapsY(first, second); }); });
  };
  // Comprueba si la entidad colisionaría en (x, z) con otra entidad del juego; los portales cambian de nivel y no bloquean.
  CollisionCharacteristic.prototype.collidesAt = function(game, entity, x, z, excludedEntity, canPush){
    const bounds = this.getBoundsAt(entity, x, entity.group.position.y, z);
    if(!bounds.length) return false;
    if(PortalCharacteristic.checkEntry(game, entity, bounds)) return false;
    for(const otherEntity of game.entities){
      if(otherEntity === entity || otherEntity === excludedEntity || otherEntity.stored || !otherEntity.collision) continue;
      if(entity.has('navigation') && otherEntity.has('powerUp')) continue;
      const otherPosition = otherEntity.group.position;
      const otherBounds = otherEntity.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
      if(CollisionCharacteristic.overlapsAny(bounds, otherBounds)){
        if(canPush && otherEntity.has('pushable') && otherEntity.getCharacteristic('pushable').allowsPass(game, otherEntity, x - entity.group.position.x, z - entity.group.position.z, entity, canPush)) continue;
        return true;
      }
    }
    return false;
  };
  window.CollisionCharacteristic = CollisionCharacteristic;
})();
