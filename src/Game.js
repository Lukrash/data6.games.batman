// game.js — versión standalone movida a src, expone `Game` en window y arranca el juego
(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Game');
  if(typeof EntityFactory === 'undefined') return console.error('EntityFactory no encontrada');
  if(typeof GameMap === 'undefined') return console.error('GameMap no encontrado');

  function Game(){
    console.log('Game: constructor start');
    this.canvas = document.createElement('canvas'); document.body.appendChild(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio); this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x171923); this.renderer.shadowMap.enabled = true;
    this.scene = new THREE.Scene(); this.level = window.Level1 || { mapSize: 16 }; this.mapSize = this.level.mapSize; this.playerHealth = 3; this.gameOver = false; this.started = false; this.camSize = 12;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.OrthographicCamera(-this.camSize * aspect, this.camSize * aspect, this.camSize, -this.camSize, 0.1, 1000);
    this.camera.position.set(20,20,20); this.camera.lookAt(0,0,0);

    if(typeof OrbitControls === 'undefined') throw new Error('OrbitControls local no encontrado');
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableRotate = true; this.controls.enablePan = true; this.controls.target.set(0,0,0); this.controls.update();

    const am = new THREE.AmbientLight(0xffffff, 0.7); this.scene.add(am);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x667085, 0.45); this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.3); dir.position.set(10,20,10); dir.castShadow = true; this.scene.add(dir);
    this.map = new GameMap(this.mapSize, 1, this.level); this.map.addTo(this.scene);
    const entities = Array.isArray(this.level.entities) ? this.level.entities : [];
    const self = this;
    this.entityFactory = new EntityFactory(window.EntityDefinitions);
    this.entities = entities.map(function(definition){ return self.entityFactory.create(definition); });
    this.player = this.entities.find(function(entity){ return entity.type === 'Player'; });
    if(!this.player) throw new Error('No hay una entidad Player definida en el nivel');
    for(const entity of this.entities) this.scene.add(entity.group);
    this.overlay = document.getElementById('overlay'); this.updateOverlay();
    this.gameOverMenu = window.MenuManager && window.MenuManager.get('game-over');
    if(!this.gameOverMenu) throw new Error('Menú game-over no encontrado');
    this.gameOverMenu.setAction('restartGame', function(){ self.restartGame(); });
    this.gameOverMenu.setAction('goToMainMenu', function(){ self.goToMainMenu(); });
    this.mainMenu = window.MenuManager && window.MenuManager.get('main-menu');
    if(!this.mainMenu) throw new Error('Menú principal no encontrado');
    this.mainMenu.setAction('startGame', function(){ self.start(); });
    this.input = { forward:false, back:false, left:false, right:false };
    window.addEventListener('keydown', function(e){ if(e.key === 'ArrowUp') self.input.forward = true; if(e.key === 'ArrowDown') self.input.back = true; if(e.key==='ArrowLeft') self.input.left = true; if(e.key==='ArrowRight') self.input.right = true; if(e.key === 'q' || e.key === 'Q') { e.preventDefault(); self.zoomCamera(-1); } if(e.key === 'a' || e.key === 'A') { e.preventDefault(); self.zoomCamera(1); } if(e.key === ' ') { e.preventDefault(); self.player.perform('jump'); } if(e.key === 'r' || e.key === 'R') self.resetCamera(); });
    window.addEventListener('keyup', function(e){ if(e.key === 'ArrowUp') self.input.forward = false; if(e.key === 'ArrowDown') self.input.back = false; if(e.key==='ArrowLeft') self.input.left = false; if(e.key === 'ArrowRight') self.input.right = false; });
    window.addEventListener('resize', function(){ self.onResize(); });
    this._last = performance.now();
  }
  Game.prototype.updateOverlay = function(){ if(this.overlay) this.overlay.textContent = 'Flechas: mover • Espacio: saltar • Q: acercar • A: alejar • R: reiniciar cámara • Vida: ' + this.playerHealth; };
  Game.prototype.onPlayerHit = function(){
    if(this.gameOver) return;
    this.playerHealth -= 1;
    if(this.playerHealth <= 0){
      this.gameOver = true;
      this.started = false;
      this.mainMenu.hide();
      this.updateOverlay();
      this.gameOverMenu.show();
      return;
    }
    this.resetLevel();
  };
  Game.prototype.resetLevel = function(){
    for(const entity of this.entities) entity.reset();
    this.resetCamera();
    this.updateOverlay();
  };
  Game.prototype.restartGame = function(){
    this.playerHealth = 3;
    this.gameOver = false;
    this.gameOverMenu.hide();
    this.resetLevel();
  };
  Game.prototype.goToMainMenu = function(){
    this.gameOver = false;
    this.started = false;
    this.playerHealth = 3;
    this.gameOverMenu.hide();
    this.resetLevel();
    this.mainMenu.show();
  };
  Game.prototype.zoomCamera = function(direction){ this.camSize = Math.max(4, Math.min(30, this.camSize + direction)); this.onResize(); };
  Game.prototype.resetCamera = function(){ this.camera.position.set(20,20,20); if(this.controls && this.controls.target) this.controls.target.set(0,0,0); if(this.controls && this.controls.update) this.controls.update(); };
  Game.prototype.onResize = function(){ const aspect = window.innerWidth / window.innerHeight; this.renderer.setSize(window.innerWidth, window.innerHeight); this.camera.left = -this.camSize * aspect; this.camera.right = this.camSize * aspect; this.camera.top = this.camSize; this.camera.bottom = -this.camSize; this.camera.updateProjectionMatrix(); };
  Game.prototype.start = function(){ if(this.started || this.gameOver) return; this.mainMenu.hide(); this.gameOverMenu.hide(); this.started = true; console.log('Game: start'); var self=this; requestAnimationFrame(function(t){ self._tick(t); }); };
  Game.prototype._collides = function(x, z, y){
    if(!this.player.collision) return false;
    const radius = this.player.radius;
    if(x - radius < -this.mapSize / 2 || x + radius > this.mapSize / 2 || z - radius < -this.mapSize / 2 || z + radius > this.mapSize / 2) return true;
    for(const box of this.map.getColliders()){
      if(y >= box.topY - 0.01) continue;
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if(dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  };
  Game.prototype._getLandingHeight = function(x, z, oldY, nextY){
    if(this.player.velocityY > 0 || nextY >= oldY) return 0;
    let landingY = 0;
    for(const box of this.map.getColliders()){
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      if(dx * dx + dz * dz <= this.player.radius * this.player.radius && oldY >= box.topY && nextY <= box.topY) landingY = Math.max(landingY, box.topY);
    }
    return landingY;
  };
  Game.prototype._tick = function(t){
    var dt = Math.min((t - this._last) / 1000, 0.05); this._last = t;
    if(!this.gameOver){
      var move = new THREE.Vector3();
      if(this.input.forward) move.z -= 1; if(this.input.back) move.z += 1; if(this.input.left) move.x -= 1; if(this.input.right) move.x += 1;
      const position = this.player.getPosition(); const speed = this.player.characteristics.movement.speed;
      const nextX = position.x + move.x * speed * dt; const nextZ = position.z + move.z * speed * dt;
      if(this._collides(nextX, position.z, position.y)) move.x = 0; if(this._collides(position.x, nextZ, position.y)) move.z = 0;
      const nextY = position.y + this.player.velocityY * dt - 9 * dt * dt; const landingY = this._getLandingHeight(nextX, nextZ, position.y, nextY);
      this.player.update(move, dt, landingY); this._updateEntities(dt);
    }
    if(this.controls && this.controls.update) this.controls.update(); this.renderer.render(this.scene, this.camera); var self=this; requestAnimationFrame(function(tt){ self._tick(tt); });
  };
  Game.prototype._updateEntities = function(dt){
    const playerPosition = this.player.getPosition();
    for(const entity of this.entities){
      if(entity === this.player || !entity.has('chase') || entity.alive === false) continue;
      const direction = new THREE.Vector3(playerPosition.x - entity.group.position.x, 0, playerPosition.z - entity.group.position.z);
      if(direction.lengthSq() === 0) continue;
      direction.normalize(); const speed = entity.characteristics.movement.speed;
      const nextX = entity.group.position.x + direction.x * speed * dt; const nextZ = entity.group.position.z + direction.z * speed * dt; const move = new THREE.Vector3();
      if(!entity.collision || !this._entityCollides(nextX, entity.group.position.z, entity)) move.x = direction.x;
      if(!entity.collision || !this._entityCollides(entity.group.position.x, nextZ, entity)) move.z = direction.z;
      entity.update(move, dt, 0);
      if(Math.hypot(playerPosition.x - entity.group.position.x, playerPosition.z - entity.group.position.z) < this.player.radius + entity.radius){ entity.alive = false; this.onPlayerHit(); }
    }
  };
  Game.prototype._entityCollides = function(x, z, entity){
    if(x - entity.radius < -this.mapSize / 2 || x + entity.radius > this.mapSize / 2 || z - entity.radius < -this.mapSize / 2 || z + entity.radius > this.mapSize / 2) return true;
    for(const box of this.map.getColliders()){
      const closestX = Math.max(box.minX, Math.min(x, box.maxX)); const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX; const dz = z - closestZ; if(dx * dx + dz * dz < entity.radius * entity.radius) return true;
    }
    return false;
  };

  try{ new Game(); }catch(err){ console.error('Error iniciando Game', err); const overlay = document.getElementById('overlay') || document.body.appendChild(document.createElement('div')); overlay.style.background='rgba(128,0,0,0.9)'; overlay.style.color='#fff'; overlay.style.padding='8px'; overlay.style.borderRadius='6px'; overlay.textContent = 'Error inicializando el juego: ' + (err && err.message ? err.message : String(err)); }
  window.Game = Game;
})();
