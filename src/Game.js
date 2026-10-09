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
    //TODO: Crear un objeto Debug que gestione la visualización de los elementos de depuración y el overlay de FPS.
    this.debugAxisSize = 16; 
    this.debug = false;
    this.debugMode = 0;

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
      if(entity.has('portal')) entity.group.visible = this.debug;
      this.scene.add(entity.group);
    }
    // Crea un helper de depuración para cada entidad con colisión.
    this.debugBounds = this.entities.flatMap(function(entity, entityIndex){
      if(!entity.collision) return null;
      const bounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      const color = self._getDebugEntityColor(entityIndex, self.entities.length);
      return bounds.map(function(bound, index){
        const helper = new THREE.Box3Helper(self._toThreeBox(bound), color);
        helper.visible = false;
        self.scene.add(helper);
        return { entity:entity, helper:helper, index:index };
      });
    }).filter(Boolean);
    this.debugDoorDirectionHelpers = this._createDoorDebugHelpers(this.entities);
    this.debugAxes = new THREE.AxesHelper(this.debugAxisSize);
    this.debugAxes.visible = false;
    this.scene.add(this.debugAxes);
    this.debugAxisLabels = [
      this._createAxisLabel('X', 0xff0000, new THREE.Vector3(this.debugAxisSize, 0, 0)),
      this._createAxisLabel('Y', 0x00ff00, new THREE.Vector3(0, this.debugAxisSize, 0)),
      this._createAxisLabel('Z', 0x0000ff, new THREE.Vector3(0, 0, this.debugAxisSize))
    ];
    for(const label of this.debugAxisLabels){ label.visible = false; this.scene.add(label); }
    this.overlay = document.getElementById('overlay');
    this.debugOverlay = document.getElementById('debug-overlay');
    this.loadingOverlay = document.getElementById('loading-overlay');
    this.levelTransitioned = false;
    this.debugFrameCount = 0;
    this.debugLastUpdate = performance.now();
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
    window.addEventListener('keydown', function(e){ if(e.key === 'z' || e.key === 'Z'){ if(!e.repeat) self.toggleDebug(); return; } if(!self.started || self.gameOver) return; if(e.key === 'p' || e.key === 'P') { self.cameraManager.toggleProjection(); return; } if(e.key === 'w' || e.key === 'W') { e.preventDefault(); self.cameraManager.zoom(-1); } if(e.key === 's' || e.key === 'S') { e.preventDefault(); self.cameraManager.zoom(1); } if(e.key === 'a' || e.key === 'A') { e.preventDefault(); self.cameraManager.rotate(1); } if(e.key === 'd' || e.key === 'D') { e.preventDefault(); self.cameraManager.rotate(-1); } if(e.key === ' ') { e.preventDefault(); if(self.controlledEntity) self.controlledEntity.perform('jump'); } if(e.key === 'r' || e.key === 'R') self.cameraManager.reset(); });
    // Ajusta la cámara y el renderizador al cambiar el tamaño de la ventana.
    window.addEventListener('resize', function(){ self.onResize(); });
    this._last = performance.now();
  }
  // Actualiza el texto de controles y vidas mostrado al jugador.
  Game.prototype.updateOverlay = function(){ if(this.overlay) this.overlay.textContent = 'Flechas: mover • Espacio: saltar • W/S: zoom • A/D: girar cámara • P: cambiar vista • Z: Debug • R: reiniciar cámara • Vidas: ' + this._getControlledLives(); };
  // Carga un nivel declarado globalmente y coloca allí la entidad navegable.
  Game.prototype.loadLevel = function(levelName, position, direction, options){
    const nextLevel = (window.Levels && window.Levels[levelName]) || window[levelName];
    if(!nextLevel) throw new Error('Nivel no encontrado: ' + levelName);
    if(this.levelLoading) return;
    const previousLife = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    const previousLives = previousLife ? previousLife.currentLives : null;
    this.entryPoint = position ? { position: position, direction: direction } : null;
    this.levelTransitioned = true;
    this.levelLoading = true;
    this._doorBounceContact = null;
    if(this.loadingOverlay) this.loadingOverlay.hidden = false;
    for(const entity of this.entities) this.scene.remove(entity.group);
    for(const debugBound of this.debugBounds) this.scene.remove(debugBound.helper);
    this._clearDoorDebugHelpers();
    this.level = nextLevel;
    this.cameraManager.applyLevelDistances(this.level);
    this.lightManager.applyLevelConfig(this.level);
    this.onResize();
    const definitions = Array.isArray(nextLevel.entities) ? nextLevel.entities : [];
    const self = this;
    this.entities = definitions.map(function(definition){ return self.entityFactory.create(definition); });
    this.controlledEntity = this.entities.find(function(entity){ return entity.has('navigation') && entity.has('movement'); });
    this.navigationEntity = this.entities.find(function(entity){ return entity.has('navigation'); });
    const newLife = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    if(options && options.keepLives && newLife && previousLives !== null) newLife.currentLives = previousLives;
    this._placeAtEntryPoint();
    for(const entity of this.entities){
      if(entity.has('portal')) entity.group.visible = this.debug;
      this.scene.add(entity.group);
    }
    this.debugBounds = this.entities.flatMap(function(entity, entityIndex){
      if(!entity.collision) return null;
      const bounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      const color = self._getDebugEntityColor(entityIndex, self.entities.length);
      return bounds.map(function(bound, index){
        const helper = new THREE.Box3Helper(self._toThreeBox(bound), color);
        helper.visible = self.debug;
        self.scene.add(helper);
        return { entity:entity, helper:helper, index:index };
      });
    }).filter(Boolean);
    this.debugDoorDirectionHelpers = this._createDoorDebugHelpers(this.entities);
    this.debugAxes.position.set(0, 0, 0);
    this.debugAxisLabels[0].position.set(this.debugAxisSize, 0, 0);
    this.debugAxisLabels[1].position.set(0, this.debugAxisSize, 0);
    this.debugAxisLabels[2].position.set(0, 0, this.debugAxisSize);
    this._setNavigationEnabled(this.started && !this.gameOver);
    this.updateOverlay();
    const entitiesReady = this.entities.map(function(entity){ return entity.ready; });
    Promise.all(entitiesReady).then(function(){
      self.levelLoading = false;
      self.levelTransitioned = false;
      if(self.loadingOverlay) self.loadingOverlay.hidden = true;
    }).catch(function(error){
      console.error('Error cargando el nivel', error);
      self.levelLoading = false;
      self.levelTransitioned = false;
      if(self.loadingOverlay) self.loadingOverlay.hidden = true;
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

  // Genera un color estable para cada entidad del nivel.
  Game.prototype._getDebugEntityColor = function(entityIndex, entityCount){
    const color = new THREE.Color();
    color.setHSL(entityCount > 1 ? entityIndex / entityCount : 0, 0.9, 0.55);
    return color;
  };
  Game.prototype._createDoorDebugHelpers = function(entities){
    const self = this;
    return entities.filter(function(entity){ return entity.definition && entity.definition.type === 'door'; }).map(function(door){
      const rotation = door.instance.rotation || {};
      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(Number(rotation.x) || 0),
        THREE.MathUtils.degToRad(Number(rotation.y) || 0),
        THREE.MathUtils.degToRad(Number(rotation.z) || 0)
      );
      const direction = new THREE.Vector3(1, 0, 0).applyEuler(euler).normalize();
      const position = door.group.position;
      const origin = new THREE.Vector3(position.x, position.y + 1.5, position.z);
      const helper = new THREE.Group();
      const shaftLength = 0.95;
      const headLength = 0.3;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, shaftLength, 10),
        new THREE.MeshBasicMaterial({ color: 0x00ffff, depthTest: false, depthWrite: false, toneMapped: false })
      );
      const head = new THREE.Mesh(
        new THREE.ConeGeometry(0.17, headLength, 12),
        new THREE.MeshBasicMaterial({ color: 0x00ffff, depthTest: false, depthWrite: false, toneMapped: false })
      );
      shaft.position.y = shaftLength / 2;
      head.position.y = shaftLength + headLength / 2;
      helper.add(shaft, head);
      helper.position.copy(origin);
      helper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      helper.visible = self.debug;
      helper.renderOrder = 1000;
      shaft.renderOrder = 1000;
      head.renderOrder = 1000;
      self.scene.add(helper);
      return helper;
    });
  };
  Game.prototype._clearDoorDebugHelpers = function(){
    for(const helper of this.debugDoorDirectionHelpers || []){
      this.scene.remove(helper);
      helper.traverse(function(object){
        if(object.geometry) object.geometry.dispose();
        if(object.material) object.material.dispose();
      });
    }
    this.debugDoorDirectionHelpers = [];
  };
  // Alterna entre debug apagado, solo FPS y debug completo.
  Game.prototype.toggleDebug = function(){
    this.debugMode = (this.debugMode + 1) % 3;
    this.debug = this.debugMode === 2;
    if(this.debugOverlay){
      this.debugOverlay.hidden = this.debugMode === 0;
      this.debugOverlay.textContent = '';
    }
    for(const debugBound of this.debugBounds) debugBound.helper.visible = this.debug;
    for(const helper of this.debugDoorDirectionHelpers) helper.visible = this.debug;
    for(const entity of this.entities) if(entity.has('portal')) entity.group.visible = this.debug;
    this.debugAxes.visible = this.debug;
    for(const label of this.debugAxisLabels) label.visible = this.debug;
    this.lightManager.setDebugVisible(this.debug);
    this.debugFrameCount = 0;
    this.debugLastUpdate = performance.now();
  };
  // Crea una etiqueta 3D para identificar un eje de coordenadas.
  Game.prototype._createAxisLabel = function(text, color, position){
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = 'bold 48px Arial'; context.textAlign = 'center'; context.textBaseline = 'middle';
    context.fillStyle = '#' + color.toString(16).padStart(6, '0'); context.fillText(text, 32, 32);
    const material = new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(canvas), transparent:true, depthTest:false });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position); sprite.scale.set(0.8, 0.8, 1);
    return sprite;
  };
  // Actualiza la posición de los helpers y calcula los FPS periódicamente.
  Game.prototype.updateDebug = function(t){
    if(this.debugMode === 0 || !this.debugOverlay) return;
    if(this.debug){
      for(const debugBound of this.debugBounds){
        const position = debugBound.entity.group.position;
        const bounds = debugBound.entity.getCollisionBoundsAt(position.x, position.y, position.z);
        if(bounds[debugBound.index]) debugBound.helper.box.copy(this._toThreeBox(bounds[debugBound.index]));
      }
    }
    this.debugFrameCount += 1;
    const elapsed = t - this.debugLastUpdate;
    if(elapsed >= 500){
      const levelName = this.level && this.level.name ? this.level.name : 'Unknown';
      let debugText = 'FPS: ' + Math.round(this.debugFrameCount * 1000 / elapsed) + ' [' + levelName + ']';
      if(this.debug){
        const position = this.navigationEntity && this.navigationEntity.getPosition();
        const coordinates = position ? '\nPlayer: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')' : '';
        const lightDebugText = this.lightManager.getDebugText();
        const cameraDistance = '\nCam dist: ' + this.cameraManager.getDebugDistance().toFixed(2);
        debugText += coordinates + lightDebugText + cameraDistance;
      }
      this.debugOverlay.textContent = debugText;
      this.debugFrameCount = 0;
      this.debugLastUpdate = t;
    }
  };
  // Cambia de nivel cuando una entidad navegable entra en un portal.
  Game.prototype._checkPortalCollision = function(entity, bounds){
    if(!entity.has('navigation')) return false;
    for(const portal of this.entities){
      if(!portal.has('portal') || !portal.collision) continue;
      const destination = portal.getCharacteristic('portal').getDestination();
      if(!destination || !destination.level) continue;
      const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
      if(!this._overlapsAny(bounds, portalBounds)) continue;
      this.loadLevel(destination.level, destination.position, destination.direction, { keepLives: true });
      return true;
    }
    return false;
  };
  // Gestiona el daño recibido por la entidad controlada y muestra Game Over cuando corresponde.
  Game.prototype.onControlledEntityHit = function(){
    if(this.gameOver) return;
    const life = this.controlledEntity && this.controlledEntity.getCharacteristic('life');
    if(!life) return;
    life.lose();
    if(!life.isAlive()){
      this.gameOver = true;
      this.started = false;
      this.cameraManager.controls.enabled = false;
      this._setNavigationEnabled(false);
      this.mainMenu.hide();
      this.updateOverlay();
      this.gameOverMenu.show();
      return;
    }
    this.resetLevel();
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
    requestAnimationFrame(function(t){ self._tick(t); });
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
  // Oculta los menús y comienza el ciclo de actualización de la partida.
  Game.prototype.start = function(levelName){
    if(this.started || this.gameOver) return;
    this.startLevelName = levelName || (this.level && this.level.name);
    const requestedLevel = levelName && ((window.Levels && window.Levels[levelName]) || window[levelName]);
    if(requestedLevel && requestedLevel !== this.level) this.loadLevel(levelName);
    this.mainMenu.hide(); this.gameOverMenu.hide(); this.started = true; this.cameraManager.controls.enabled = true; this._setNavigationEnabled(true); console.log('Game: start');
    var self=this; requestAnimationFrame(function(t){ self._tick(t); });
  };
  // Comprueba si una posición del jugador invade los límites o un edificio.
  Game.prototype._collides = function(x, z, y){
    if(!this.controlledEntity || !this.controlledEntity.collision) return false;
    const bounds = this.controlledEntity.getCollisionBoundsAt(x, y, z);
    if(!bounds.length) return false; 
    if(this._checkPortalCollision(this.controlledEntity, bounds)) return false; 
    for(const entity of this.entities){ 
      if(entity === this.controlledEntity || !entity.collision) continue; 
      const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z); 
      if(this._overlapsAny(bounds, entityBounds)){
        if(entity.has('pushable') && this._pushEntity(entity, x - this.controlledEntity.group.position.x, z - this.controlledEntity.group.position.z, this.controlledEntity) === 1) continue;
        return true;
      }
    } 
    return false; 
  };
  Game.prototype._getCameraRelativeDirection = function(inputDirection){
    const cameraForward = this.cameraManager.camera.getWorldDirection(new THREE.Vector3());
    cameraForward.y = 0;
    if(cameraForward.lengthSq() === 0) return inputDirection.clone();
    cameraForward.normalize();
    const absX = Math.abs(cameraForward.x);
    const absZ = Math.abs(cameraForward.z);
    const forward = new THREE.Vector3();
    if(absX > absZ || (Math.abs(absX - absZ) < 1e-6 && cameraForward.x * cameraForward.z < 0)){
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
      if(!this._overlapsAny(playerBounds, doorBounds)) continue;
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
  // Ejecuta un frame de simulación, renderizado y actualización Debug.
  Game.prototype._tick = function(t){
    var dt = Math.min((t - this._last) / 1000, 0.05); this._last = t;
    this.updateDebug(t);
    if(this.levelLoading) return this._continueAfterLevelTransition(t);
    if(this.started && !this.gameOver && this.controlledEntity){
      const navigation = this.controlledEntity.getCharacteristic('navigation');
      var move = this._getCameraRelativeDirection(navigation.getDirection());
      const position = this.controlledEntity.getPosition(); const speed = this.controlledEntity.characteristics.movement.speed;
      let nextX = position.x + move.x * speed * dt; let nextZ = position.z + move.z * speed * dt;
      const doorContactThisFrame = !!this._respondToDoorEntry(nextX, nextZ, position.y, move, dt);
      if(doorContactThisFrame){
        nextX = position.x + move.x * speed * dt;
        nextZ = position.z + move.z * speed * dt;
      }
      if(move.x !== 0 && this._collides(nextX, position.z, position.y)){
        move.x = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(move.z !== 0 && this._collides(position.x, nextZ, position.y)){
        move.z = 0;
      }
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(!doorContactThisFrame) this._doorBounceContact = null;
      const gravity = this.controlledEntity.getCharacteristic('gravity');
      const nextY = gravity ? position.y + (this.controlledEntity.velocityY - gravity.acceleration * dt) * dt : position.y;
      const landingX = position.x + move.x * speed * dt;
      const landingZ = position.z + move.z * speed * dt;
      const landingY = this._getLandingHeight(this.controlledEntity, landingX, landingZ, position.y, nextY);
      this.controlledEntity.update(move, dt, landingY);
    }
    if(this.started && !this.gameOver){
      this._updateNavigatedEntities(dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      this._updateEntities(dt);
      if(this._hasNavigationEntityFallen()) this.onControlledEntityHit();
    }
    if(this.cameraManager.controls && this.cameraManager.controls.update) this.cameraManager.controls.update(); this.renderer.render(this.scene, this.cameraManager.camera); var self=this; requestAnimationFrame(function(tt){ self._tick(tt); });
  };
  // Renderiza el nuevo nivel y reanuda el ciclo en el siguiente frame.
  Game.prototype._continueAfterLevelTransition = function(t){
    if(this.levelLoading){
      this.renderer.render(this.scene, this.cameraManager.camera);
      var loadingSelf = this; requestAnimationFrame(function(tt){ loadingSelf._tick(tt); });
      return;
    }
    this.levelTransitioned = false;
    this._last = t;
    this.renderer.render(this.scene, this.cameraManager.camera);
    var self = this; requestAnimationFrame(function(tt){ self._tick(tt); });
  };
  // Actualiza el movimiento de persecución y el contacto con los enemigos.
  Game.prototype._updateEntities = function(dt){
    if(!this.controlledEntity) return;
    const targetPosition = this.controlledEntity.getPosition();
    for(const entity of this.entities){
      if(entity === this.controlledEntity || entity.alive === false) continue;
      if(!entity.has('chase') && entity.definition.type !== 'enemy') continue;
      if(entity.has('chase')){
        const chase = entity.getCharacteristic('chase');
        const speed = entity.characteristics.movement.speed;
        const self = this;
        const nextPosition = function(dir){ return { x: entity.group.position.x + dir.x * speed * dt, z: entity.group.position.z + dir.z * speed * dt }; };
        // Prueba sin empujar nada, para evaluar direcciones candidatas.
        const isFree = function(dir){
          const next = nextPosition(dir);
          return !entity.collision || !self._entityCollides(next.x, next.z, entity, self.controlledEntity, 'test');
        };
        let direction = chase.getDirection();
        if(!isFree(direction) && chase.changeDirection(isFree)) direction = chase.getDirection();
        const next = nextPosition(direction);
        const blocked = entity.collision && this._entityCollides(next.x, next.z, entity, this.controlledEntity, 'apply');
        const move = blocked ? new THREE.Vector3() : direction;
        const gravity = entity.getCharacteristic('gravity');
        const nextY = gravity ? entity.group.position.y + (entity.velocityY - gravity.acceleration * dt) * dt : entity.group.position.y;
        const landingY = this._getLandingHeight(entity, entity.group.position.x, entity.group.position.z, entity.group.position.y, nextY);
        entity.update(move, dt, landingY);
      }
      const margin = 0.05;
      const targetBounds = this.controlledEntity.collision
        ? this.controlledEntity.getCollisionBoundsAt(targetPosition.x, targetPosition.y, targetPosition.z).map(function(b){
            return { minX:b.minX - margin, maxX:b.maxX + margin, minY:b.minY, maxY:b.maxY, minZ:b.minZ - margin, maxZ:b.maxZ + margin };
          })
        : null;
      const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      if(targetBounds && entityBounds && this._overlapsAny(targetBounds, entityBounds)){ entity.alive = false; this.onControlledEntityHit(); }
    }
  };
  Game.prototype._setNavigationEnabled = function(enabled){
    for(const entity of this.entities){
      const navigation = entity.getCharacteristic('navigation');
      if(navigation) navigation.setEnabled(enabled);
    }
  };
  // Mueve las entidades controladas por Navigation y aplica sus colisiones.
  Game.prototype._updateNavigatedEntities = function(dt){
    for(const entity of this.entities){
      if(entity === this.controlledEntity || !entity.has('navigation') || !entity.has('movement')) continue;
      const navigation = entity.getCharacteristic('navigation');
      const move = navigation.getDirection();
      const position = entity.getPosition();
      const speed = entity.characteristics.movement.speed;
      const nextX = position.x + move.x * speed * dt;
      const nextZ = position.z + move.z * speed * dt;
      if(this._entityCollides(nextX, position.z, entity, undefined, 'apply')) move.x = 0;
      if(this._entityCollides(position.x, nextZ, entity, undefined, 'apply')) move.z = 0;
      const gravity = entity.getCharacteristic('gravity');
      const nextY = gravity ? position.y + (entity.velocityY - gravity.acceleration * dt) * dt : position.y;
      const landingY = this._getLandingHeight(entity, nextX, nextZ, position.y, nextY);
      entity.update(move, dt, landingY);
    }
  };
  // Comprueba la colisión de una entidad con los límites y edificios del mapa.
  Game.prototype._entityCollides = function(x, z, entity, excludedEntity, canPush){
    const bounds = entity.getCollisionBoundsAt(x, entity.group.position.y, z);
    if(!bounds.length) return false;
    if(this._checkPortalCollision(entity, bounds)) return false;
    for(const otherEntity of this.entities){
      if(otherEntity === entity || otherEntity === excludedEntity || !otherEntity.collision) continue;
      const otherBounds = otherEntity.getCollisionBoundsAt(otherEntity.group.position.x, otherEntity.group.position.y, otherEntity.group.position.z);
      if(this._overlapsAny(bounds, otherBounds)){
        if(canPush && otherEntity.has('pushable')){
          const pushed = this._pushEntity(otherEntity, x - entity.group.position.x, z - entity.group.position.z, entity, canPush);
          if(canPush === 'test' ? pushed > 0 : pushed === 1) continue;
        }
        return true;
      }
    }
    return false;
  };
  // Modos de empuje: 'apply' mueve, 'test' solo comprueba; 'chain' y 'testchain' son los empujes encadenados (sin resistencia).
  // Devuelve la fracción del movimiento aplicada o posible (0 = bloqueada).
  Game.prototype._pushEntity = function(entity, dx, dz, pusher, mode){
    if(dx === 0 && dz === 0) return 0;
    const dryRun = mode === 'test' || mode === 'testchain';
    const chained = mode === 'chain' || mode === 'testchain';
    const fraction = chained ? 1 : 1 - entity.getCharacteristic('pushable').resistance;
    if(fraction <= 0) return 0;
    const position = entity.group.position;
    const pushX = dx * fraction;
    const pushZ = dz * fraction;
    if(this._entityCollides(position.x + pushX, position.z + pushZ, entity, pusher, dryRun ? 'testchain' : 'chain')) return 0;
    if(dryRun) return fraction;
    position.x += pushX;
    position.z += pushZ;
    // El empujador solo avanza lo mismo que la entidad empujada para no solaparse con ella.
    if(fraction < 1){ pusher.group.position.x += pushX; pusher.group.position.z += pushZ; }
    return fraction;
  };
  Game.prototype._getEntityColliders = function(excludedEntity){
    return this.entities.filter(function(entity){
      return entity !== excludedEntity && entity.collision;
    }).flatMap(function(entity){
      const bounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      return bounds.map(function(bound){ return { minX:bound.minX, maxX:bound.maxX, minY:bound.minY, maxY:bound.maxY, minZ:bound.minZ, maxZ:bound.maxZ, topY:bound.maxY }; });
    });
  };
  // Resta una vida si la entidad navegable cae fuera del nivel.
  Game.prototype._hasNavigationEntityFallen = function(){
    return this.navigationEntity && this.navigationEntity.getPosition().y < -20;
  };
  // Devuelve la altura de otra entidad sobre la que puede aterrizar la entidad actual.
  Game.prototype._getLandingHeight = function(entity, x, z, oldY, nextY){
    if(!entity.has('gravity') || nextY >= oldY) return null;
    const nextBounds = entity.getCollisionBoundsAt(x, nextY, z);
    const oldBounds = entity.getCollisionBoundsAt(x, oldY, z);
    if(!nextBounds || !oldBounds) return null;
    let landingY = null;
    for(const other of this.entities){
      if(other === entity || !other.collision) continue;
      const otherBounds = other.getCollisionBoundsAt(other.group.position.x, other.group.position.y, other.group.position.z);
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        for(const otherBound of otherBounds){
          if(!this._overlaps2d(nextBound, otherBound)) continue;
          if(oldBound.minY >= otherBound.maxY && nextBound.minY <= otherBound.maxY){
            const candidate = nextY + (otherBound.maxY - nextBound.minY);
            landingY = landingY === null ? candidate : Math.max(landingY, candidate);
          }
        }
      }
    }
    return landingY;
  };
  // Convierte los límites numéricos en una caja compatible con Three.js.
  Game.prototype._toThreeBox = function(bounds){
    return new THREE.Box3(
      new THREE.Vector3(bounds.minX, bounds.minY, bounds.minZ),
      new THREE.Vector3(bounds.maxX, bounds.maxY, bounds.maxZ)
    );
  };
  // Determina si dos cajas se solapan en el plano horizontal X/Z.
  Game.prototype._overlaps2d = function(first, second){ return first.minX < second.maxX && first.maxX > second.minX && first.minZ < second.maxZ && first.maxZ > second.minZ; };
  // Determina si dos cajas se solapan verticalmente en el eje Y.
  Game.prototype._overlapsY = function(first, second){ return first.minY < second.maxY && first.maxY > second.minY; };
  // Comprueba si algún volumen de cada entidad se solapa en los tres ejes.
  Game.prototype._overlapsAny = function(firstBounds, secondBounds){
    return firstBounds.some(function(first){ return secondBounds.some(function(second){ return this._overlaps2d(first, second) && this._overlapsY(first, second); }, this); }, this);
  };

  try{ new Game(); }catch(err){ console.error('Error iniciando Game', err); const overlay = document.getElementById('overlay') || document.body.appendChild(document.createElement('div')); overlay.style.background='rgba(128,0,0,0.9)'; overlay.style.color='#fff'; overlay.style.padding='8px'; overlay.style.borderRadius='6px'; overlay.textContent = 'Error inicializando el juego: ' + (err && err.message ? err.message : String(err)); }
  window.Game = Game;
})();
