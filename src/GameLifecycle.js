// Inicio, reinicio y navegación entre menús y niveles.
(function(){
  const Game = window.Game;
  if(!Game) throw new Error('Game no encontrado para GameLifecycle');
  Game.prototype._initializeMenus = function(){
    const self = this;
    this.gameOverMenu = window.MenuManager && window.MenuManager.get('game-over');
    if(!this.gameOverMenu) throw new Error('Men? game-over no encontrado');
    this.gameOverMenu.setAction('restartGame', function(){ self.restartGame(); });
    this.gameOverMenu.setAction('goToMainMenu', function(){ self.goToMainMenu(); });
    this.mainMenu = window.MenuManager && window.MenuManager.get('main-menu');
    if(!this.mainMenu) throw new Error('Men? principal no encontrado');
    window.MenuManager.setAction('goToMenu', function(parameters){ self.goToMenu(parameters.menu); });
    window.MenuManager.setAction('startGame', function(parameters){ self.start(parameters.level); });
  };
  Game.prototype.loadLevel = function(levelName, position, direction, options){
    return this.levelManager.loadLevel(levelName, position, direction, options);
  };
  Game.prototype.resetLevel = function(){ this.levelManager.resetLevel(); };
  // Reinicia la partida completa después de Game Over.
  Game.prototype.restartGame = function(){
    const checkpoint = this.gameOver && this.checkpoint;
    if(checkpoint) return CheckpointCharacteristic.restore(this, checkpoint);
    this.gameOver = false;
    this.gameOverMenu.hide();
    if(this.startLevelName) this.loadLevel(this.startLevelName);
    for(const entity of this.entities) entity.resetLife();
    this.resetLevel();
    this.started = true;
    this.cameraManager.controls.enabled = true;
    this._setNavigationEnabled(true);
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
    this.resetLevel();
    window.MenuManager.goToMenu('main-menu');
  };
  // Navega a otro menú y reinicia el estado al volver al menú principal.
  Game.prototype.goToMenu = function(menuName){
    if(menuName === 'main-menu'){
      const wasStarted = this.started;
      this.goToMainMenu();
      if(wasStarted){
        this._exitedToMenu = true;
        this.levelTransitioned = true;
      }
      return;
    }
    window.MenuManager.goToMenu(menuName);
    if(this.started){
      this.started = false;
      this.cameraManager.controls.enabled = false;
      this._setNavigationEnabled(false);
      this._exitedToMenu = true;
      this.levelTransitioned = true;
    }
  };
  // Actualiza el tamaño del renderizador y la proyección de la cámara activa.
  Game.prototype.onResize = function(){
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cameraManager.onResize();
  };
  // Oculta los menús y comienza el ciclo de actualización de la partida.
  Game.prototype.start = function(levelName){
    if(this.started || this.gameOver) return;
    CheckpointCharacteristic.startNewGame(this);
    const previousStartLevel = this.startLevelName;
    const levelToLoad = levelName || previousStartLevel;
    this.startLevelName = levelToLoad || (this.level && this.level.name);
    const requestedLevel = levelToLoad && this.levelManager.getLevel(levelToLoad);
    if(requestedLevel && (this._exitedToMenu || requestedLevel !== this.level || !this.entities.length)) this.loadLevel(levelToLoad);
    this._exitedToMenu = false;
    window.MenuManager.hideAll(); this.started = true; this.cameraManager.controls.enabled = true; this._setNavigationEnabled(true); console.log('Game: start');
    this._scheduleTick();
  };
})();
