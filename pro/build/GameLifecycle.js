// Inicio, reinicio y navegación entre menús y niveles.
(function () {
    const Game = window.Game;
    if (!Game)
        throw new Error('Game no encontrado para GameLifecycle');
    // Reinicia la partida completa después de Game Over.
    // Detiene la partida y devuelve la interfaz al menú principal.
    // Navega a otro menú y reinicia el estado al volver al menú principal.
    // Actualiza el tamaño del renderizador y la proyección de la cámara activa.
    // Oculta los menús y comienza el ciclo de actualización de la partida.
    class GameLifecycleExtension {
        _initializeMenus() {
            const self = this;
            this.gameOverMenu = window.MenuManager && window.MenuManager.get('game-over');
            if (!this.gameOverMenu)
                throw new Error('Men? game-over no encontrado');
            this.gameOverMenu.setAction('restartGame', function () { self.restartGame(); });
            this.gameOverMenu.setAction('goToMainMenu', function () { self.goToMainMenu(); });
            this.mainMenu = window.MenuManager && window.MenuManager.get('main-menu');
            if (!this.mainMenu)
                throw new Error('Men? principal no encontrado');
            window.MenuManager.setAction('goToMenu', function (parameters) { self.goToMenu(parameters.menu); });
            window.MenuManager.setAction('startGame', function (parameters) { self.start(parameters.level); });
        }
        loadLevel(levelName, position, direction, options) {
            return this.levelManager.loadLevel(levelName, position, direction, options);
        }
        resetLevel() { this.levelManager.resetLevel(); }
        restartGame() {
            const checkpoint = this.gameOver && this.checkpoint;
            if (checkpoint)
                return CheckpointCharacteristic.restore(this, checkpoint);
            this.gameOver = false;
            this.gameOverMenu.hide();
            if (this.startLevelName)
                this.loadLevel(this.startLevelName);
            for (const entity of this.entities)
                entity.resetLife();
            this.resetLevel();
            this.started = true;
            this.cameraManager.controls.enabled = true;
            this._setNavigationEnabled(true);
            // Reanuda el ciclo de actualización después del reinicio.
            this._scheduleTick();
        }
        goToMainMenu() {
            this.gameOver = false;
            this.started = false;
            this.cameraManager.controls.enabled = false;
            this._setNavigationEnabled(false);
            for (const entity of this.entities)
                entity.resetLife();
            this.gameOverMenu.hide();
            this.resetLevel();
            this.mainMenu.show();
        }
        goToMenu(menuName) {
            if (menuName === 'main-menu')
                return this.goToMainMenu();
            window.MenuManager.goToMenu(menuName);
        }
        onResize() {
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.cameraManager.onResize();
        }
        start(levelName) {
            if (this.started || this.gameOver)
                return;
            CheckpointCharacteristic.startNewGame(this);
            const previousStartLevel = this.startLevelName;
            const levelToLoad = levelName || previousStartLevel;
            this.startLevelName = levelToLoad || (this.level && this.level.name);
            const requestedLevel = levelToLoad && this.levelManager.getLevel(levelToLoad);
            if (requestedLevel && (requestedLevel !== this.level || !this.entities.length))
                this.loadLevel(levelToLoad);
            this.mainMenu.hide();
            this.gameOverMenu.hide();
            this.started = true;
            this.cameraManager.controls.enabled = true;
            this._setNavigationEnabled(true);
            console.log('Game: start');
            this._scheduleTick();
        }
    }
    Game.extend(GameLifecycleExtension);
})();
