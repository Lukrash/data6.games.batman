// Define el constructor del juego y lo expone en window.
// Encapsula la implementación del juego y evita contaminar el ámbito global.
(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Game');
  if(typeof EntityFactory === 'undefined') return console.error('EntityFactory no encontrada');

  // Inicializa la escena, la cámara, las entidades, los menús y los controles.
  function Game(){
    const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    this.renderer.setPixelRatio(window.devicePixelRatio); 
    // El CSS controla el tamaño visible del canvas; Three.js ajusta solo su resolución.
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x171923); 
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene(); 
    this.staticGeometryBatch = new StaticGeometryBatch(this.scene);
    this.level = window.Level1 || { entities: [] }; 
    this.gameOver = false; 
    this.started = false; 
    this.paused = false;
    this._doorBounceContact = null;
    this._consumedPowerUps = new Set();
    this._pendingEquipmentPowerUps = new Map();
    this.runStats = typeof RunStats === 'undefined' ? null : new RunStats(RunStats.countContent(window.Levels, window.EntityDefinitions));
    this.pickupSmokes = [];

    // Configuración de las cámaras y los controles delegada en CameraManager
    if(typeof CameraManager === 'undefined') throw new Error('CameraManager no encontrado');
    this.cameraManager = new CameraManager(this.renderer, this.level);

    // Configuración de la luz delegada en LightManager
    if(typeof LightManager === 'undefined') throw new Error('LightManager no encontrado');
    this.lightManager = new LightManager(this.scene, this.level);

    this.entityFactory = new EntityFactory(window.EntityDefinitions, this);
    this.levelPrewarmer = new LevelPrewarmer(this);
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
  window.Game = Game;
})();
