// game.js — versión standalone movida a src, expone `Game` en window y arranca el juego
// Encapsula la implementación del juego y evita contaminar el ámbito global.
(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Game');
  if(typeof EntityFactory === 'undefined') return console.error('EntityFactory no encontrada');

  // Inicializa la escena, la cámara, las entidades, los menús y los controles.
  function Game(){
    console.log('Game: constructor start');
    this.canvas = document.createElement('canvas'); document.body.appendChild(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio); 
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x171923); 
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene(); 
    this.level = window.Level1 || { entities: [] }; 
    this.gameOver = false; 
    this.started = false; 
    this._doorBounceContact = null;
    this._consumedPowerUps = new Set();

    // Configuración de las cámaras y los controles delegada en CameraManager
    if(typeof CameraManager === 'undefined') throw new Error('CameraManager no encontrado');
    this.cameraManager = new CameraManager(this.renderer, this.level);

    // Configuración de la luz delegada en LightManager
    if(typeof LightManager === 'undefined') throw new Error('LightManager no encontrado');
    this.lightManager = new LightManager(this.scene, this.level);

    const entities = Array.isArray(this.level.entities) ? this.level.entities : [];
    const self = this;
    this.entityFactory = new EntityFactory(window.EntityDefinitions);

    // Convierte cada definición del nivel en una entidad jugable.
    this.entities = entities.map(function(definition){ return self.entityFactory.create(definition); });
    // Localiza la entidad controlada por las características de navegación y movimiento.
    this.controlledEntity = this.entities.find(function(entity){ return entity.has('navigation') && entity.has('movement'); });
    this.navigationEntity = this.entities.find(function(entity){ return entity.has('navigation'); });
    for(const entity of this.entities){
      this.scene.add(entity.group);
    }
    this.debugger = new Debug(this);
    this.debugger.initializeLevel();
    this.overlay = document.getElementById('overlay');
    this.loadingOverlay = document.getElementById('loading-overlay');
    this.levelTransitioned = false;
    this._preloadLinkedLevels();
    this.updateOverlay();
    this.gameOverMenu = window.MenuManager && window.MenuManager.get('game-over');
    if(!this.gameOverMenu) throw new Error('Menú game-over no encontrado');
    // Conecta la acción de reinicio del menú con el juego.
    this.gameOverMenu.setAction('restartGame', function(){ self.restartGame(); });
    // Conecta la acción de volver al menú principal.
    this.gameOverMenu.setAction('goToMainMenu', function(){ self.goToMainMenu(); });
    this.mainMenu = window.MenuManager && window.MenuManager.get('main-menu');
    if(!this.mainMenu) throw new Error('Menú principal no encontrado');
    window.MenuManager.setAction('goToMenu', function(parameters){ self.goToMenu(parameters.menu); });
    // Conecta el botón de inicio con el arranque de la partida.
    this.mainMenu.setAction('startGame', function(parameters){ self.start(parameters.level); });
    // Procesa las teclas de depuración, movimiento, salto y cámara.
    window.addEventListener('keydown', function(e){ if(e.key === 'z' || e.key === 'Z'){ if(!e.repeat) self.debugger.toggle(); return; } if(!self.started || self.gameOver) return; if(e.key === 'Control'){ e.preventDefault(); if(!e.repeat && !self.dying && !self.levelLoading) self._toggleStoredEntity(); return; } if(e.key === 'p' || e.key === 'P') { self.cameraManager.toggleProjection(); return; } if(e.key === 'w' || e.key === 'W') { e.preventDefault(); self.cameraManager.zoom(-1); } if(e.key === 's' || e.key === 'S') { e.preventDefault(); self.cameraManager.zoom(1); } if(e.key === 'a' || e.key === 'A') { e.preventDefault(); self.cameraManager.rotate(1); } if(e.key === 'd' || e.key === 'D') { e.preventDefault(); self.cameraManager.rotate(-1); } if(e.key === ' ') { e.preventDefault(); if(self.controlledEntity) self.controlledEntity.perform('jump'); } if(e.key === 'r' || e.key === 'R') self.cameraManager.reset(); });
    // Ajusta la cámara y el renderizador al cambiar el tamaño de la ventana.
    window.addEventListener('resize', function(){ self.onResize(); });
    this._last = performance.now();
    this._rafId = null;
  }
  // Actualiza el texto de controles y vidas mostrado al jugador.
  Game.prototype.updateOverlay = function(){};
  // Carga un nivel declarado globalmente y coloca allí la entidad navegable.
  Game.prototype.loadLevel = function(levelName, position, direction, options){
    const nextLevel = (window.Levels && window.Levels[levelName]) || window[levelName];
    if(!nextLevel) throw new Error('Nivel no encontrado: ' + levelName);
    if(this.levelLoading) return;
    const previousLife = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    const previousLives = previousLife ? previousLife.currentLives : null;
    const previousControlled = this.controlledEntity;
    this.entryPoint = position ? { position: position, direction: direction } : null;
    this.levelTransitioned = true;
    this.levelLoading = true;
    this._doorBounceContact = null;
    if(this.loadingOverlay) this.loadingOverlay.hidden = false;
    for(const entity of this.entities) this.scene.remove(entity.group);
    this.debugger.clearLevel();
    const previousName = this.currentLevelName || (this.level && this.level.name);
    this.level = nextLevel;
    this.cameraManager.applyLevelDistances(this.level);
    this.lightManager.applyLevelConfig(this.level);
    this.onResize();
    const definitions = Array.isArray(nextLevel.entities) ? nextLevel.entities : [];
    const self = this;
    if(!this._preloadedLevels) this._preloadedLevels = new Map();
    if(previousName && this.entities && this.entities.length){
      for(const entity of this.entities){
        entity.reset();
        entity.stored = false;
        const carry = entity.getCharacteristic('carry');
        if(carry) carry.storedEntities.length = 0;
      }
      this._preloadedLevels.set(previousName, this.entities);
    }
    this.originLevelName = previousName;
    this.currentLevelName = levelName;
    const preloaded = this._preloadedLevels.get(levelName);
    if(preloaded) this._preloadedLevels.delete(levelName);
    this.entities = preloaded || definitions.map(function(definition){ return self.entityFactory.create(definition); });
    this.controlledEntity = this.entities.find(function(entity){ return entity.has('navigation') && entity.has('movement'); });
    this.navigationEntity = this.entities.find(function(entity){ return entity.has('navigation'); });
    if(options && options.keepLives && previousControlled && previousControlled !== this.controlledEntity && previousControlled.transferPowerUpsTo){
      previousControlled.transferPowerUpsTo(this.controlledEntity);
    }
    this._applyConsumedPowerUps(levelName);
    const newLife = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    if(options && options.keepLives && newLife && previousLives !== null) newLife.currentLives = previousLives;
    this._placeAtEntryPoint();
    for(const entity of this.entities){
      if(!entity.stored) this.scene.add(entity.group);
    }
    this.debugger.initializeLevel();
    this._setNavigationEnabled(this.started && !this.gameOver);
    this.updateOverlay();
    const entitiesReady = this.entities.map(function(entity){ return entity.ready; });
    Promise.all(entitiesReady).then(function(){
      self.levelLoading = false;
      self.levelTransitioned = false;
      if(self.loadingOverlay) self.loadingOverlay.hidden = true;
      self._preloadLinkedLevels();
    }).catch(function(error){
      console.error('Error cargando el nivel', error);
      self.levelLoading = false;
      self.levelTransitioned = false;
      if(self.loadingOverlay) self.loadingOverlay.hidden = true;
    });
  };
  // Crea en segundo plano las entidades de los niveles a los que llevan los portales del nivel activo.
  Game.prototype._preloadLinkedLevels = function(){
    if(!this._preloadedLevels) this._preloadedLevels = new Map();
    const self = this;
    const names = new Set();
    for(const entity of this.entities){
      if(!entity.has('portal')) continue;
      const destination = entity.getCharacteristic('portal').getDestination();
      if(destination && destination.level) names.add(destination.level);
    }
    names.forEach(function(name){
      if(self._preloadedLevels.has(name)) return;
      const level = (window.Levels && window.Levels[name]) || window[name];
      if(!level) return;
      const definitions = Array.isArray(level.entities) ? level.entities : [];
      self._preloadedLevels.set(name, definitions.map(function(definition){ return self.entityFactory.create(definition); }));
    });
    for(const name of Array.from(this._preloadedLevels.keys())){
      if(!names.has(name) && name !== this.originLevelName){
        for(const entity of this._preloadedLevels.get(name)) self._disposeEntity(entity);
        this._preloadedLevels.delete(name);
      }
    }
  };
  // Libera la memoria de GPU de geometrías, materiales y texturas de una entidad descartada.
  Game.prototype._disposeEntity = function(entity){
    Promise.resolve(entity.ready).catch(function(){}).then(function(){
      if(entity.has('animation')) entity.getCharacteristic('animation').dispose();
      Game._disposeObject(entity.group);
    });
  };
  Game._disposeObject = function(root){
    root.traverse(function(object){
      if(object.geometry) object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for(const material of materials){
        if(!material) continue;
        for(const key in material){ if(material[key] && material[key].isTexture) material[key].dispose(); }
        material.dispose();
      }
    });
  };
  // Coloca la entidad navegable en la puerta por la que entró al nivel actual, si la hay.
  Game.prototype._placeAtEntryPoint = function(){
    const entry = this.entryPoint;
    const entity = this.navigationEntity;
    if(!entry || !entity) return;
    entity.setPosition(entry.position.x || 0, entry.position.z || 0, entry.position.y || 0);
    const direction = entry.direction;
    if(!direction) return;
    const directionX = Number(direction.x) || 0;
    const directionZ = Number(direction.z) || 0;
    if(directionX === 0 && directionZ === 0) return;
    const rotation = entity.instance.rotation || {};
    const modelRotationY = entity.has('view3d') ? THREE.MathUtils.degToRad(Number(rotation.y) || 0) : 0;
    entity.group.rotation.y = Math.atan2(directionX, directionZ) - modelRotationY;
  };
  // Obtiene las vidas de la entidad controlada o indica que no tiene vidas configuradas.
  Game.prototype._getControlledLives = function(){
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    return life ? life.currentLives : '-';
  };

  // Gestiona el daño recibido por la entidad controlada y muestra Game Over cuando corresponde.
  Game.prototype.onControlledEntityHit = function(){
    if(this.gameOver || this.dying) return;
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    if(!life) return;
    life.lose();
    const player = this.controlledEntity;
    this.dying = true;
    player.group.visible = false;
    this.smoke = new SmokeEffect(player.group.position, { duration: 1 });
    this.scene.add(this.smoke.group);
    this._smokeCallback = function(){
      player.group.visible = true;
      this._finishLifeLoss(life);
    }.bind(this);
  };
  // Aplica la consecuencia de perder una vida una vez terminado el humo.
  Game.prototype._finishLifeLoss = function(life){
    if(!life.isAlive()){
      this.gameOver = true;
      this.started = false;
      this._unloadAllLevels();
      this.cameraManager.controls.enabled = false;
      this._setNavigationEnabled(false);
      this.mainMenu.hide();
      this.updateOverlay();
      this.gameOverMenu.show();
      return;
    }
    this.resetLevel();
  };
  // Muestra el HUD solo con un nivel en pantalla y actualiza sus valores.
  Game.prototype._updateHud = function(){
    const hud = window.Hud;
    if(!hud) return;
    const visible = !!(this.started && !this.gameOver && this.entities.length);
    hud.setVisible(visible);
    if(!visible) return;
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    hud.setImageState('hud-batbag', !!(this.controlledEntity && this.controlledEntity.has('carry')));
    hud.update({
      lives: life ? life.currentLives : '-',
      maxLives: life ? life.maxLives : '-',
      level: this.currentLevelName || (this.level && this.level.name) || '-'
    });
  };
  // Avanza el humo de muerte y, al terminar, ejecuta la acción pendiente.
  Game.prototype._updateSmoke = function(dt){
    if(!this.smoke) return;
    if(this.smoke.update(dt)) return;
    this.smoke.dispose();
    this.smoke = null;
    this.dying = false;
    const callback = this._smokeCallback;
    this._smokeCallback = null;
    if(callback) callback();
  };
  // Descarga todas las entidades del nivel activo y de los niveles precargados, liberando su memoria.
  Game.prototype._unloadAllLevels = function(){
    for(const entity of this.entities){
      this.scene.remove(entity.group);
      this._disposeEntity(entity);
    }
    if(this._preloadedLevels){
      for(const entities of this._preloadedLevels.values()){
        for(const entity of entities) this._disposeEntity(entity);
      }
      this._preloadedLevels.clear();
    }
    this.debugger.clearLevel();
    this.entities = [];
    this.controlledEntity = null;
    this.navigationEntity = null;
    this.currentLevelName = null;
    this.originLevelName = null;
    this.entryPoint = null;
    this._doorBounceContact = null;
    this._consumedPowerUps = new Set();
  };
  // Devuelve todas las entidades, la cámara y la interfaz a su estado inicial.
  Game.prototype.resetLevel = function(){
    for(const entity of this.entities) entity.reset();
    this._placeAtEntryPoint();
    this.cameraManager.reset();
    this.updateOverlay();
  };
  // Reinicia la partida completa después de Game Over.
  Game.prototype.restartGame = function(){
    this.gameOver = false;
    this.gameOverMenu.hide();
    if(this.startLevelName) this.loadLevel(this.startLevelName);
    for(const entity of this.entities) entity.resetLife();
    this.resetLevel();
    this.started = true;
    this.cameraManager.controls.enabled = true;
    this._setNavigationEnabled(true);
    var self = this;
    // Reanuda el ciclo de actualización después del reinicio.
    this._scheduleTick();
  };
  // Detiene la partida y devuelve la interfaz al menú principal.
  Game.prototype.goToMainMenu = function(){
    this.gameOver = false;
    this.started = false;
    this.cameraManager.controls.enabled = false;
    this._setNavigationEnabled(false);
    for(const entity of this.entities) entity.resetLife();
    this.gameOverMenu.hide();
    this.resetLevel();
    this.mainMenu.show();
  };
  // Navega a otro menú y reinicia el estado al volver al menú principal.
  Game.prototype.goToMenu = function(menuName){
    if(menuName === 'main-menu') return this.goToMainMenu();
    window.MenuManager.goToMenu(menuName);
  };
  // Actualiza el tamaño del renderizador y la proyección de la cámara activa.
  Game.prototype.onResize = function(){
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cameraManager.onResize();
  };
  Game.prototype._scheduleTick = function(){
    if(this._rafId !== null) return;
    const self = this;
    this._rafId = requestAnimationFrame(function(t){
      self._rafId = null;
      self._tick(t);
    });
  };
  // Oculta los menús y comienza el ciclo de actualización de la partida.
  Game.prototype.start = function(levelName){
    if(this.started || this.gameOver) return;
    const previousStartLevel = this.startLevelName;
    const levelToLoad = levelName || previousStartLevel;
    this.startLevelName = levelToLoad || (this.level && this.level.name);
    const requestedLevel = levelToLoad && ((window.Levels && window.Levels[levelToLoad]) || window[levelToLoad]);
    if(requestedLevel && (requestedLevel !== this.level || !this.entities.length)) this.loadLevel(levelToLoad);
    this.mainMenu.hide(); this.gameOverMenu.hide(); this.started = true; this.cameraManager.controls.enabled = true; this._setNavigationEnabled(true); console.log('Game: start');
    this._scheduleTick();
  };
  Game.prototype._getCameraRelativeDirection = function(inputDirection){
    const cameraForward = this.cameraManager.camera.getWorldDirection(new THREE.Vector3());
    cameraForward.y = 0;
    if(cameraForward.lengthSq() === 0) return inputDirection.clone();
    cameraForward.normalize();
    const absX = Math.abs(cameraForward.x);
    const absZ = Math.abs(cameraForward.z);
    const forward = new THREE.Vector3();
    const isDiagonal = Math.abs(absX - absZ) < 1e-4;
    // En la diagonal exacta el ruido numérico no debe decidir el eje: se usa siempre el mismo desempate.
    if(isDiagonal ? cameraForward.x * cameraForward.z < 0 : absX > absZ){
      forward.x = Math.sign(cameraForward.x);
    } else {
      forward.z = Math.sign(cameraForward.z);
    }
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
    const direction = right.multiplyScalar(inputDirection.x).add(forward.multiplyScalar(-inputDirection.z));
    if(Math.abs(direction.x) > Math.abs(direction.z)) return new THREE.Vector3(Math.sign(direction.x), 0, 0);
    return new THREE.Vector3(0, 0, Math.sign(direction.z));
  };
  Game.prototype._respondToDoorEntry = function(x, z, y, direction, dt){
    const player = this.controlledEntity;
    if(!player || !player.collision || direction.lengthSq() === 0) return null;
    const playerBounds = player.getCollisionBoundsAt(x, y, z);
    for(const door of this.entities){
      if(!door.definition || door.definition.type !== 'door' || !door.collision) continue;
      const doorPosition = door.group.position;
      const doorBounds = door.getCollisionBoundsAt(doorPosition.x, doorPosition.y, doorPosition.z);
      if(!CollisionCharacteristic.overlapsAny(playerBounds, doorBounds)) continue;
      const rotationY = Number((door.instance.rotation || {}).y) || 0;
      const rotationRadians = rotationY * Math.PI / 180;
      const facesAlongZ = Math.abs(Math.abs(rotationY) % 180 - 90) < 1e-6;
      const towardDoorX = -Math.cos(rotationRadians);
      const towardDoorZ = Math.sin(rotationRadians);
      const directionLength = Math.hypot(direction.x, direction.z);
      if(directionLength === 0 || direction.x * towardDoorX + direction.z * towardDoorZ <= 0) continue;
      if(this._doorBounceContact !== door){
        this.controlledEntity.group.position.x -= towardDoorX * 0.025;
        this.controlledEntity.group.position.z -= towardDoorZ * 0.025;
        this._doorBounceContact = door;
      }
      const axis = facesAlongZ ? 'x' : 'z';
      const offset = doorPosition[axis] - this.controlledEntity.group.position[axis];
      const speed = player.characteristics.movement.speed || 3;
      const shift = Math.sign(offset) * Math.min(Math.abs(offset), speed * 0.5 * dt);
      if(shift !== 0) this.controlledEntity.group.position[axis] += shift;
      return door;
    }
    return null;
  };
  Game.prototype._toggleStoredEntity = function(){
    const carrier = this.controlledEntity;
    if(!carrier || !carrier.has('carry') || !carrier.collision) return false;
    const position = carrier.getPosition();
    const carrierBounds = carrier.getCollisionBoundsAt(position.x, position.y, position.z);
    const carry = carrier.getCharacteristic('carry');
    if(carry.storedEntities.length) return carry.release(this, carrier);
    const supportTolerance = 0.05;
    for(const entity of this.entities){
      if(entity === carrier || entity.stored || !entity.has('storable') || !entity.collision) continue;
      const itemPosition = entity.getPosition();
      const itemBounds = entity.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
      const isOnTop = carrierBounds.some(function(carrierBound){
        return itemBounds.some(function(itemBound){
          return CollisionCharacteristic.overlaps2d(carrierBound, itemBound)
            && Math.abs(carrierBound.minY - itemBound.maxY) <= supportTolerance;
        });
      });
      if(isOnTop && carry.store(this, entity)) return true;
    }
    return false;
  };
  Game.prototype._powerUpKey = function(levelName, index){
    return JSON.stringify([levelName, index]);
  };
  Game.prototype._applyConsumedPowerUps = function(levelName){
    if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
    for(let index = 0; index < this.entities.length; index += 1){
      const entity = this.entities[index];
      if(entity.has('powerUp') && this._consumedPowerUps.has(this._powerUpKey(levelName, index))) entity.stored = true;
    }
  };
  Game.prototype._collectPowerUps = function(){
    const levelName = this.currentLevelName || (this.level && this.level.name);
    for(const entity of this.entities){
      if(entity.stored || !entity.collision || !entity.has('navigation')) continue;
      const position = entity.getPosition();
      const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
      for(let index = 0; index < this.entities.length; index += 1){
        const item = this.entities[index];
        if(item === entity || item.stored || !item.collision || !item.has('powerUp')) continue;
        const itemPosition = item.getPosition();
        const itemBounds = item.getCollisionBoundsAt(itemPosition.x, itemPosition.y, itemPosition.z);
        const touches = bounds.some(function(bound){
          return itemBounds.some(function(itemBound){
            return CollisionCharacteristic.overlaps2d(bound, itemBound)
              && bound.minY <= itemBound.maxY + 1e-6 && bound.maxY >= itemBound.minY - 1e-6;
          });
        });
        if(!touches) continue;
        if(!levelName) throw new Error('No se puede guardar el PowerUp sin nombre de nivel');
        entity.addPowerUp(item.getCharacteristic('powerUp'));
        if(!this._consumedPowerUps) this._consumedPowerUps = new Set();
        this._consumedPowerUps.add(this._powerUpKey(levelName, index));
        item.stored = true;
        this.scene.remove(item.group);
      }
    }
  };
  // Ejecuta un frame de simulación, renderizado y actualización Debug.
  Game.prototype._tick = function(t){
    var dt = Math.min((t - this._last) / 1000, 0.05); this._last = t; this.dt = dt;
    this.debugger.update(t);
    this._updateHud();
    if(this.levelLoading) return this._continueAfterLevelTransition(t);
    this._updateAnimations(dt);
    this._updateSmoke(dt);
    if(this.started && !this.gameOver && !this.dying && this.controlledEntity){
      const navigation = this.controlledEntity.getCharacteristic('navigation');
      var move = this.controlledEntity.resolveMovementDirection(this._getCameraRelativeDirection(navigation.getDirection()));
      const facing = move.clone();
      const position = this.controlledEntity.getPosition(); const speed = this.controlledEntity.characteristics.movement.speed;
      const startX = position.x; const startZ = position.z;
      let nextX = position.x + move.x * speed * dt; let nextZ = position.z + move.z * speed * dt;
      const doorContactThisFrame = !!this._respondToDoorEntry(nextX, nextZ, position.y, move, dt);
      if(doorContactThisFrame){
        nextX = position.x + move.x * speed * dt;
        nextZ = position.z + move.z * speed * dt;
      }
      if(move.x !== 0 && this._entityCollides(nextX, position.z, this.controlledEntity, undefined, 'apply')){
        move.x = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(move.z !== 0 && this._entityCollides(position.x, nextZ, this.controlledEntity, undefined, 'apply')){
        move.z = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(!doorContactThisFrame) this._doorBounceContact = null;
      const landingX = position.x + move.x * speed * dt;
      const landingZ = position.z + move.z * speed * dt;
      GravityCharacteristic.applyCeiling(this, this.controlledEntity, dt, landingX, landingZ);
      const landingY = GravityCharacteristic.getGroundY(this, this.controlledEntity, dt, landingX, landingZ);
      this.controlledEntity.update(move, dt, landingY, facing);
      this.controlledEntity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
    }
    if(this.started && !this.gameOver && !this.dying){
      this._updateNavigatedEntities(dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      this._collectPowerUps();
      this._updateEntities(dt);
      if(this._hasNavigationEntityFallen()) this.onControlledEntityHit();
    }
    if(this.cameraManager.controls && this.cameraManager.controls.update) this.cameraManager.controls.update(); this.renderer.render(this.scene, this.cameraManager.camera);
    this._scheduleTick();
  };
  // Renderiza el nuevo nivel y reanuda el ciclo en el siguiente frame.
  Game.prototype._continueAfterLevelTransition = function(t){
    if(this.levelLoading){
      this.renderer.render(this.scene, this.cameraManager.camera);
      this._scheduleTick();
      return;
    }
    this.levelTransitioned = false;
    this._last = t;
    this.renderer.render(this.scene, this.cameraManager.camera);
    this._scheduleTick();
  };
  // Actualiza el movimiento de persecución y el contacto con los enemigos.
  Game.prototype._updateEntities = function(dt){
    if(!this.controlledEntity) return;
    const STOMP_HIT_DELAY = 0;
    const STOMP_TOLERANCE = 0.15;
    let touchedStompEnemy = false;
    const targetPosition = this.controlledEntity.getPosition();
    for(const entity of this.entities){
      if(entity === this.controlledEntity || entity.alive === false || entity.stored) continue;
      if(!entity.has('chase') && entity.definition.type !== 'enemy') continue;
      if(entity.has('chase')){
        entity.getCharacteristic('chase').update(this, entity, dt);
      }
      const margin = 0.05;
      const targetBounds = this.controlledEntity.collision
        ? this.controlledEntity.getCollisionBoundsAt(targetPosition.x, targetPosition.y, targetPosition.z).map(function(b){
            return { minX:b.minX - margin, maxX:b.maxX + margin, minY:b.minY - margin, maxY:b.maxY, minZ:b.minZ - margin, maxZ:b.maxZ + margin };
          })
        : null;
      const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      if(targetBounds && entityBounds && CollisionCharacteristic.overlapsAny(targetBounds, entityBounds)){
        // Si el player cae encima del enemigo, la vida se pierde tras un breve retardo en vez de al instante.
        const stomping = targetBounds.some(function(t){ return entityBounds.some(function(e){ return t.minY + margin >= e.maxY - STOMP_TOLERANCE; }); });
        if(stomping){
          touchedStompEnemy = true;
          this._stompTimer = (this._stompTimer || 0) + dt;
          if(this._stompTimer < STOMP_HIT_DELAY) continue;
        }
        this._stompTimer = 0;
        entity.alive = false; this.onControlledEntityHit();
      }
    }
    if(!touchedStompEnemy) this._stompTimer = 0;
  };
  Game.prototype._setNavigationEnabled = function(enabled){
    for(const entity of this.entities){
      const navigation = entity.getCharacteristic('navigation');
      if(navigation) navigation.setEnabled(enabled);
    }
  };
  Game.prototype._updateAnimations = function(dt){
    for(const entity of this.entities){
      if(!entity.stored && entity.has('animation')) entity.getCharacteristic('animation').update(dt);
    }
  };
  // Mueve las entidades controladas por Navigation y aplica sus colisiones.
  Game.prototype._updateNavigatedEntities = function(dt){
    for(const entity of this.entities){
      if(entity === this.controlledEntity || entity.stored || !entity.has('navigation') || !entity.has('movement')) continue;
      const position = entity.getPosition();
      const startX = position.x; const startZ = position.z;
      entity.getCharacteristic('navigation').update(this, entity, dt);
      if(this.levelTransitioned) return;
      entity.advancePowerUps(Math.hypot(position.x - startX, position.z - startZ), this);
    }
  };
  // Comprueba la colisión de una entidad con el resto de entidades del mapa (delegada en Collision).
  Game.prototype._entityCollides = function(x, z, entity, excludedEntity, canPush){
    if(!entity.collision) return false;
    return entity.getCharacteristic('collision').collidesAt(this, entity, x, z, excludedEntity, canPush);
  };
  Game.prototype._getEntityColliders = function(excludedEntity){
    return this.entities.filter(function(entity){
      return entity !== excludedEntity && !entity.stored && entity.collision;
    }).flatMap(function(entity){
      const bounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      return bounds.map(function(bound){ return { minX:bound.minX, maxX:bound.maxX, minY:bound.minY, maxY:bound.maxY, minZ:bound.minZ, maxZ:bound.maxZ, topY:bound.maxY }; });
    });
  };
  // Resta una vida si la entidad navegable cae fuera del nivel.
  Game.prototype._hasNavigationEntityFallen = function(){
    return this.navigationEntity && this.navigationEntity.getPosition().y < -20;
  };
  try{ window.GameInstance = new Game(); }catch(err){ console.error('Error iniciando Game', err); const overlay = document.getElementById('overlay') || document.body.appendChild(document.createElement('div')); overlay.style.background='rgba(128,0,0,0.9)'; overlay.style.color='#fff'; overlay.style.padding='8px'; overlay.style.borderRadius='6px'; overlay.textContent = 'Error inicializando el juego: ' + (err && err.message ? err.message : String(err)); }
  window.Game = Game;
})();
