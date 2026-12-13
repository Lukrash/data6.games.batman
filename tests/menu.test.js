const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function createElement(tagName){
  const classes = new Set();
  return {
    tagName,
    style: {},
    children: [],
    hidden: false,
    offsetWidth: 1,
    classList: {
      add: function(name){ classes.add(name); },
      remove: function(name){ classes.delete(name); },
      contains: function(name){ return classes.has(name); }
    },
    setAttribute: function(name, value){ this[name] = value; },
    removeAttribute: function(name){ if(name === 'id') this.id = ''; else delete this[name]; },
    addEventListener: function(type, handler){ this[type] = handler; },
    appendChild: function(child){ this.children.push(child); },
    cloneNode: function(deep){
      const clone = createElement(tagName);
      clone.id = this.id;
      clone.className = this.className;
      clone.textContent = this.textContent;
      clone.hidden = this.hidden;
      clone.style = Object.assign({}, this.style);
      for(const name of classes) clone.classList.add(name);
      if(deep) for(const child of this.children) clone.appendChild(child.cloneNode(true));
      return clone;
    },
    getBoundingClientRect: function(){ return { top: 0, bottom: 40, height: 480 }; }
  };
}

function loadMenu(bodyElements, timers, documentEvents){
  const deviceConfigSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui', 'DeviceConfig.js'), 'utf8')
    .replace('export function resolveDeviceConfig', 'function resolveDeviceConfig');
  const menuSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'menus', 'Menu.js'), 'utf8')
    .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
    .replace('export class Menu', 'class Menu');
  return vm.runInNewContext(deviceConfigSource + '\n' + menuSource + '\nMenu', {
    document: {
      createElement,
      body: { appendChild: function(element){ bodyElements.push(element); } },
      addEventListener: function(type, handler){ if(documentEvents) documentEvents.add(type, handler); },
      removeEventListener: function(type, handler){ if(documentEvents) documentEvents.remove(type, handler); }
    },
    window: {
      IsMobileDevice: false,
      innerHeight: 1000,
      location: { href: 'http://localhost/index.html' }
    },
    URL,
    setTimeout: timers && timers.setTimeout || setTimeout,
    clearTimeout: timers && timers.clearTimeout || clearTimeout
  });
}

function readJson(filename){
  return JSON.parse(fs.readFileSync(filename, 'utf8').replace(/^\uFEFF/, ''));
}

test('mostrar un menú inicial o posterior avisa al gestor de música', function(){
  const Menu = loadMenu([]);
  let shown = 0;
  const menu = new Menu({ id: 'menu', visibleInitially: true }, null, function(){ shown++; });
  assert.equal(shown, 1);
  menu.hide();
  menu.show();
  assert.equal(shown, 2);
});

test('los créditos se desplazan al mostrarse y se reinician al volver a abrir el menú', function(){
  const Menu = loadMenu([]);
  const menu = new Menu({
    id: 'Credits',
    creditsRoll: { top: '32%', bottom: '20%', speed: 80, gap: 80 },
    entities: [{ id: 'credit', type: 'text', text: 'Equipo', creditsRoll: true }]
  });
  const credit = menu.entityElements.get('credit');

  assert.equal(menu.creditsRollViewport.style.top, '32%');
  assert.equal(menu.creditsRollViewport.style.bottom, '20%');
  assert.equal(menu.creditsRollSequence.children.includes(credit), true);
  assert.equal(menu.creditsRollTrack.children.length, 2);
  assert.equal(menu.creditsRollTrack.children[1]['aria-hidden'], 'true');
  assert.equal(menu.creditsRollTrack.children[1].children[0].id, '');
  menu.show();
  assert.equal(menu.creditsRollTrack.classList.contains('menu-credits-track-active'), true);
  assert.equal(menu.creditsRollDuplicate.style.top, '120px');
  assert.equal(menu.creditsRollTrack.style.height, '240px');
  assert.equal(menu.creditsRollTrack.style.animationDuration, '1.5s');
  menu.hide();
  assert.equal(menu.creditsRollTrack.classList.contains('menu-credits-track-active'), false);
  menu.show();
  assert.equal(menu.creditsRollTrack.classList.contains('menu-credits-track-active'), true);
});

