const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function setup(){
  const listeners = {};
  const messages = [];
  class Audio {
    constructor(src){
      this.src = src;
      this.paused = true;
      this.ended = false;
      this.error = null;
      this.plays = 0;
      this.listeners = {};
    }
    addEventListener(name, handler){ this.listeners[name] = handler; }
    play(){
      this.plays++;
      if(this.failure) return Promise.reject(this.failure);
      this.paused = false;
      this.ended = false;
      return Promise.resolve();
    }
    pause(){ this.paused = true; }
  }
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'MusicManager.js'), 'utf8')
    .replace('export class MusicManager', 'class MusicManager');
  const MusicManager = vm.runInNewContext(source + '\nMusicManager', {
    Audio,
    document: { addEventListener: function(name, handler){ listeners[name] = handler; } },
    console: {
      warn: function(...args){ messages.push(args); },
      error: function(...args){ messages.push(args); }
    }
  });
  return { MusicManager, Audio, listeners, messages };
}

function settings(){
  return { menu: { file: 'menu.mp3', volume: 0.25 }, game: { file: 'game.mp3', volume: 0.8 } };
}

function createFXManager(Audio, music){
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'FXManager.js'), 'utf8')
    .replace('export class FXManager', 'class FXManager');
  const FXManager = vm.runInNewContext(source + '\nFXManager', { Audio, console });
  return new FXManager({
    walking: { file: 'walking.wav', volume: 0.8 },
    jumping: { file: 'jumping.wav', volume: 0.8 }
  }, music);
}

test('la música cambia de pista sin reiniciar la misma y ambas pistas se repiten', function(){
  const { MusicManager } = setup();
  const manager = new MusicManager(settings());
  manager.setMuted(false);
  const { menu, game } = manager.tracks;
  assert.equal(menu.src, 'menu.mp3');
  assert.equal(game.src, 'game.mp3');
  assert.equal(menu.volume, 0.25);
  assert.equal(game.volume, 0.8);
  assert.equal(menu.loop, true);
  assert.equal(game.loop, true);
  manager.play('menu');
  manager.play('menu');
  assert.equal(menu.plays, 1);
  manager.play('game');
  assert.equal(menu.paused, true);
  assert.equal(game.paused, false);
  manager.play('menu');
  assert.equal(game.paused, true);
  assert.equal(menu.plays, 2);
  assert.throws(() => manager.play('unknown'), /Música desconocida/);
});

test('el audio bloqueado por el navegador se reintenta con la interacción y se notifican errores', async function(){
  const { MusicManager, listeners, messages } = setup();
  const manager = new MusicManager(settings());
  manager.setMuted(false);
  const menu = manager.tracks.menu;
  menu.failure = { name: 'NotAllowedError' };
  manager.play('menu');
  await Promise.resolve();
  assert.equal(messages.length, 1);
  menu.failure = null;
  listeners.pointerdown();
  assert.equal(menu.paused, false);
  listeners.keydown();
  assert.equal(menu.plays, 2);
  menu.error = { code: 4 };
  menu.listeners.error();
  assert.equal(messages.length, 2);
});

test('las pistas requieren una ruta y un volumen válido', function(){
  const { MusicManager } = setup();
  for(const invalid of [
    { file: '', volume: 1 }, { file: 'menu.mp3' }, { file: 'menu.mp3', volume: -0.1 },
    { file: 'menu.mp3', volume: 1.1 }, { file: 'menu.mp3', volume: NaN }, { file: 'menu.mp3', volume: '1' }
  ]){
    assert.throws(() => new MusicManager({ menu: invalid, game: settings().game }), /music.menu.file/);
  }
  assert.throws(() => new MusicManager({ menu: settings().menu }), /music.game.file/);
  const manager = new MusicManager({ menu: { file: 'menu.mp3', volume: 0 }, game: { file: 'game.mp3', volume: 1 } });
  assert.equal(manager.tracks.menu.volume, 0);
  assert.equal(manager.tracks.game.volume, 1);
});

test('carga todas las pistas adicionales definidas en la configuración', function(){
  const { MusicManager } = setup();
  const manager = new MusicManager(Object.assign(settings(), {
    gameOver: { file: 'game-over.mp3', volume: 0.5 }
  }));
  manager.setMuted(false);
  manager.play('gameOver');
  assert.equal(manager.tracks.gameOver.src, 'game-over.mp3');
  assert.equal(manager.tracks.gameOver.volume, 0.5);
  assert.equal(manager.current, manager.tracks.gameOver);
});

test('loop controla cada pista y una pista terminada no se reinicia por interacción o sonido', function(){
  const { MusicManager, listeners } = setup();
  const manager = new MusicManager(Object.assign(settings(), {
    gameOver: { file: 'game-over.mp3', volume: 0.5, loop: false },
    endGame: { file: 'end-game.mp3', volume: 0.5, loop: true }
  }));
  assert.equal(manager.tracks.gameOver.loop, false);
  assert.equal(manager.tracks.endGame.loop, true);
  manager.setMuted(false);
  manager.play('gameOver');
  const track = manager.tracks.gameOver;
  track.paused = true;
  track.ended = true;
  listeners.pointerdown();
  listeners.keydown();
  manager.setMuted(true);
  manager.setMuted(false);
  manager.play('gameOver');
  assert.equal(track.plays, 1);
  manager.play('endGame');
  manager.play('gameOver');
  assert.equal(track.plays, 2);
});

