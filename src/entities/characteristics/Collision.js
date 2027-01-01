(function(){
  function resolveValue(value, instance){
    if(typeof value !== 'string' || value.indexOf('instance.') !== 0) return Number(value) || 0;
    return Number(instance[value.slice(9)]) || 0;
  }
  function rotatedBounds(matrix, x, y, z, centerX, centerY, centerZ, width, height, depth){
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const halfDepth = depth / 2;
    const transformedX = matrix.m00 * centerX + matrix.m01 * centerY + matrix.m02 * centerZ;
    const transformedY = matrix.m10 * centerX + matrix.m11 * centerY + matrix.m12 * centerZ;
    const transformedZ = matrix.m20 * centerX + matrix.m21 * centerY + matrix.m22 * centerZ;
    const extentX = Math.abs(matrix.m00) * halfWidth + Math.abs(matrix.m01) * halfHeight + Math.abs(matrix.m02) * halfDepth;
    const extentY = Math.abs(matrix.m10) * halfWidth + Math.abs(matrix.m11) * halfHeight + Math.abs(matrix.m12) * halfDepth;
    const extentZ = Math.abs(matrix.m20) * halfWidth + Math.abs(matrix.m21) * halfHeight + Math.abs(matrix.m22) * halfDepth;
    return {
      minX:x + (transformedX - extentX), maxX:x + (transformedX + extentX),
      minY:y + (transformedY - extentY), maxY:y + (transformedY + extentY),
      minZ:z + (transformedZ - extentZ), maxZ:z + (transformedZ + extentZ)
    };
  }
  function CollisionCharacteristic(options){
    options = options || {};
    this.volumes = Array.isArray(options) ? options : [options];
    this.radius = (this.volumes.find(function(volume){ return volume.radius; }) || {}).radius || 0.6;
    this.rotationMatrix = null;
    this.rotationX = null;
    this.rotationY = null;
    this.rotationZ = null;
    this.yawSin = 0;
    this.yawCos = 1;
  }
  CollisionCharacteristic.prototype.isEnabled = function(){ return this.volumes.some(function(volume){ return !!(volume.boundingBox || volume.box || volume.cylinder || volume.radius); }); };
  CollisionCharacteristic.prototype.getBoundsAt = function(entity, x, y, z){
    const bounds = [];
    const rotation = entity.instance.rotation || {};
    const rotationX = Number(rotation.x) || 0;
    const rotationY = Number(rotation.y) || 0;
    const rotationZ = Number(rotation.z) || 0;
    if(rotationX !== this.rotationX || rotationY !== this.rotationY || rotationZ !== this.rotationZ){
      const halfX = THREE.MathUtils.degToRad(rotationX) / 2;
      const halfY = THREE.MathUtils.degToRad(rotationY) / 2;
      const halfZ = THREE.MathUtils.degToRad(rotationZ) / 2;
      const sinX = Math.sin(halfX); const cosX = Math.cos(halfX);
      const sinY = Math.sin(halfY); const cosY = Math.cos(halfY);
      const sinZ = Math.sin(halfZ); const cosZ = Math.cos(halfZ);
      const qx = sinX * cosY * cosZ + cosX * sinY * sinZ;
      const qy = cosX * sinY * cosZ - sinX * cosY * sinZ;
      const qz = cosX * cosY * sinZ + sinX * sinY * cosZ;
      const qw = cosX * cosY * cosZ - sinX * sinY * sinZ;
      this.rotationMatrix = {
        m00: 1 - 2 * (qy * qy + qz * qz),
        m01: 2 * (qx * qy - qz * qw),
        m02: 2 * (qx * qz + qy * qw),
        m10: 2 * (qx * qy + qz * qw),
        m11: 1 - 2 * (qx * qx + qz * qz),
        m12: 2 * (qy * qz - qx * qw),
        m20: 2 * (qx * qz - qy * qw),
        m21: 2 * (qy * qz + qx * qw),
        m22: 1 - 2 * (qx * qx + qy * qy)
      };
      this.rotationX = rotationX;
      this.rotationY = rotationY;
      this.rotationZ = rotationZ;
      this.yawSin = Math.sin(THREE.MathUtils.degToRad(rotationY));
      this.yawCos = Math.cos(THREE.MathUtils.degToRad(rotationY));
    }
    const matrix = this.rotationMatrix;
    for(const volume of this.volumes){
      const box = volume.boundingBox || volume.box;
      const offset = (box && box.offset) || volume.offset || {};
      if(box){
        const width = resolveValue(box.width, entity.instance);
        const height = resolveValue(box.height, entity.instance);
        const depth = resolveValue(box.depth, entity.instance);
        bounds.push(rotatedBounds(matrix, x, y, z, offset.x || 0, (offset.y || 0) + height / 2, offset.z || 0, width, height, depth));
      } else if(volume.cylinder){
        // El cilindro es vertical y solo le afecta el giro en Y (sobre su desplazamiento).
        const cylinder = volume.cylinder;
        const radius = resolveValue(cylinder.radius, entity.instance);
        const height = resolveValue(cylinder.height, entity.instance);
        const cylinderOffset = cylinder.offset || {};
        const centerX = x + this.yawCos * (cylinderOffset.x || 0) + this.yawSin * (cylinderOffset.z || 0);
        const centerZ = z - this.yawSin * (cylinderOffset.x || 0) + this.yawCos * (cylinderOffset.z || 0);
        const minY = y + (cylinderOffset.y || 0);
        bounds.push({ shape:'cylinder', radius:radius, centerX:centerX, centerZ:centerZ, minX:centerX - radius, maxX:centerX + radius, minY:minY, maxY:minY + height, minZ:centerZ - radius, maxZ:centerZ + radius });
      } else if(volume.radius){
        const radius = resolveValue(volume.radius, entity.instance);
        bounds.push(rotatedBounds(matrix, x, y, z, offset.x || 0, (offset.y || 0) + radius, offset.z || 0, radius * 2, radius * 2, radius * 2));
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
  function canEscapeElevator(currentBounds, nextBounds, elevatorBounds){
    for(let i = 0; i < nextBounds.length; i += 1){
      for(const elevatorBound of elevatorBounds){
        const next = nextBounds[i];
        if(!CollisionCharacteristic.overlaps2d(next, elevatorBound) || !CollisionCharacteristic.overlapsY(next, elevatorBound)) continue;
        const current = currentBounds[i];
        if(!current || !CollisionCharacteristic.overlaps2d(current, elevatorBound)
          || !CollisionCharacteristic.overlapsY(current, elevatorBound)) return false;
        const overlap = function(a, b, min, max){
          return Math.max(0, Math.min(a[max], b[max]) - Math.max(a[min], b[min]));
        };
        if(overlap(next, elevatorBound, 'minX', 'maxX') > overlap(current, elevatorBound, 'minX', 'maxX')
          || overlap(next, elevatorBound, 'minZ', 'maxZ') > overlap(current, elevatorBound, 'minZ', 'maxZ')) return false;
      }
    }
    return true;
  }
  // Comprueba si la entidad colisionaría en (x, z) con otra entidad del juego; los portales cambian de nivel y no bloquean.
  CollisionCharacteristic.prototype.collidesAt = function(game, entity, x, z, excludedEntity, canPush, probe){
    const bounds = this.getBoundsAt(entity, x, entity.group.position.y, z);
    if(!bounds.length) return false;
    if(PortalCharacteristic.checkEntry(game, entity, bounds)) return false;
    for(const otherEntity of game.entities){
      if(otherEntity === entity || otherEntity === excludedEntity || otherEntity.stored || !otherEntity.collision) continue;
      const isPlayerTrap = entity === game.controlledEntity
        && otherEntity.has('disappearTraps');
      const isDisappearTrap = otherEntity.has('disappearTraps');
      if(entity.has('navigation') && 
        !otherEntity.has('elevator') && 
        (otherEntity.has('checkpoint') || (otherEntity.has('showMenu') && !otherEntity.has('powerUp')) || (otherEntity.definition && otherEntity.definition.type === 'easterEgg')) &&
        !isPlayerTrap) continue;
      const otherPosition = otherEntity.group.position;
      if(isDisappearTrap){
        const trap = otherEntity.getCharacteristic('disappearTraps');
        const triggerBounds = trap.getTriggerBoundsAt(otherEntity, otherPosition.x, otherPosition.y, otherPosition.z);
        if(CollisionCharacteristic.overlapsAny(bounds, triggerBounds)){
          trap.arm();
        }
      }
      const otherBounds = otherEntity.getCollisionBoundsAt(otherPosition.x, otherPosition.y, otherPosition.z);
      if(CollisionCharacteristic.overlapsAny(bounds, otherBounds)){
        if(!probe && canPush !== 'test' && canPush !== 'testchain' && otherEntity.has('powerUp')){
          otherEntity.getCharacteristic('powerUp').arm(entity);
        }
        if(otherEntity.has('elevator')){
          const current = entity.group.position;
          const currentBounds = this.getBoundsAt(entity, current.x, current.y, current.z);
          if(canEscapeElevator(currentBounds, bounds, otherBounds)) continue;
        }
        if(!probe && canPush !== 'test' && canPush !== 'testchain' && window.FXSoundCharacteristic){
          window.FXSoundCharacteristic.contact(game, entity, otherEntity);
          window.FXSoundCharacteristic.contact(game, otherEntity, entity);
        }
        if(otherEntity.has('elevator')) return true;
        if(canPush && otherEntity.has('pushable') && otherEntity.getCharacteristic('pushable').allowsPass(game, otherEntity, x - entity.group.position.x, z - entity.group.position.z, entity, canPush)) continue;
        if(canPush !== 'test' && canPush !== 'testchain' && otherEntity.has('throwable')){
          const throwable = otherEntity.getCharacteristic('throwable');
          if(throwable.receiveImpact){
            throwable.receiveImpact(entity, x - entity.group.position.x, z - entity.group.position.z);
          }
        }
        return true;
      }
    }
    return false;
  };
  window.CollisionCharacteristic = CollisionCharacteristic;
})();