test('el gestor reproduce la pista configurada o detiene la música si no hay una', async function(){
  const Menu = loadMenu([], { setTimeout: function(){ return 1; }, clearTimeout: function(){} });
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'menus', 'MenuManager.js'), 'utf8')
    .replace("import { Menu } from './Menu.js';", '')
    .replace('export class MenuManager', 'class MenuManager');
  const configs = {
    'http://localhost/Menus/menus.json': { menus: [
      { id: 'initial', file: 'initial.json' },
      { id: 'pause', file: 'pause.json' },
      { id: 'TutorialInGame', file: 'TutorialInGame.json' }
    ] },
    'http://localhost/Menus/initial.json': { id: 'initial', music: '', visibleInitially: true },
    'http://localhost/Menus/pause.json': { id: 'pause' },
    'http://localhost/Menus/TutorialInGame.json': readJson(path.join(__dirname, '..', 'Menus', 'TutorialInGame.json'))
  };
  const calls = [];
  const music = {
    play: function(name){ calls.push(name); },
    stop: function(){ calls.push(null); }
  };
  const MenuManager = vm.runInNewContext(source + '\nMenuManager', {
    Menu, URL,
    window: { location: { href: 'http://localhost/index.html' } },
    fetch: async function(url){
      const key = new URL(url, 'http://localhost/index.html').href;
      return { ok: true, json: async function(){ return configs[key]; } };
    }
  });
  const manager = await new MenuManager('./Menus/menus.json', music).load();
  assert.deepEqual(calls, [null]);
  manager.get('pause').show();
  manager.get('TutorialInGame').show();
  assert.deepEqual(calls, [null, null, 'game']);
});

for(const mobile of [false, true]){
  for(const choice of ['YES', 'NO']){
    test('Audio ' + (mobile ? 'móvil' : 'escritorio') + ': ' + choice + ' conduce a BrandOldMenu', async function(){
      const timers = [];
      const Menu = loadMenu([], {
        setTimeout: function(handler){ timers.push(handler); return timers.length; },
        clearTimeout: function(){}
      });
      const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'menus', 'MenuManager.js'), 'utf8')
        .replace("import { Menu } from './Menu.js';", '')
        .replace('export class MenuManager', 'class MenuManager');
      const music = {
        muted: true,
        play: function(){},
        setMuted: function(value){ this.muted = value; }
      };
      const MenuManager = vm.runInNewContext(source + '\nMenuManager', {
        Menu, URL,
        window: { IsMobileDevice: mobile, location: { href: 'http://localhost/index.html' } },
        fetch: async function(url){
          const filename = path.basename(new URL(url, 'http://localhost/index.html').pathname);
          return { ok: true, json: async function(){ return readJson(path.join(__dirname, '..', 'Menus', filename)); } };
        }
      });
      const manager = await new MenuManager('./Menus/ConfigMenus.json', music).load();
      let destination;
      const goToMenu = manager.goToMenu.bind(manager);
      manager.goToMenu = function(name){ destination = name; goToMenu(name); };
      timers[0]();
      assert.equal(destination, 'Audio');
      assert.equal(music.muted, true);
      manager.get('Audio').entityElements.get(choice).click();
      assert.equal(music.muted, choice === 'NO');
      assert.equal(destination, 'BrandOldMenu');
    });
  }
}

test('el menú crea una imagen de fondo detrás de las imágenes y controles', function(){
  const bodyElements = [];
  const Menu = loadMenu(bodyElements);
  const menu = new Menu({
    id: 'menu',
    background: {
      src: '../Assets/Menus/background.jpg',
      fit: 'cover',
      objectPosition: 'center top',
      opacity: 0.75
    },
    entities: [{
      id: 'logo',
      type: 'image',
      src: '../Assets/logo.png',
      width: '240px',
      zIndex: 3,
      opacity: 0.9,
      position: { x: '50%', y: '25%', anchorX: 50, anchorY: 50 }
    }, {
      id: 'start',
      type: 'button',
      label: 'Empezar'
    }]
  }, new URL('http://localhost/Menus/MainMenu.json'));

  assert.equal(bodyElements[0], menu.element);
  assert.equal(menu.element.children[0].className, 'menu-background');
  assert.equal(menu.element.children[0].src, 'http://localhost/Assets/Menus/background.jpg');
  assert.equal(menu.element.children[0].style.objectFit, 'cover');
  assert.equal(menu.element.children[0].style.objectPosition, 'center top');
  assert.equal(menu.element.children[0].style.opacity, 0.75);
  assert.equal(menu.element.children[1].style.zIndex, 3);
  assert.equal(menu.element.children[1].style.width, '240px');
  assert.equal(menu.element.children[1].style.position, 'absolute');
  assert.equal(menu.element.children[2].tagName, 'button');
});

