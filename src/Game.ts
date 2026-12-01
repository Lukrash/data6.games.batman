// Define el constructor del juego y lo expone en window.
// Encapsula la implementación del juego y evita contaminar el ámbito global.
interface Window {
  [key: string]: any;
}

declare const THREE: any;
declare const OrbitControls: any;
declare const EntityFactory: any;
declare const CameraManager: any;
declare const OrthographicCameraController: any;
declare const PerspectiveCameraController: any;
declare const LightManager: any;
declare const LevelManager: any;
declare const Debug: any;
declare const StaticGeometryBatch: any;
declare const SmokeEffect: any;
declare const CollisionCharacteristic: any;
declare const ConveyorCharacteristic: any;
declare const ElevatorCharacteristic: any;
declare const RepulsionTrapCharacteristic: any;
declare const SubsidenceTrapCharacteristic: any;
declare const ThrowableCharacteristic: any;
declare const CheckpointCharacteristic: any;
declare const PlanningCharacteristic: any;
declare const PowerUpCharacteristic: any;
declare const MovementCharacteristic: any;
declare const GravityCharacteristic: any;
declare const JumpCharacteristic: any;
declare const ChaseCharacteristic: any;
declare const PatrolCharacteristic: any;
declare const PushableCharacteristic: any;
declare const AnimationCharacteristic: any;
declare const View3dCharacteristic: any;
declare const NavigationCharacteristic: any;
declare const PortalCharacteristic: any;
declare const LifeCharacteristic: any;
declare const DamageCharacteristic: any;
declare const HurtCharacteristic: any;
declare const ShieldCharacteristic: any;
declare const CarryCharacteristic: any;
declare const StorableCharacteristic: any;
declare const Entity: any;

(function(){
  if(typeof THREE === 'undefined') return console.error('THREE no encontrado para Game');
  if(typeof EntityFactory === 'undefined') return console.error('EntityFactory no encontrada');

  // Inicializa la escena, la cámara, las entidades, los menús y los controles.
  class Game {
    [key: string]: any;

    static extend(extension: { prototype: Record<string, unknown> }): void {
      for(const name of Object.getOwnPropertyNames(extension.prototype)){
        if(name === 'constructor') continue;
        (this.prototype as Record<string, unknown>)[name] = extension.prototype[name];
      }
    }

    constructor() {
      console.log('Game: constructor start');
    const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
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
    if(typeof CameraManager === 'undefined') throw new Error('CameraManager no encontrado');
    this.cameraManager = new CameraManager(this.renderer, this.level);

    // Configuración de la luz delegada en LightManager
    if(typeof LightManager === 'undefined') throw new Error('LightManager no encontrado');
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
