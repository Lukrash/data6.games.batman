// Inicio, reinicio y navegación entre menús y niveles.
(function(){
  const Game = window.Game;
  if(!Game) throw new Error('Game no encontrado para GameLifecycle');
  Game.prototype._initializeMenus = function(){
    const self = this;
    const menuManager = window.MenuManager;
    if(!menuManager) throw new Error('MenuManager no encontrado');
    this.gameOverMenu = menuManager && menuManager.get('GameOverMenu');
    if(!this.gameOverMenu) throw new Error('Menú GameOver no encontrado');
    this.gameOverMenu.setAction('restartGame', function(){ self.restartGame(); });
    this.gameOverMenu.setAction('goToMainMenu', function(){ self.goToMainMenu(); });
    this.mainMenu = menuManager && menuManager.get('MainMenu');
    if(!this.mainMenu) throw new Error('Menú principal no encontrado');
    this.pauseMenu = menuManager.get('PauseMenu');
    if(!this.pauseMenu) throw new Error('Menú de pausa no encontrado');
    this.pauseMenu.setAction('resumeGame', function(){ self.resumeGame(); });
    this.cookiesMenu = menuManager.get('Cookies');
    if(!this.cookiesMenu) throw new Error('Menú Cookies no encontrado');
    this.cookiesMenu.setAction('acceptGameCookies', function(parameters){
      CheckpointCharacteristic.chooseCookieConsent(self, true);
      self.goToMenu(parameters.menu);
    });
    this.cookiesMenu.setAction('rejectGameCookies', function(parameters){
      CheckpointCharacteristic.chooseCookieConsent(self, false);
      self.goToMenu(parameters.menu);
    });
    menuManager.setAction('goToMenu', function(parameters){ self.goToMenu(parameters.menu); });
    menuManager.setAction('startGame', function(parameters){ self.start(parameters.level); });
  };
  // Pasa las estadísticas al menú; cada texto con "stat" en su JSON recibe su valor.
  Game.prototype._showRunStats = function(menu){
    if(!this.runStats || !menu) return;
    const summary = this.runStats.getSummary();
    const rooms = summary.roomCount + '/' + summary.totalRooms;
    const powerUps = summary.powerUpCount + '/' + summary.totalPowerUps;
    const easterEggs = summary.easterEggCount + '/' + summary.totalEasterEggs;
    menu.setStats(Object.assign({}, summary, {
      rooms: rooms,
      roomList: summary.visitedRooms.join(', '),
      time: summary.elapsedTime,
      seconds: Math.floor(summary.elapsedSeconds),
      powerUpsProgress: powerUps,
      powerUpList: summary.powerUps.join(', '),
      easterEggsProgress: easterEggs,
      easterEggList: summary.easterEggs.join(', '),
      completion: summary.completionPercent,
      summary: 'Rooms visited: ' + rooms + '\nTime: ' + summary.elapsedTime + '\nPower-ups: ' + powerUps + '\nEaster eggs: ' + easterEggs + '\nCompleted: ' + summary.completionPercent + '%'
    }));
  };
  Game.prototype.loadLevel = function(levelName, position, direction, options){
    return this.levelManager.loadLevel(levelName, position, direction, options);
  };
  Game.prototype.resetLevel = function(){ this.levelManager.resetLevel(); };
  Game.prototype.pauseGame = function(menu){
    if(!this.started || this.gameOver || this.paused) return;
    this.paused = true;
    this._pausedMenu = menu || this.pauseMenu;
    this.cameraManager.controls.enabled = false;
    this._setNavigationEnabled(false);
    if(window.FXManager) window.FXManager.pauseAll();
    this._pausedMenu.show();
  };
  Game.prototype.resumeGame = function(){
    if(!this.paused) return;
    this.paused = false;
    (this._pausedMenu || this.pauseMenu).hide();
    this._pausedMenu = null;
    if(window.FXManager) window.FXManager.resumeAll();
    if(window.MusicManager) window.MusicManager.play('game');
    this._last = performance.now();
    this.cameraManager.controls.enabled = true;
    this._setNavigationEnabled(true);
    this._scheduleTick();
  };
  // Reinicia la partida completa después de Game Over.
  Game.prototype.restartGame = function(){
    const checkpoint = this.gameOver && this.checkpoint;
    if(checkpoint) return CheckpointCharacteristic.restore(this, checkpoint);
    this.gameOver = false;
    this.gameOverMenu.hide();
    if(this.runStats) this.runStats.reset();
    if(this.startLevelName) this.loadLevel(this.startLevelName);
    for(const entity of this.entities) entity.resetLife();
    this.resetLevel();
    this.started = true;
    if(window.MusicManager) window.MusicManager.play('game');
    this.cameraManager.controls.enabled = true;
    this._setNavigationEnabled(true);
    // Reanuda el ciclo de actualización después del reinicio.
    this._scheduleTick();
  };
  // Detiene la partida y devuelve la interfaz al menú principal.
  Game.prototype.goToMainMenu = function(){
    this.paused = false;
    if(this._deathAnimation){
      this._deathAnimation.cancelPlayOnce();
      this._deathAnimation.setState('idle');
      this._deathAnimation = null;
    }
    if(this.smoke){
      this.smoke.dispose();
      this.smoke = null;
      this._smokeCallback = null;
    }
    this.dying = false;
    if(this.controlledEntity) this.controlledEntity.group.visible = true;
    this.gameOver = false;
    this.started = false;
    this.cameraManager.controls.enabled = false;
    this._setNavigationEnabled(false);
    for(const entity of this.entities) entity.resetLife();
    this.resetLevel();
    window.MenuManager.goToMenu('MainMenu');
  };
  // Navega a otro menú y reinicia el estado al volver al menú principal.
  Game.prototype.goToMenu = function(menuName){
    if(menuName === 'MainMenu'){
      const wasStarted = this.started;
      this.goToMainMenu();
      if(wasStarted){
        this._exitedToMenu = true;
        this.levelTransitioned = true;
      }
      return;
    }
    if(menuName === 'EndGame'){
      if(window.FXManager) window.FXManager.stopAll();
      this._showRunStats(window.MenuManager.get(menuName));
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
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.cameraManager.onResize();
  };
  // Oculta los menús y comienza el ciclo de actualización de la partida.
  Game.prototype.start = function(levelName){
    if(this.started || this.gameOver) return;
    CheckpointCharacteristic.startNewGame(this);
    if(this.runStats){ this.runStats.reset(); this.runStats.visitRoom(this.currentLevelName || (this.level && this.level.name)); }
    const previousStartLevel = this.startLevelName;
    const levelToLoad = levelName || previousStartLevel;
    this.startLevelName = levelToLoad || (this.level && this.level.name);
    const requestedLevel = levelToLoad && this.levelManager.getLevel(levelToLoad);
    if(requestedLevel && (this._exitedToMenu || requestedLevel !== this.level || !this.entities.length)) this.loadLevel(levelToLoad);
    this._exitedToMenu = false;
    window.MenuManager.hideAll(); this.started = true; this.cameraManager.controls.enabled = true; this._setNavigationEnabled(true); console.log('Game: start');
    if(window.MusicManager) window.MusicManager.play('game');
    this._scheduleTick();
  };
})();