test('las imágenes y textos con acción funcionan como botones', function(){
  const Menu = loadMenu([]);
  const menu = new Menu({
    id: 'menu',
    entities: [{
      id: 'logo',
      type: 'image',
      src: '../Assets/logo.png',
      action: { name: 'select', value: 'image' }
    }, {
      id: 'link',
      type: 'text',
      text: 'Jugar',
      action: { name: 'select', value: 'text' }
    }]
  }, new URL('http://localhost/Menus/MainMenu.json'));
  let selected;
  menu.setAction('select', function(parameters){ selected = parameters.value; });

  const image = menu.entityElements.get('logo');
  const text = menu.entityElements.get('link');
  image.click();
  assert.equal(selected, 'image');
  assert.equal(image.role, 'button');
  assert.equal(image.tabindex, '0');

  let prevented = false;
  text.keydown({ key: 'Enter', preventDefault: function(){ prevented = true; } });
  assert.equal(selected, 'text');
  assert.equal(prevented, true);
  assert.equal(text.role, 'button');
  assert.equal(text.tabindex, '0');
});

test('un menú timer navega al terminar y cancela el temporizador al ocultarse', function(){
  const scheduled = [];
  const cancelled = [];
  const Menu = loadMenu([], {
    setTimeout: function(handler, duration){
      scheduled.push({ handler, duration });
      return scheduled.length;
    },
    clearTimeout: function(id){ cancelled.push(id); }
  });
  const menu = new Menu({
    id: 'timed-menu',
    type: 'timer',
    timer: {
      duration: 2500,
      action: { name: 'goToMenu', menu: 'main-menu' }
    }
  });
  let target;
  menu.setAction('goToMenu', function(parameters){ target = parameters.menu; });

  menu.show();
  assert.equal(scheduled[0].duration, 2500);
  scheduled[0].handler();
  assert.equal(target, 'main-menu');
  assert.deepEqual(cancelled, []);

  menu.show();
  assert.equal(scheduled.length, 2);
  menu.hide();
  assert.deepEqual(cancelled, [2]);
});