test('loop rechaza valores que no sean booleanos', function(){
  const { MusicManager } = setup();
  for(const loop of [null, 0, 'false']){
    const config = settings();
    config.menu.loop = loop;
    assert.throws(() => new MusicManager(config), /music\.menu\.loop/);
  }
});

test('detener la música pausa la pista actual y evita reintentos', function(){
  const { MusicManager, listeners } = setup();
  const manager = new MusicManager(settings());
  manager.setMuted(false);
  manager.play('menu');
  manager.stop();
  assert.equal(manager.tracks.menu.paused, true);
  assert.equal(manager.current, null);
  listeners.pointerdown();
  listeners.keydown();
  assert.equal(manager.tracks.menu.plays, 1);
});

test('un fallo pendiente de una pista anterior no afecta a la pista actual', async function(){
  const { MusicManager, messages } = setup();
  const manager = new MusicManager(settings());
  manager.setMuted(false);
  manager.tracks.menu.failure = { name: 'NotAllowedError' };
  manager.play('menu');
  manager.play('game');
  await Promise.resolve();
  assert.equal(manager.tracks.game.paused, false);
  assert.equal(messages.length, 0);
});

test('Game Over y EndGame detienen los FX activos sin alterar la música', function(){
  const { MusicManager, Audio } = setup();
  const music = new MusicManager(settings());
  music.setMuted(false);
  const fx = createFXManager(Audio, music);
  function Game(){}
  const menu = { show: function(){ music.play('menu'); }, hide: function(){} };
  const window = {
    Game, MusicManager: music, FXManager: fx,
    MenuManager: {
      get: function(){ return menu; },
      hideAll: function(){},
      goToMenu: function(){ menu.show(); }
    }
  };
  const context = vm.createContext({
    window, performance: { now: function(){ return 0; } },
    CheckpointCharacteristic: { startNewGame: function(){} },
    console
  });
  for(const name of ['GameLifecycle', 'GameEffects']){
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8'), context);
  }
  const game = Object.assign(new Game(), {
    started: false, gameOver: false, paused: false, entities: [],
    level: { name: 'room' },
    levelManager: { getLevel: function(){ return null; }, unloadAllLevels: function(){} },
    cameraManager: { controls: {} },
    mainMenu: menu, pauseMenu: menu, gameOverMenu: menu,
    _setNavigationEnabled: function(){}, _scheduleTick: function(){},
    _showRunStats: function(){}, resetLevel: function(){}, loadLevel: function(){}
  });
  menu.show();
  game.start();
  assert.equal(music.current, music.tracks.game);
  game.pauseGame();
  assert.equal(music.current, music.tracks.menu);
  game.resumeGame();
  assert.equal(music.current, music.tracks.game);
  const gameOverFx = [fx.play('walking', true), fx.play('jumping', true)];
  game._finishLifeLoss({ isAlive: function(){ return false; } });
  assert.equal(music.current, music.tracks.menu);
  assert.ok(gameOverFx.every(function(audio){ return audio.paused; }));
  assert.equal(fx.active.size, 0);
  game.restartGame();
  assert.equal(music.current, music.tracks.game);
  const endGameFx = fx.play('walking', true);
  game.goToMenu('EndGame');
  assert.equal(music.current, music.tracks.menu);
  assert.equal(endGameFx.paused, true);
  assert.equal(fx.active.size, 0);
  game.goToMainMenu();
  assert.equal(music.current, music.tracks.menu);
});

