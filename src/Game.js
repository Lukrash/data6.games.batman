// game.js — versión standalone movida a src, expone `Game` en window y arranca el juego
// Encapsula la implementación del juego y evita contaminar el ámbito global.
(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Game');
  if(typeof EntityFactory === 'undefined') return console.error('EntityFactory no encontrada');
  if(typeof GameMap === 'undefined') return console.error('GameMap no encontrado');

  // Inicializa la escena, la cámara, las entidades, los menús y los controles.
  function Game(){
    console.log('Game: constructor start');
    this.canvas = document.createElement('canvas'); document.body.appendChild(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio); this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x171923); this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene(); this.level = window.Level1 || { mapSize: 16 }; this.mapSize = this.level.mapSize; this.gameOver = false; this.started = false; this.camSize = 12;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.OrthographicCamera(-this.camSize * aspect, this.camSize * aspect, this.camSize, -this.camSize, 0.1, 1000);
    this.camera.position.set(20,20,20); this.camera.lookAt(0,0,0);

    if(typeof OrbitControls === 'undefined') throw new Error('OrbitControls local no encontrado');
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableRotate = false; this.controls.enablePan = false; this.controls.enableZoom = false; this.controls.target.set(0,0,0); this.controls.update();
    this.controls.enabled = false;

    const am = new THREE.AmbientLight(0xffffff, 0.7); this.scene.add(am);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x667085, 0.45); this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.3); dir.position.set(10,20,10); dir.castShadow = true; this.scene.add(dir);
    this.map = new GameMap(this.mapSize, 1, this.level); this.map.addTo(this.scene);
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
    this.debugAxes = new THREE.AxesHelper(this.mapSize);
    this.debugAxes.visible = false;
    this.scene.add(this.debugAxes);
    this.debugAxisLabels = [
      this._createAxisLabel('X', 0xff0000, new THREE.Vector3(this.mapSize, 0, 0)),
      this._createAxisLabel('Y', 0x00ff00, new THREE.Vector3(0, this.mapSize, 0)),
      this._createAxisLabel('Z', 0x0000ff, new THREE.Vector3(0, 0, this.mapSize))
    ];
    for(const label of this.debugAxisLabels){ label.visible = false; this.scene.add(label); }
    this.overlay = document.getElementById('overlay');
    this.debugOverlay = document.getElementById('debug-overlay');
    this.loadingOverlay = document.getElementById('loading-overlay');
    this.debug = false;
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
    // Conecta el botón de inicio con el arranque de la partida.
    this.mainMenu.setAction('startGame', function(){ self.start(); });
    // Procesa las teclas de depuración, movimiento, salto y cámara.
    window.addEventListener('keydown', function(e){ if(e.key === 'z' || e.key === 'Z'){ self.toggleDebug(); return; } if(!self.started || self.gameOver) return; if(e.key === 'w' || e.key === 'W') { e.preventDefault(); self.zoomCamera(-1); } if(e.key === 's' || e.key === 'S') { e.preventDefault(); self.zoomCamera(1); } if(e.key === 'a' || e.key === 'A') { e.preventDefault(); self.rotateCamera(1); } if(e.key === 'd' || e.key === 'D') { e.preventDefault(); self.rotateCamera(-1); } if(e.key === ' ') { e.preventDefault(); if(self.controlledEntity) self.controlledEntity.perform('jump'); } if(e.key === 'r' || e.key === 'R') self.resetCamera(); });
    // Ajusta la cámara y el renderizador al cambiar el tamaño de la ventana.
    window.addEventListener('resize', function(){ self.onResize(); });
    this._last = performance.now();
  }
  // Actualiza el texto de controles y vidas mostrado al jugador.
  Game.prototype.updateOverlay = function(){ if(this.overlay) this.overlay.textContent = 'Flechas: mover • Espacio: saltar • W/S: zoom • A/D: girar cámara • Z: Debug • R: reiniciar cámara • Vidas: ' + this._getControlledLives(); };
  // Carga un nivel declarado globalmente y coloca allí la entidad navegable.
  Game.prototype.loadLevel = function(levelName, position){
    const nextLevel = (window.Levels && window.Levels[levelName]) || window[levelName];
    if(!nextLevel) throw new Error('Nivel no encontrado: ' + levelName);
    if(this.levelLoading) return;
    this.levelTransitioned = true;
    this.levelLoading = true;
    if(this.loadingOverlay) this.loadingOverlay.hidden = false;
    if(this.map && this.map.group) this.scene.remove(this.map.group);
    for(const entity of this.entities) this.scene.remove(entity.group);
    for(const debugBound of this.debugBounds) this.scene.remove(debugBound.helper);
    this.level = nextLevel;
    this.mapSize = nextLevel.mapSize || 16;
    this.map = new GameMap(this.mapSize, 1, nextLevel); this.map.addTo(this.scene);
    const definitions = Array.isArray(nextLevel.entities) ? nextLevel.entities : [];
    const self = this;
    this.entities = definitions.map(function(definition){ return self.entityFactory.create(definition); });
    this.controlledEntity = this.entities.find(function(entity){ return entity.has('navigation') && entity.has('movement'); });
    this.navigationEntity = this.entities.find(function(entity){ return entity.has('navigation'); });
    if(position && this.navigationEntity) this.navigationEntity.setPosition(position.x || 0, position.z || 0, position.y || 0);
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
    this.debugAxes.position.set(0, 0, 0);
    this.debugAxisLabels[0].position.set(this.mapSize, 0, 0);
    this.debugAxisLabels[1].position.set(0, this.mapSize, 0);
    this.debugAxisLabels[2].position.set(0, 0, this.mapSize);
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
  // Activa o desactiva los elementos visuales y el contador del modo Debug.
  Game.prototype.toggleDebug = function(){
    this.debug = !this.debug;
    if(this.debugOverlay) this.debugOverlay.hidden = !this.debug;
    for(const debugBound of this.debugBounds) debugBound.helper.visible = this.debug;
    for(const entity of this.entities) if(entity.has('portal')) entity.group.visible = this.debug;
    this.debugAxes.visible = this.debug;
    for(const label of this.debugAxisLabels) label.visible = this.debug;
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
    if(!this.debug || !this.debugOverlay) return;
    for(const debugBound of this.debugBounds){
      const position = debugBound.entity.group.position;
      const bounds = debugBound.entity.getCollisionBoundsAt(position.x, position.y, position.z);
      if(bounds[debugBound.index]) debugBound.helper.box.copy(this._toThreeBox(bounds[debugBound.index]));
    }
    this.debugFrameCount += 1;
    const elapsed = t - this.debugLastUpdate;
    if(elapsed >= 500){
      const position = this.navigationEntity && this.navigationEntity.getPosition();
      const coordinates = position ? '\nCoordenadas: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')' : '';
      this.debugOverlay.textContent = 'FPS: ' + Math.round(this.debugFrameCount * 1000 / elapsed) + coordinates;
      this.debugFrameCount = 0;
      this.debugLastUpdate = t;
    }
  };
  // Cambia de nivel cuando una entidad navegable entra en un portal.
  Game.prototype._checkPortalCollision = function(entity, bounds){
    if(!entity.has('navigation')) return false;
    for(const portal of this.entities){
      if(!portal.has('portal') || !portal.collision) continue;
      const portalBounds = portal.getCollisionBoundsAt(portal.group.position.x, portal.group.position.y, portal.group.position.z);
      if(!this._overlapsAny(bounds, portalBounds)) continue;
      const destination = portal.getCharacteristic('portal').getDestination();
      this.loadLevel(destination.level, destination.position);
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
      this.controls.enabled = false;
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
    this.resetCamera();
    this.updateOverlay();
  };
  // Reinicia la partida completa después de Game Over.
  Game.prototype.restartGame = function(){
    for(const entity of this.entities) entity.resetLife();
    this.gameOver = false;
    this.gameOverMenu.hide();
    this.resetLevel();
    this.started = true;
    this.controls.enabled = true;
    this._setNavigationEnabled(true);
    var self = this;
    // Reanuda el ciclo de actualización después del reinicio.
    requestAnimationFrame(function(t){ self._tick(t); });
  };
  // Detiene la partida y devuelve la interfaz al menú principal.
  Game.prototype.goToMainMenu = function(){
    this.gameOver = false;
    this.started = false;
    this.controls.enabled = false;
    this._setNavigationEnabled(false);
    for(const entity of this.entities) entity.resetLife();
    this.gameOverMenu.hide();
    this.resetLevel();
    this.mainMenu.show();
  };
  // Acerca o aleja la cámara dentro de los límites permitidos.
  Game.prototype.zoomCamera = function(direction){ this.camSize = Math.max(4, Math.min(30, this.camSize + direction)); this.onResize(); };
  // Gira la cámara 90 grados alrededor del origen.
  Game.prototype.rotateCamera = function(direction){
    const target = this.controls.target;
    const offset = this.camera.position.clone().sub(target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), direction * Math.PI / 2);
    this.camera.position.copy(target).add(offset);
    this.camera.lookAt(target);
    this.controls.update();
  };
  // Devuelve la cámara a su posición y objetivo originales.
  Game.prototype.resetCamera = function(){ this.camera.position.set(20,20,20); if(this.controls && this.controls.target) this.controls.target.set(0,0,0); if(this.controls && this.controls.update) this.controls.update(); };
  // Actualiza el tamaño del renderizador y la proyección ortográfica.
  Game.prototype.onResize = function(){ const aspect = window.innerWidth / window.innerHeight; this.renderer.setSize(window.innerWidth, window.innerHeight); this.camera.left = -this.camSize * aspect; this.camera.right = this.camSize * aspect; this.camera.top = this.camSize; this.camera.bottom = -this.camSize; this.camera.updateProjectionMatrix(); };
  // Oculta los menús y comienza el ciclo de actualización de la partida.
  Game.prototype.start = function(){ if(this.started || this.gameOver) return; this.mainMenu.hide(); this.gameOverMenu.hide(); this.started = true; this.controls.enabled = true; this._setNavigationEnabled(true); console.log('Game: start'); var self=this; requestAnimationFrame(function(t){ self._tick(t); }); };
  // Comprueba si una posición del jugador invade los límites o un edificio.
  Game.prototype._collides = function(x, z, y){
    if(!this.controlledEntity || !this.controlledEntity.collision) return false;
    const bounds = this.controlledEntity.getCollisionBoundsAt(x, y, z);
    if(!bounds.length) return false;
    if(bounds.some(this._outsideMap, this)) return true;
    if(this._checkPortalCollision(this.controlledEntity, bounds)) return false;
    for(const box of this.map.getColliders()){
      if(bounds.some(function(bound){ return this._blocksFromPosition(bound, box); }, this)) return true;
    }
    for(const entity of this.entities){
      if(entity === this.controlledEntity || !entity.collision) continue;
      const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      if(this._overlapsAny(bounds, entityBounds)) return true;
    }
    return false;
  };
  // Calcula la altura del edificio sobre la que puede aterrizar el jugador.
  Game.prototype._getLandingHeight = function(x, z, oldY, nextY){
    if(!this.controlledEntity) return 0;
    if(this.controlledEntity.velocityY > 0 || nextY >= oldY) return 0;
    let landingY = 0;
    const colliders = this.map.getColliders().concat(this._getEntityColliders(this.controlledEntity));
    const oldBounds = this.controlledEntity.getCollisionBoundsAt(x, oldY, z);
    const nextBounds = this.controlledEntity.getCollisionBoundsAt(x, nextY, z);
    for(const box of colliders){
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        if(this._overlaps2d(nextBound, box) && oldBound.minY >= box.topY && nextBound.minY <= box.topY){
          const entityBaseY = nextY + (box.topY - nextBound.minY);
          landingY = Math.max(landingY, entityBaseY);
        }
      }
    }
    return landingY;
  };
  // Ejecuta un frame de simulación, renderizado y actualización Debug.
  Game.prototype._tick = function(t){
    var dt = Math.min((t - this._last) / 1000, 0.05); this._last = t;
    this.updateDebug(t);
    if(this.levelLoading) return this._continueAfterLevelTransition(t);
    if(this.started && !this.gameOver && this.controlledEntity){
      var move = this.controlledEntity.getCharacteristic('navigation').getDirection();
      const position = this.controlledEntity.getPosition(); const speed = this.controlledEntity.characteristics.movement.speed;
      const nextX = position.x + move.x * speed * dt; const nextZ = position.z + move.z * speed * dt;
      if(this._collides(nextX, position.z, position.y)) move.x = 0;
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      if(this._collides(position.x, nextZ, position.y)) move.z = 0;
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      const nextY = position.y + this.controlledEntity.velocityY * dt - 9 * dt * dt; const landingY = this._getLandingHeight(nextX, nextZ, position.y, nextY);
      const ceilingY = this._getCeilingHeight(nextX, nextZ, position.y, nextY, this.controlledEntity.velocityY > 0);
      this.controlledEntity.update(move, dt, landingY);
      if(ceilingY !== null){
        this.controlledEntity.getPosition().y = ceilingY;
        this.controlledEntity.velocityY = 0;
      }
    }
    if(this.started && !this.gameOver){
      this._updateNavigatedEntities(dt);
      if(this.levelTransitioned) return this._continueAfterLevelTransition(t);
      this._updateEntities(dt);
    }
    if(this.controls && this.controls.update) this.controls.update(); this.renderer.render(this.scene, this.camera); var self=this; requestAnimationFrame(function(tt){ self._tick(tt); });
  };
  // Renderiza el nuevo nivel y reanuda el ciclo en el siguiente frame.
  Game.prototype._continueAfterLevelTransition = function(t){
    if(this.levelLoading){
      this.renderer.render(this.scene, this.camera);
      var loadingSelf = this; requestAnimationFrame(function(tt){ loadingSelf._tick(tt); });
      return;
    }
    this.levelTransitioned = false;
    this._last = t;
    this.renderer.render(this.scene, this.camera);
    var self = this; requestAnimationFrame(function(tt){ self._tick(tt); });
  };
  // Actualiza el comportamiento de persecución y contacto de las entidades.
  Game.prototype._updateEntities = function(dt){
    if(!this.controlledEntity) return;
    const targetPosition = this.controlledEntity.getPosition();
    for(const entity of this.entities){
      if(entity === this.controlledEntity || !entity.has('chase') || entity.alive === false) continue;
      const direction = new THREE.Vector3(targetPosition.x - entity.group.position.x, 0, targetPosition.z - entity.group.position.z);
      if(direction.lengthSq() === 0) continue;
      direction.normalize(); const speed = entity.characteristics.movement.speed;
      const nextX = entity.group.position.x + direction.x * speed * dt; const nextZ = entity.group.position.z + direction.z * speed * dt; const move = new THREE.Vector3();
      if(!entity.collision || !this._entityCollides(nextX, entity.group.position.z, entity, this.controlledEntity)) move.x = direction.x;
      if(!entity.collision || !this._entityCollides(entity.group.position.x, nextZ, entity, this.controlledEntity)) move.z = direction.z;
      entity.update(move, dt, 0);
      const targetBounds = this.controlledEntity.getCollisionBoundsAt(targetPosition.x, targetPosition.y, targetPosition.z);
      const entityBounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      if(this._overlapsAny(targetBounds, entityBounds)){ entity.alive = false; this.onControlledEntityHit(); }
    }
  };
  // Activa o desactiva la navegación de todas las entidades que la declaran.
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
      if(this._entityCollides(nextX, position.z, entity)) move.x = 0;
      if(this._entityCollides(position.x, nextZ, entity)) move.z = 0;
      entity.update(move, dt, 0);
    }
  };
  // Comprueba la colisión de una entidad con los límites y edificios del mapa.
  Game.prototype._entityCollides = function(x, z, entity, excludedEntity){
    const bounds = entity.getCollisionBoundsAt(x, entity.group.position.y, z);
    if(!bounds.length) return false;
    if(bounds.some(this._outsideMap, this)) return true;
    if(this._checkPortalCollision(entity, bounds)) return false;
    for(const box of this.map.getColliders()){
      if(bounds.some(function(bound){ return this._blocksFromPosition(bound, box); }, this)) return true;
    }
    for(const otherEntity of this.entities){
      if(otherEntity === entity || otherEntity === excludedEntity || !otherEntity.collision) continue;
      const otherBounds = otherEntity.getCollisionBoundsAt(otherEntity.group.position.x, otherEntity.group.position.y, otherEntity.group.position.z);
      if(this._overlapsAny(bounds, otherBounds)) return true;
    }
    return false;
  };
  Game.prototype._getEntityColliders = function(excludedEntity){
    return this.entities.filter(function(entity){
      return entity !== excludedEntity && entity.collision;
    }).flatMap(function(entity){
      const bounds = entity.getCollisionBoundsAt(entity.group.position.x, entity.group.position.y, entity.group.position.z);
      return bounds.map(function(bound){ return { minX:bound.minX, maxX:bound.maxX, minY:bound.minY, maxY:bound.maxY, minZ:bound.minZ, maxZ:bound.maxZ, topY:bound.maxY }; });
    });
  };
  // Calcula la posición donde la entidad debe detenerse al golpear un techo.
  Game.prototype._getCeilingHeight = function(x, z, oldY, nextY, isAscending){
    if(!this.controlledEntity || !isAscending || nextY <= oldY) return null;
    const colliders = this.map.getColliders().concat(this._getEntityColliders(this.controlledEntity));
    const oldBounds = this.controlledEntity.getCollisionBoundsAt(x, oldY, z);
    const nextBounds = this.controlledEntity.getCollisionBoundsAt(x, nextY, z);
    let ceilingY = null;
    for(const box of colliders){
      for(let index = 0; index < nextBounds.length; index += 1){
        const oldBound = oldBounds[index];
        const nextBound = nextBounds[index];
        if(!oldBound || !nextBound) continue;
        if(this._overlaps2d(nextBound, box) && oldBound.maxY <= box.minY && nextBound.maxY >= box.minY){
          const entityBaseY = nextY + (box.minY - nextBound.maxY);
          ceilingY = ceilingY === null ? entityBaseY : Math.min(ceilingY, entityBaseY);
        }
      }
    }
    return ceilingY;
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
  // Bloquea el volumen salvo cuando la entidad esta completamente por debajo del obstaculo.
  Game.prototype._blocksFromPosition = function(first, second){
    if(first.maxY <= second.minY) return false;
    return this._overlapsAny([first], [second]);
  };
  // Comprueba si una caja sale de los límites del mapa.
  Game.prototype._outsideMap = function(bounds){ return bounds.minX < -this.mapSize / 2 || bounds.maxX > this.mapSize / 2 || bounds.minZ < -this.mapSize / 2 || bounds.maxZ > this.mapSize / 2; };

  try{ new Game(); }catch(err){ console.error('Error iniciando Game', err); const overlay = document.getElementById('overlay') || document.body.appendChild(document.createElement('div')); overlay.style.background='rgba(128,0,0,0.9)'; overlay.style.color='#fff'; overlay.style.padding='8px'; overlay.style.borderRadius='6px'; overlay.textContent = 'Error inicializando el juego: ' + (err && err.message ? err.message : String(err)); }
  window.Game = Game;
})();
