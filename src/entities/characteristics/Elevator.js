(function(){
  const SUPPORT_TOLERANCE = 1e-6;

  function ElevatorCharacteristic(options){
    options = options || {};
    const speed = Number(options.speed);
    const minY = Number(options.minY);
    const maxY = Number(options.maxY);
    if(!Number.isFinite(speed) || speed <= 0) throw new Error('Velocidad invalida para elevator: ' + options.speed);
    if(!Number.isFinite(minY) || !Number.isFinite(maxY) || minY > maxY){
      throw new Error('Limites invalidos para elevator');
    }
    this.speed = speed;
    this.minY = minY;
    this.maxY = maxY;
    this.initialDirection = options.direction === undefined ? 1 : Number(options.direction);
    if(this.initialDirection !== 1 && this.initialDirection !== -1){
      throw new Error('Direccion invalida para elevator: ' + options.direction);
    }
    this.direction = this.initialDirection;
  }
  ElevatorCharacteristic.isEnabled = function(value){
    return value === true || (!!value && typeof value === 'object');
  };
  ElevatorCharacteristic.getOptions = function(options, instance){
    return instance && instance.elevator && typeof instance.elevator === 'object'
      ? Object.assign({}, options, instance.elevator)
      : options;
  };
  ElevatorCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('Elevator necesita collision');
    const y = entity.instance.y === undefined ? 0 : Number(entity.instance.y);
    if(!Number.isFinite(y) || y < this.minY || y > this.maxY){
      throw new Error('Posicion inicial fuera de los limites de elevator');
    }
  };
  ElevatorCharacteristic.prototype.resetState = function(){
    this.direction = this.initialDirection;
  };

  function isSupported(game, entity, support){
    if(entity === support || entity.stored || support.stored || !entity.collision || !support.collision
      || entity.has('portal') || support.has('portal') || entity.has('elevator')) return false;
    if(support === game.controlledEntity && !entity.has('pushable')) return false;
    if(entity.definition
      && !entity.has('gravity') && !entity.has('movement') && !entity.has('pushable') && !entity.has('throwable')) return false;
    if(entity.velocityY > 0) return false;
    const position = entity.getPosition();
    const supportPosition = support.getPosition();
    const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
    const supportBounds = support.getCollisionBoundsAt(supportPosition.x, supportPosition.y, supportPosition.z);
    if(!bounds || !supportBounds) return false;
    return bounds.some(function(bound){
      return supportBounds.some(function(supportBound){
        return CollisionCharacteristic.overlaps2d(bound, supportBound)
          && Math.abs(bound.minY - supportBound.maxY) <= SUPPORT_TOLERANCE;
      });
    });
  }

  function getSupportedEntities(game, elevator){
    const supported = new Set([elevator]);
    let changed = true;
    while(changed){
      changed = false;
      for(const entity of game.entities){
        if(supported.has(entity)) continue;
        for(const support of supported){
          if(isSupported(game, entity, support)){
            supported.add(entity);
            changed = true;
            break;
          }
        }
      }
    }
    return supported;
  }

  function boundsAtPosition(moving, y){
    const position = moving.getPosition();
    return moving.getCollisionBoundsAt(position.x, y, position.z);
  }

  function overlapsHorizontal(first, second){
    return first.minX < second.maxX && first.maxX > second.minX
      && first.minZ < second.maxZ && first.maxZ > second.minZ;
  }

  function overlapsBounds(first, second){
    return first.some(function(a){
      return second.some(function(b){
        return overlapsHorizontal(a, b) && CollisionCharacteristic.overlapsY(a, b);
      });
    });
  }

  function getGroupPositions(group, offset, virtualY){
    const positions = new Map();
    const placed = [];
    for(const moving of group){
      const startY = virtualY.has(moving) ? virtualY.get(moving) : moving.getPosition().y;
      let y = startY + offset;
      let bounds = boundsAtPosition(moving, y);
      if(offset !== 0 && bounds){
        // Preserve touching faces when floating-point addition rounds them into each other.
        for(const other of placed){
          if(!overlapsBounds(bounds, other.bounds)) continue;
          const currentBounds = boundsAtPosition(moving, startY);
          if(overlapsBounds(currentBounds, other.originalBounds)) continue;
          let adjustment = 0;
          for(const bound of bounds) for(const supportBound of other.bounds){
            if(overlapsHorizontal(bound, supportBound) && CollisionCharacteristic.overlapsY(bound, supportBound)){
              adjustment = Math.max(adjustment, supportBound.maxY - bound.minY);
            }
          }
          if(adjustment > SUPPORT_TOLERANCE) continue;
          y += adjustment + Number.EPSILON * Math.max(1, Math.abs(y));
          bounds = boundsAtPosition(moving, y);
        }
      }
      positions.set(moving, y);
      if(bounds) placed.push({
        bounds:bounds,
        originalBounds:boundsAtPosition(moving, startY)
      });
    }
    return positions;
  }

  function getObstacles(game, group, virtualY){
    const obstacles = [];
    for(const other of game.entities){
      if(group.has(other) || other.stored || !other.collision || other.has('portal')) continue;
      const otherPosition = other.getPosition();
      const y = virtualY.has(other) ? virtualY.get(other) : otherPosition.y;
      const otherBounds = other.getCollisionBoundsAt(otherPosition.x, y, otherPosition.z);
      if(otherBounds) obstacles.push(otherBounds);
    }
    return obstacles;
  }

  function isClear(group, obstacles, offset, virtualY){
    const positions = getGroupPositions(group, offset, virtualY);
    for(const moving of group){
      const bounds = boundsAtPosition(moving, positions.get(moving));
      if(!bounds) continue;
      for(const otherBounds of obstacles){
        if(overlapsBounds(bounds, otherBounds)) return false;
      }
    }
    return true;
  }

  function getVerticalLimit(group, obstacles, delta, virtualY){
    let distance = Math.abs(delta);
    const direction = Math.sign(delta);
    const positions = getGroupPositions(group, 0, virtualY);
    for(const moving of group){
      const currentBounds = boundsAtPosition(moving, positions.get(moving));
      if(!currentBounds) continue;
      for(const otherBounds of obstacles){
        for(const current of currentBounds){
          for(const obstacle of otherBounds){
            if(!overlapsHorizontal(current, obstacle)) continue;
            if(CollisionCharacteristic.overlapsY(current, obstacle)) return 0;
            const gap = direction > 0
              ? obstacle.minY - current.maxY
              : current.minY - obstacle.maxY;
            if(gap >= 0) distance = Math.min(distance, gap);
          }
        }
      }
    }
    let limit = direction * distance;
    if(!isClear(group, obstacles, limit, virtualY)){
      let low = 0;
      let high = distance;
      for(let i = 0; i < 64; i += 1){
        const mid = (low + high) / 2;
        if(mid === low || mid === high) break;
        if(isClear(group, obstacles, direction * mid, virtualY)) low = mid;
        else high = mid;
      }
      limit = direction * low;
    }
    return limit;
  }

  function getSupportGraph(game, group){
    const graph = new Map();
    for(const entity of group){
      const supports = new Set();
      for(const support of group){
        if(isSupported(game, entity, support)) supports.add(support);
      }
      graph.set(entity, supports);
    }
    return graph;
  }

  function detachBlocked(group, elevator, graph, blocked){
    const connected = new Set([elevator]);
    let changed = true;
    while(changed){
      changed = false;
      for(const entity of group){
        if(connected.has(entity) || blocked.has(entity)) continue;
        for(const support of graph.get(entity)){
          if(connected.has(support)){
            connected.add(entity);
            changed = true;
            break;
          }
        }
      }
    }
    const detached = [];
    for(const entity of group){
      if(!connected.has(entity)){
        group.delete(entity);
        detached.push(entity);
      }
    }
    return detached;
  }

  ElevatorCharacteristic.prototype.update = function(game, entity, dt){
    if(dt <= 0 || entity.stored || entity.alive === false || this.minY === this.maxY) return null;
    let remaining = this.speed * dt;
    const group = getSupportedEntities(game, entity);
    const graph = getSupportGraph(game, group);
    const virtualY = new Map();
    const detached = new Set();
    for(const member of group) virtualY.set(member, member.getPosition().y);
    while(remaining > 0){
      const boundary = this.direction > 0 ? this.maxY : this.minY;
      const distanceToBoundary = Math.max(0, this.direction * (boundary - virtualY.get(entity)));
      if(distanceToBoundary === 0){
        this.direction *= -1;
        continue;
      }
      const requestedDistance = Math.min(remaining, distanceToBoundary);
      const requested = this.direction * requestedDistance;
      const obstacles = getObstacles(game, group, virtualY);
      const limits = new Map();
      let distance = Math.abs(getVerticalLimit(group, obstacles, requested, virtualY));
      for(const member of group){
        const limit = Math.abs(getVerticalLimit(new Set([member]), obstacles, requested, virtualY));
        limits.set(member, limit);
        distance = Math.min(distance, limit);
      }
      if(distance > 0){
        const positions = getGroupPositions(group, this.direction * distance, virtualY);
        for(const [member, y] of positions) virtualY.set(member, y);
        remaining -= distance;
      }
      if(distance < requestedDistance){
        const tolerance = Number.EPSILON * Math.max(1, requestedDistance, Math.abs(virtualY.get(entity))) * 8;
        if(limits.get(entity) <= distance + tolerance) break;
        const blocked = new Set();
        for(const [member, limit] of limits){
          if(member !== entity && limit <= distance + tolerance) blocked.add(member);
        }
        if(!blocked.size) throw new Error('No se pudo identificar la colision de elevator');
        for(const member of detachBlocked(group, entity, graph, blocked)) detached.add(member);
        continue;
      }
      if(requestedDistance === distanceToBoundary) this.direction *= -1;
      else break;
    }
    const members = Array.from(virtualY.keys());
    members.sort(function(a, b){
      const deltaA = virtualY.get(a) - a.getPosition().y;
      const deltaB = virtualY.get(b) - b.getPosition().y;
      if((deltaA < 0) !== (deltaB < 0)) return deltaA < 0 ? -1 : 1;
      return deltaA < 0 ? a.getPosition().y - b.getPosition().y : b.getPosition().y - a.getPosition().y;
    });
    for(const member of members){
      member.getPosition().y = virtualY.get(member);
    }
    for(const member of detached){
      member.isGrounded = game.entities.some(function(support){ return isSupported(game, member, support); });
    }
    return group;
  };

  ElevatorCharacteristic.updateAll = function(game, dt){
    if(dt <= 0) return;
    const moved = new Set();
    for(const entity of game.entities){
      if(!moved.has(entity) && entity.has('elevator')){
        const group = entity.getCharacteristic('elevator').update(game, entity, dt);
        if(group) for(const member of group) moved.add(member);
      }
    }
  };
  window.ElevatorCharacteristic = ElevatorCharacteristic;
})();