test('los menús timer avanzan con clic o espacio y limpian sus controles al ocultarse', function(){
  const scheduled = [];
  const cancelled = [];
  const listeners = new Set();
  const Menu = loadMenu([], {
    setTimeout: function(handler){ scheduled.push(handler); return scheduled.length; },
    clearTimeout: function(id){ cancelled.push(id); }
  }, {
    add: function(type, handler){ if(type === 'keydown') listeners.add(handler); },
    remove: function(type, handler){ if(type === 'keydown') listeners.delete(handler); }
  });
  const menu = new Menu({
    id: 'timed-menu',
    type: 'timer',
    timer: { duration: 2500, action: { name: 'goToMenu', menu: 'next' } }
  });
  let transitions = 0;
  menu.setAction('goToMenu', function(parameters){
    assert.equal(parameters.menu, 'next');
    transitions++;
  });
  function keydown(event){
    for(const handler of [...listeners]) handler(event);
  }

  menu.show();
  keydown({ key: 'Enter' });
  keydown({ key: ' ', repeat: true });
  keydown({ key: ' ', defaultPrevented: true });
  keydown({ key: ' ', target: { closest: function(){ return {}; } } });
  assert.equal(transitions, 0);
  let prevented = false;
  keydown({ key: ' ', preventDefault: function(){ prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(transitions, 1);
  assert.deepEqual(cancelled, [1]);
  assert.equal(listeners.size, 0);
  menu.element.click();
  assert.equal(transitions, 1);

  menu.show();
  menu.element.click();
  assert.equal(transitions, 2);
  assert.deepEqual(cancelled, [1, 2]);
  assert.equal(listeners.size, 0);

  menu.show();
  menu.hide();
  keydown({ key: ' ', preventDefault: function(){ throw new Error('menú oculto'); } });
  menu.element.click();
  assert.equal(transitions, 2);
  assert.deepEqual(cancelled, [1, 2, 3]);

  menu.show();
  scheduled[3]();
  assert.equal(transitions, 3);
  assert.equal(listeners.size, 0);
});

test('todos los fondos e imágenes declarados en los menús existen', function(){
  const manifest = readJson(path.join(__dirname, '..', 'Menus', 'menus.json'));
  const menus = [...new Set(manifest.menus.flatMap(function(menu){ return [menu.file, menu.mobileFile].filter(Boolean); }))];
  for(const filename of menus){
    const menuPath = path.join(__dirname, '..', 'Menus', filename);
    const config = readJson(menuPath);
    const images = [config.background].concat(config.entities.filter(function(entity){ return entity.type === 'image'; }));
    for(const image of images.filter(Boolean)){
      assert.ok(image.src, filename);
      assert.ok(fs.existsSync(path.resolve(path.dirname(menuPath), image.src)), filename + ': ' + image.src);
    }
  }
});

test('los nuevos menús forman una ruta navegable desde el menú principal', function(){
  const manifestPath = path.join(__dirname, '..', 'Menus', 'menus.json');
  const manifest = readJson(manifestPath);
  const configs = new Map(manifest.menus.map(function(entry){
    const config = readJson(path.resolve(path.dirname(manifestPath), entry.file));
    return [entry.id, config];
  }));
  const requiredMenus = ['Controls', 'IntroP0101', 'IntroP0102', 'IntroP0103', 'IntroP0104', 'Credits'];
  for(const id of requiredMenus) assert.ok(configs.has(id), id);

  for(const config of configs.values()){
    for(const entity of config.entities){
      const action = entity.action;
      if(action && action.name === 'goToMenu') assert.ok(configs.has(action.menu), action.menu);
    }
    const timerAction = config.type === 'timer' && config.timer && config.timer.action;
    if(timerAction && timerAction.name === 'goToMenu') assert.ok(configs.has(timerAction.menu), timerAction.menu);
  }

  const mainMenuTargets = configs.get('MainMenu').entities
    .filter(function(entity){ return entity.action && entity.action.name === 'goToMenu'; })
    .map(function(entity){ return entity.action.menu; });
  assert.ok(mainMenuTargets.includes('Controls'));
  assert.ok(mainMenuTargets.includes('IntroP0101'));
  assert.ok(mainMenuTargets.includes('Credits'));

  for(let page = 1; page <= 4; page++){
    const config = configs.get('IntroP010' + page);
    const targets = config.entities
      .filter(function(entity){ return entity.action && entity.action.name === 'goToMenu'; })
      .map(function(entity){ return entity.action.menu; });
    if(config.type === 'timer' && config.timer.action.name === 'goToMenu') targets.push(config.timer.action.menu);
    if(page < 4) assert.ok(targets.includes('IntroP010' + (page + 1)));
  }
});

test('startGame queda registrado en todos los menús, incluida IntroP0104', function(){
  function Game(){}
  const handlers = {};
  const mainMenu = { setAction: function(){} };
  const gameOverMenu = { setAction: function(){} };
  const manager = {
    get: function(id){ return id === 'MainMenu' ? mainMenu : id === 'GameOver' || id === 'PauseMenu' ? gameOverMenu : undefined; },
    setAction: function(name, handler){ handlers[name] = handler; }
  };
  const context = vm.createContext({
    window: { Game, MenuManager: manager }
  });
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLifecycle.js'), 'utf8'),
    context
  );
  const game = new Game();
  game.goToMenu = function(){};
  game.start = function(level){ this.startedLevel = level; };
  game._initializeMenus();

  assert.equal(typeof handlers.startGame, 'function');
  handlers.startGame({ level: 'P01R001' });
  assert.equal(game.startedLevel, 'P01R001');
});

for(const mobile of [false, true]){
  test('la introducción inicia la partida con los menús reales' + (mobile ? ' en móvil' : ' en escritorio'), function(){
    const scheduled = [];
    const Menu = loadMenu([], {
      setTimeout:function(handler){ scheduled.push(handler); return scheduled.length; },
      clearTimeout:function(){}
    });
    const managerSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'menus', 'MenuManager.js'), 'utf8')
      .replace("import { Menu } from './Menu.js';", '')
      .replace('export class MenuManager', 'class MenuManager');
    function Game(){}
    const helper = { getCookie:function(){ return null; }, deleteCookie:function(){} };
    const context = vm.createContext({ Menu, window:{ Game, Helper:helper }, console });
    const MenuManager = vm.runInContext(managerSource + '\nMenuManager', context);
    const manager = new MenuManager();
    const manifest = readJson(path.join(__dirname, '..', 'Menus', 'menus.json'));
    for(const entry of manifest.menus){
      const filename = mobile && entry.mobileFile ? entry.mobileFile : entry.file;
      manager.register(entry.id, new Menu(readJson(path.join(__dirname, '..', 'Menus', filename))));
    }
    context.window.MenuManager = manager;
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLifecycle.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Checkpoint.js'), 'utf8'), context);
    context.CheckpointCharacteristic = context.window.CheckpointCharacteristic;
    const level = { name:'P01R001' };
    const game = Object.assign(new Game(), {
      started:false,
      gameOver:false,
      entities:[],
      levelManager:{ getLevel:function(name){ return name === level.name ? level : null; } },
      cameraManager:{ controls:{} },
      loadLevel:function(name){ this.loadedLevel = name; },
      _setNavigationEnabled:function(enabled){ this.navigationEnabled = enabled; },
      _scheduleTick:function(){ this.tickScheduled = true; }
    });
    game._initializeMenus();
    context.CheckpointCharacteristic.initialize(game);
    assert.equal(game.mainMenu.entityElements.get('continue-checkpoint').hidden, true);

    manager.goToMenu('IntroP0101');
    for(let page = 1; page <= 3; page++) scheduled.shift()();
    assert.equal(manager.get('IntroP0104').element['aria-hidden'], 'false');
    manager.get('IntroP0104').entityElements.get('Play').click();

    assert.equal(game.loadedLevel, 'P01R001');
    assert.equal(game.started, true);
    assert.equal(game.navigationEnabled, true);
    assert.equal(game.tickScheduled, true);
    assert.equal(manager.get('IntroP0104').element['aria-hidden'], 'true');
  });
}

