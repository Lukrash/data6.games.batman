(function () {
    if (typeof THREE === 'undefined')
        return console.error('THREE no encontrado para Game');
    if (typeof EntityFactory === 'undefined')
        return console.error('EntityFactory no encontrada');
    // Inicializa la escena, la cámara, las entidades, los menús y los controles.
    class Game {
        static extend(extension) {
            for (const name of Object.getOwnPropertyNames(extension.prototype)) {
                if (name === 'constructor')
                    continue;
                this.prototype[name] = extension.prototype[name];
            }
        }
        constructor() {
            console.log('Game: constructor start');
            const canvas = document.createElement('canvas');
            document.body.appendChild(canvas);
            this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
            this.renderer.setPixelRatio(window.devicePixelRatio);
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.setClearColor(0x171923);
            this.renderer.shadowMap.enabled = true;
            this.scene = new THREE.Scene();
            this.staticGeometryBatch = new StaticGeometryBatch(this.scene);
            this.level = window.Level1 || { entities: [] };
            this.gameOver = false;
            this.started = false;
            this._doorBounceContact = null;
            this._consumedPowerUps = new Set();
            this._pendingEquipmentPowerUps = new Map();
            this.pickupSmokes = [];
            // Configuración de las cámaras y los controles delegada en CameraManager
            if (typeof CameraManager === 'undefined')
                throw new Error('CameraManager no encontrado');
            this.cameraManager = new CameraManager(this.renderer, this.level);
            // Configuración de la luz delegada en LightManager
            if (typeof LightManager === 'undefined')
                throw new Error('LightManager no encontrado');
            this.lightManager = new LightManager(this.scene, this.level);
            this.entityFactory = new EntityFactory(window.EntityDefinitions, this);
            this.levelManager = new LevelManager(this);
            this.levelManager.initialize();
            this.debugger = new Debug(this);
            this.debugger.initializeLevel();
            this.loadingOverlay = document.getElementById('loading-overlay');
            this.levelTransitioned = false;
            this.levelManager.preloadLinkedLevels();
            this._initializeMenus();
            CheckpointCharacteristic.initialize(this);
            // Procesa las teclas de depuración, movimiento, salto y cámara.
            this._registerInputHandlers();
            this._last = performance.now();
            this._rafId = null;
        }
    }
    window.Game = Game;
})();