for(const filename of ['hud.json', 'hud.mobile.json']){
  test('el botón de ' + filename + ' silencia ambas pistas y conserva sus volúmenes', async function(){
    const { MusicManager } = setup();
    const music = new MusicManager(settings());
    const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', 'hud.json'), 'utf8'));
    config.backgroundColor = 'rgba(20, 40, 60, 0.4)';
    config.activeBackgroundColor = 'rgba(200, 150, 10, 0.7)';
    config.borderColor = '#123456';
    const layout = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', filename), 'utf8'));
    const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'hud', 'Hud.js'), 'utf8')
      .replace("import { resolveDeviceConfig } from '../ui/DeviceConfig.js';", '')
      .replace('export class Hud', 'class Hud');
    function createElement(tagName){
      return {
        tagName, style: {}, attributes: {}, children: [], events: {},
        setAttribute: function(name, value){ this.attributes[name] = value; },
        addEventListener: function(name, handler){ this.events[name] = handler; },
        appendChild: function(child){ this.children.push(child); },
        classList: { toggle: function(){} }
      };
    }
    const Hud = vm.runInNewContext(source + '\nHud', {
      resolveDeviceConfig: function(value){ return value; }, URL,
      window: { location: { href: 'http://localhost/index.html' } },
      document: { createElement, body: { appendChild: function(){} } },
      fetch: async function(url){ return { ok: true, json: async function(){ return url.endsWith('hud.mobile.json') ? layout : config; } }; }
    });
    const hud = await new Hud('./Hud/hud.json', music, filename === 'hud.mobile.json' ? './Hud/hud.mobile.json' : null).load();
    const button = hud.elements.find(function(item){ return item.element.id === 'hud-sound'; }).element;
    const frame = hud.element.children.find(function(child){ return child.children[0] === button; });
    const icon = button.children[0];
    assert.equal(hud.element.children.length, layout.elements.length);
    for(const item of hud.element.children){
      assert.equal(item.style.backgroundColor, config.backgroundColor);
      assert.equal(item.style.borderColor, config.borderColor);
    }
    const boots = hud.elements.find(function(item){ return item.element.id === 'hud-batboots'; });
    const bag = hud.elements.find(function(item){ return item.element.id === 'hud-batbag'; });
    hud.setImageState('hud-batboots', true);
    assert.equal(boots.frame.style.backgroundColor, config.activeBackgroundColor);
    assert.equal(bag.frame.style.backgroundColor, config.backgroundColor);
    hud.setImageState('hud-batboots', false);
    assert.equal(boots.frame.style.backgroundColor, config.backgroundColor);
    hud.updatePowerUps([{ entry: { hudId: 'hud-batboots' }, fixed: true }]);
    assert.equal(boots.frame.style.backgroundColor, config.activeBackgroundColor);
    hud.updatePowerUps([]);
    assert.equal(boots.frame.style.backgroundColor, config.backgroundColor);
    assert.equal(frame.style.width, layout.elements[0].width);
    const textFrame = hud.element.children.find(function(child){ return child.children[0].id === 'hud-lives'; });
    const textConfig = layout.elements.find(function(item){ return item.id === 'hud-lives'; });
    assert.equal(textFrame.style.fontSize, textConfig.fontSize);
    assert.equal(textFrame.children[0].style.fontSize, textConfig.fontSize);
    assert.equal(button.tagName, 'button');
    assert.equal(button.attributes['aria-pressed'], 'false');
    assert.equal(button.attributes['aria-label'], 'Activar sonido');
    assert.equal(icon.src, 'http://localhost/Assets/Hud/sound-inactive.svg');
    music.setMuted(false);
    hud.setVisible(true);
    assert.equal(button.attributes['aria-pressed'], 'true');
    assert.equal(button.attributes['aria-label'], 'Silenciar sonido');
    assert.equal(icon.src, 'http://localhost/Assets/Hud/sound-active.svg');
    assert.equal(frame.style.left, '12px');
    assert.equal(frame.style.top, '12px');
    music.play('game');
    button.events.click();
    assert.equal(button.attributes['aria-pressed'], 'false');
    assert.equal(button.attributes['aria-label'], 'Activar sonido');
    assert.equal(icon.src, 'http://localhost/Assets/Hud/sound-inactive.svg');
    assert.equal(music.tracks.game.muted, true);
    music.play('menu');
    assert.equal(music.tracks.menu.muted, true);
    button.events.click();
    assert.equal(button.attributes['aria-pressed'], 'true');
    assert.equal(button.attributes['aria-label'], 'Silenciar sonido');
    assert.equal(icon.src, 'http://localhost/Assets/Hud/sound-active.svg');
    assert.equal(music.tracks.menu.muted, false);
    assert.equal(music.tracks.game.muted, false);
    assert.equal(music.tracks.menu.volume, 0.25);
    assert.equal(music.tracks.game.volume, 0.8);
    let stopped = 0;
    button.events.keydown({ key: 'Enter', stopPropagation: function(){ stopped++; } });
    button.events.keydown({ key: ' ', stopPropagation: function(){ stopped++; } });
    assert.equal(stopped, 2);
    delete config.backgroundColor;
    delete config.activeBackgroundColor;
    delete config.borderColor;
    const defaultHud = await new Hud('./Hud/hud.json', music, filename === 'hud.mobile.json' ? './Hud/hud.mobile.json' : null).load();
    assert.equal(defaultHud.element.children[0].style.backgroundColor, 'rgba(128, 128, 128, 0.5)');
    assert.equal(defaultHud.element.children[0].style.borderColor, '#000000');
    defaultHud.setImageState('hud-batboots', true);
    assert.equal(defaultHud.elements.find(function(item){ return item.element.id === 'hud-batboots'; }).frame.style.backgroundColor, 'rgba(255, 215, 0, 0.65)');
  });
}

test('la música no se reproduce antes de activarla ni mientras está desactivada', function(){
  const { MusicManager, listeners } = setup();
  const music = new MusicManager(settings());
  music.play('menu');
  listeners.pointerdown();
  listeners.keydown();
  assert.equal(music.tracks.menu.plays, 0);
  music.setMuted(false);
  assert.equal(music.tracks.menu.plays, 1);
  music.setMuted(true);
  assert.equal(music.tracks.menu.paused, true);
  music.play('game');
  listeners.pointerdown();
  assert.equal(music.tracks.game.plays, 0);
  music.setMuted(false);
  assert.equal(music.tracks.game.plays, 1);
});