test('el portal detiene la partida, abre el menú y permite empezar otra partida', function(){
  function Game(){}
  const menus = new Map(['MainMenu', 'GameOver', 'Credits'].map(function(id){
    return [id, {
      visible:false,
      show:function(){ this.visible = true; },
      hide:function(){ this.visible = false; }
    }];
  }));
  const managerSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'menus', 'MenuManager.js'), 'utf8')
    .replace("import { Menu } from './Menu.js';", '')
    .replace('export class MenuManager', 'class MenuManager');
  const context = vm.createContext({ window:{ Game }, console });
  const MenuManager = vm.runInContext(managerSource + '\nMenuManager', context);
  const manager = new MenuManager();
  for(const [id, menu] of menus) manager.register(id, menu);
  context.window.MenuManager = manager;
  context.CheckpointCharacteristic = { startNewGame:function(){} };
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLifecycle.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Portal.js'), 'utf8'), context);
  context.CollisionCharacteristic = { overlapsAny:function(){ return true; } };
  const player = {
    has:function(name){ return name === 'navigation'; },
    resetLife:function(){}
  };
  const level = { name:'Start' };
  const characteristic = new context.window.PortalCharacteristic({ menu:'Credits', type:'endgame' });
  const portal = {
    collision:true,
    group:{ position:{ x:0, y:0, z:0 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return characteristic; },
    getCollisionBoundsAt:function(){ return [{}]; },
    resetLife:function(){}
  };
  const game = Object.assign(new Game(), {
    started:true,
    gameOver:false,
    entities:[player, portal],
    controlledEntity:player,
    level,
    startLevelName:'Start',
    mainMenu:menus.get('MainMenu'),
    gameOverMenu:menus.get('GameOver'),
    cameraManager:{ controls:{ enabled:true } },
    levelManager:{
      getLevel:function(name){ return name === 'Start' ? level : null; },
      unloadAllLevels:function(){ game.entities = []; game.controlledEntity = null; }
    },
    loadLevel:function(name){ this.loadedLevel = name; },
    _setNavigationEnabled:function(enabled){ this.navigationEnabled = enabled; },
    _scheduleTick:function(){}
  });
  assert.equal(context.window.PortalCharacteristic.checkEntry(game, player, [{}]), true);
  assert.equal(menus.get('Credits').visible, true);
  assert.equal(game.started, false);
  assert.equal(game.navigationEnabled, false);
  assert.equal(game.cameraManager.controls.enabled, false);
  assert.equal(game.levelTransitioned, true);
  assert.equal(game.entities.length, 0);
  assert.equal(game.controlledEntity, null);

  game.start();
  assert.equal(game.started, true);
  assert.equal(game.loadedLevel, 'Start');
  assert.equal(menus.get('Credits').visible, false);
  assert.equal(game.navigationEnabled, true);
});

