// Resuelve el portal de destino y coloca al jugador delante, orientado al interior del nivel.
(function(){
  const ARRIVAL_CLEARANCE = 0.05;
  const INWARD_DIRECTIONS = {
    Oeste: { x: 1, z: 0 },
    Este: { x: -1, z: 0 },
    Norte: { x: 0, z: 1 },
    Sur: { x: 0, z: -1 }
  };

  function PortalCharacteristic(options){
    options = options || {};
    this.level = options.level || options.targetLevel;
    this.menu = options.menu;
    this.type = options.type === undefined ? 'endgame' : options.type;
    if(this.type !== 'endgame') throw new Error('Tipo de portal no válido: ' + this.type);
    this.door = options.door;
    this.coordY = options.coordY;
  }
  PortalCharacteristic.getOptions = function(options, instance){
    return instance.portal ? Object.assign({}, options, instance.portal) : options;
  };
  PortalCharacteristic.prototype.getDestination = function(){
    return { level:this.level, menu:this.menu, type:this.type, door:this.door, coordY:this.coordY };
  };
  PortalCharacteristic._getArrival = function(destinationLevel, doorName, entityBounds, entityPosition, coordY, entityDirection){
    const hasCoordY = coordY !== undefined && coordY !== null && coordY !== '';
    const arrivalY = hasCoordY ? Number(coordY) : NaN;
    if(hasCoordY){
      if(!entityPosition
        || !Number.isFinite(Number(entityPosition.x))
        || !Number.isFinite(Number(entityPosition.z))
        || !Number.isFinite(arrivalY)){
        throw new Error('Portal con coordY requiere posición horizontal y coordY válidas');
      }
      return {
        position: {
          x: Number(entityPosition.x),
          y: arrivalY,
          z: Number(entityPosition.z)
        },
        direction: entityDirection || null
      };
    }
    if(!doorName) throw new Error('Portal sin puerta requiere coordY');
    const door = destinationLevel.entities.find(function(entity){
      return entity.type === 'Portal' && entity.name === doorName;
    });
    if(!door) throw new Error('Portal destino no encontrado: ' + doorName);
    const sideMatch = /^Portal_(Oeste|Este|Norte|Sur)_/.exec(door.name || '');
    const direction = sideMatch && INWARD_DIRECTIONS[sideMatch[1]];
    if(!direction) throw new Error('Nombre de portal destino no válido: ' + doorName);

    const axis = direction.x ? 'x' : 'z';
    const doorSize = Number(direction.x ? door.width : door.depth);
    if(!Number.isFinite(doorSize) || doorSize <= 0) throw new Error('Dimensión del portal destino no válida: ' + doorName);
    const doorX = Number(door.x);
    const doorY = Number(door.y);
    const doorZ = Number(door.z);
    if(!Number.isFinite(doorX) || !Number.isFinite(doorY) || !Number.isFinite(doorZ)){
      throw new Error('Posición del portal destino no válida: ' + doorName);
    }
    const playerHalfExtent = entityBounds.reduce(function(maxExtent, bound){
      const extent = (bound['max' + axis.toUpperCase()] - bound['min' + axis.toUpperCase()]) / 2;
      return Math.max(maxExtent, extent);
    }, 0);
    if(!Number.isFinite(playerHalfExtent) || playerHalfExtent <= 0) throw new Error('Colisión del jugador no válida al entrar en ' + doorName);
    const offset = doorSize / 2 + playerHalfExtent + ARRIVAL_CLEARANCE;
    return {
      position: {
        x: doorX + direction.x * offset,
        y: doorY,
        z: doorZ + direction.z * offset
      },
      direction: direction
    };
  };
  // Cambia de nivel o abre un menú cuando una entidad navegable entra en un portal.
  PortalCharacteristic.checkEntry = function(game, entity, bounds, descendingBounds){
    if(!entity.has('navigation')) return false;
    for(const portal of game.entities){
      if(!portal.has('portal') || !portal.collision) continue;
      const destination = portal.getCharacteristic('portal').getDestination();
      if(!destination || (!destination.level && !destination.menu)) continue;
      if(destination.menu && entity !== game.controlledEntity) continue;
      const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
      if(!CollisionCharacteristic.overlapsAny(bounds, portalBounds)) continue;
      if(destination.menu){
        game.goToMenu(destination.menu);
        if(window.FXSoundCharacteristic) window.FXSoundCharacteristic.contact(game, entity, portal);
        if(destination.type === 'endgame') game.levelManager.unloadAllLevels();
        return true;
      }
      if(window.FXSoundCharacteristic) window.FXSoundCharacteristic.contact(game, entity, portal);
      const destinationLevel = game.levelManager.getLevel(destination.level);
      if(!destinationLevel) throw new Error('Nivel destino no encontrado: ' + destination.level);
      const rotation = entity.instance && entity.instance.rotation || {};
      const modelRotationY = entity.has('view3d')
        ? (Number(rotation.y) || 0) * Math.PI / 180
        : 0;
      const facingAngle = Number(entity.group && entity.group.rotation && entity.group.rotation.y) + modelRotationY;
      const entityDirection = entity.group
        && Number.isFinite(facingAngle)
        ? { x: Math.sin(facingAngle), z: Math.cos(facingAngle) }
        : null;
      const arrival = PortalCharacteristic._getArrival(
        destinationLevel,
        destination.door,
        bounds,
        entity.group && entity.group.position,
        destination.coordY,
        entityDirection
      );
      if(entity === game.controlledEntity && descendingBounds && descendingBounds.some(function(bound){
        return portalBounds.some(function(portalBound){
          return bound.minY >= portalBound.maxY && CollisionCharacteristic.overlaps2d(bound, portalBound);
        });
      })){
        game._suppressRepeatedJump = true;
      }
      game.loadLevel(destination.level, arrival.position, arrival.direction, { keepLives: true });
      return true;
    }
    return false;
  };
  window.PortalCharacteristic = PortalCharacteristic;
})();
