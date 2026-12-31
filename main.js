import * as THREE from './thirdParty/three.js/three.module.js';
import { OrbitControls } from './thirdParty/three.js/controls/OrbitControls.js';
import { MenuManager } from './src/menus/MenuManager.js';
import { MusicManager } from './src/MusicManager.js';
import { FXManager } from './src/FXManager.js';
import { Hud } from './src/hud/Hud.js';

// Los niveles se importan por sus efectos secundarios, como en el HTML original.
import './Levels/P01R001.js';
import './Levels/P01R002.js';
import './Levels/P01R003.js';
import './Levels/P01R004.js';
import './Levels/P01R005.js';
import './Levels/P01R006.js';
import './Levels/P01R007.js';
import './Levels/P01R008.js';
import './Levels/P01R010.js';
import './Levels/P01R011.js';
import './Levels/P01R012.js';
import './Levels/P01R013.js';
import './Levels/P01R014.js';
import './Levels/P01R015.js';
import './Levels/P01R016.js';
import './Levels/P01R017.js';
import './Levels/P01R018.js';
import './Levels/P01R019.js';
import './Levels/P01R020.js';
import './Levels/P01R021.js';
import './Levels/P01R022.js';
import './Levels/P01R023.js';
import './Levels/P01R024.js';
import './Levels/P01R025.js';
import './Levels/P01R026.js';
import './Levels/P01R027.js';
import './Levels/P01R028.js';
import './Levels/P01R029.js';
import './Levels/P02R001.js';
import './Levels/P02R002.js';
import './Levels/P02R003.js';
import './Levels/P02R004.js';
import './Levels/P02R005.js';

const MODULES = [
  'entities/characteristics/Movement.js',
  'entities/characteristics/Planning.js',
  'entities/characteristics/Gravity.js',
  'entities/characteristics/Collision.js',
  'entities/characteristics/Jump.js',
  'entities/characteristics/Chase.js',
  'entities/characteristics/Patrol.js',
  'entities/characteristics/Pushable.js',
  'entities/characteristics/Animation.js',
  'entities/characteristics/FXSound.js',
  'entities/characteristics/Navigation.js',
  'entities/characteristics/Portal.js',
  'entities/characteristics/Life.js',
  'entities/characteristics/Damage.js',
  'entities/characteristics/Hurt.js',
  'entities/characteristics/Shield.js',
  'entities/characteristics/Speed.js',
  'entities/characteristics/Carry.js',
  'entities/characteristics/Storable.js',
  'entities/characteristics/PowerUp.js',
  'entities/characteristics/Checkpoint.js',
  'entities/characteristics/ShowMenu.js',
  'entities/characteristics/Elevator.js',
  'entities/characteristics/Boost.js',
  'entities/characteristics/Conveyor.js',
  'entities/characteristics/RepulsionTrap.js',
  'entities/characteristics/SubsidenceTrap.js',
  'entities/characteristics/DisappearTraps.js',
  'entities/characteristics/Throwable.js',
  'entities/characteristics/View3d.js',
  'Helper.js',
  'entities/Entity.js',
  'entities/EntityFactory.js',
  'cameras/OrthographicCameraController.js',
  'cameras/PerspectiveCameraController.js',
  'cameras/CameraManager.js',
  'lights/AmbientLightController.js',
  'lights/HemisphereLightController.js',
  'lights/DirectionalLightController.js',
  'lights/SpotLightController.js',
  'lights/PointLightController.js',
  'lights/LightManager.js',
  'Debug.js',
  'effects/SmokeEffect.js',
  'StaticGeometryBatch.js',
  'LevelPrewarmer.js',
  'LevelManager.js',
  'RunStats.js',
  'Game.js',
  'GameLifecycle.js',
  'GameInput.js',
  'GameEffects.js',
  'GamePowerUps.js',
  'GamePhysics.js',
  'GameLoop.js',
  'GameBootstrap.js',
  'MobileControls.js',
];

function detectMobile() {
  return navigator.userAgentData?.mobile === true
    || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
    || (matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches);
}

async function setupOrientation(isMobile) {
  if (!isMobile) return;

  const overlay = document.getElementById('orientation-overlay');
  const portrait = matchMedia('(orientation: portrait)');
  const updateOverlay = () => { overlay.hidden = !portrait.matches; };

  updateOverlay();
  if (portrait.matches) {
    await new Promise(resolve => {
      const onChange = () => {
        if (!portrait.matches) {
          portrait.removeEventListener('change', onChange);
          resolve();
        }
      };
      portrait.addEventListener('change', onChange);
    });
    updateOverlay();
  }
  portrait.addEventListener('change', updateOverlay);
}

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${path} (HTTP ${response.status})`);
  }
  return response.json();
}

function setStartupProgress(message) {
  const progress = document.getElementById('startup-loading-progress');
  if (progress) progress.textContent = message;
}

async function loadGameModules() {
  // Mantener secuencial: el código original puede depender del orden de evaluación.
  for (const [index, source] of MODULES.entries()) {
    setStartupProgress(`Cargando módulos ${index + 1} de ${MODULES.length}`);
    await import(`./src/${source}`);
  }
}

async function main() {
  const isMobile = detectMobile();
  window.IsMobileDevice = isMobile;
  await setupOrientation(isMobile);
  setStartupProgress('Cargando entidades...');

  window.THREE = THREE;
  window.OrbitControls = OrbitControls;
  window.EntityDefinitions = await loadJson('./Entities/entities.json');

  setStartupProgress('Cargando configuración...');
  const settings = await loadJson('./GameSettings.json');
  window.MusicManager = new MusicManager(settings.music);
  window.FXManager = new FXManager(settings.fx, window.MusicManager);

  setStartupProgress('Cargando menús...');
  window.MenuManager = await new MenuManager(
    './Menus/ConfigMenus.json', window.MusicManager
  ).load();

  setStartupProgress('Cargando interfaz...');
  window.Hud = await new Hud(
    './Hud/hud.json',
    window.MusicManager,
    isMobile ? './Hud/hud.mobile.json' : null
  ).load();

  await loadGameModules();
  document.getElementById('startup-loading-overlay')?.setAttribute('hidden', '');
}

///////-----------------------------------------------------
// Entrada del codigo ------------------------------
try {
  console.log('Iniciando Batman...');
  await main();
} catch (error) {
  console.error('Error al inicializar Batman:', error);
  setStartupProgress('Error al cargar el juego. Consulta la consola.');
  const loadingOverlay = document.getElementById('loading-overlay');
  if (loadingOverlay) {
    loadingOverlay.textContent = 'No se pudo iniciar el juego. Consulta la consola.';
    loadingOverlay.hidden = false;
  }
}