test('un menú destino inexistente no detiene la partida', function(){
  function Game(){}
  const context = vm.createContext({ window:{
    Game,
    MenuManager:{ goToMenu:function(){ throw new Error('Menú no encontrado: Missing'); } }
  } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLifecycle.js'), 'utf8'), context);
  const game = Object.assign(new Game(), { started:true });
  assert.throws(function(){ game.goToMenu('Missing'); }, /Menú no encontrado/);
  assert.equal(game.started, true);
});

test('el frame termina si un conveyor activa un portal', function(){
  function Game(){}
  let repulsionUpdates = 0;
  const context = vm.createContext({
    window:{ Game },
    ConveyorCharacteristic:{ updateAll:function(game){ game.levelTransitioned = true; game.controlledEntity = null; } },
    RepulsionTrapCharacteristic:{ updateAll:function(){ repulsionUpdates += 1; } }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLoop.js'), 'utf8'), context);
  const game = Object.assign(new Game(), {
    started:true,
    controlledEntity:{ has:function(name){ return name === 'elevator'; } },
    debugger:{ update:function(){} },
    _updateHud:function(){},
    _updateAnimations:function(){},
    _updateSmoke:function(){},
    _updatePickupSmokes:function(){},
    _snapshotEntitySupports:function(){ return {}; },
    _updateNavigatedEntities:function(){},
    _continueAfterLevelTransition:function(){ this.continued = true; },
    _last:0
  });
  game._tick(16);
  assert.equal(game.continued, true);
  assert.equal(repulsionUpdates, 0);
});

test('un tipo de portal desconocido produce un error', function(){
  function Game(){}
  const context = vm.createContext({ window:{ Game } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Portal.js'), 'utf8'), context);
  assert.throws(function(){ new context.window.PortalCharacteristic({ menu:'Pause', type:'invalid' }); }, /Tipo de portal no válido/);
  assert.throws(function(){ new context.window.PortalCharacteristic({ menu:'Pause', type:'pause' }); }, /Tipo de portal no válido/);
});

test('navegar al menú principal oculta el menú anterior', function(){
  function Game(){}
  let selected;
  const manager = { goToMenu:function(name){ selected = name; } };
  const context = vm.createContext({ window:{ Game, MenuManager:manager } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameLifecycle.js'), 'utf8'), context);
  const game = Object.assign(new Game(), {
    started:true,
    entities:[],
    cameraManager:{ controls:{} },
    _setNavigationEnabled:function(){},
    resetLevel:function(){}
  });
  game.goToMenu('MainMenu');
  assert.equal(selected, 'MainMenu');
  assert.equal(game.started, false);
  assert.equal(game.levelTransitioned, true);
});
