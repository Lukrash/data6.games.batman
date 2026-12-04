const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function setup(){
  function Game(){}
  const handlers = {};
  const menus = {};
  for(const name of ['MainMenu', 'GameOver', 'PauseMenu']){
    menus[name] = {
      actions: {},
      setAction: function(key, action){ this.actions[key] = action; },
      show: function(){ this.visible = true; },
      hide: function(){ this.visible = false; }
    };
  }
  const manager = {
    get: function(name){ return menus[name]; },
    setAction: function(name, action){
      for(const menu of Object.values(menus)) menu.setAction(name, action);
    },
    goToMenu: function(name){
      for(const menu of Object.values(menus)) menu.hide();
      menus[name].show();
    }
  };
  const window = {
    Game, MenuManager: manager,
    addEventListener: function(type, handler){ handlers[type] = handler; }
  };
  const context = vm.createContext({ window, performance: { now: function(){ return 5000; } } });
  for(const name of ['GameLifecycle', 'GameInput', 'GameLoop']){
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8'), context);
  }
  const game = Object.assign(new Game(), {
    started: true, gameOver: false, paused: false, entities: [],
    cameraManager: { controls: { enabled: true } },
    _setNavigationEnabled: function(enabled){ this.navigationEnabled = enabled; },
    _scheduleTick: function(){ this.scheduled = (this.scheduled || 0) + 1; },
    resetLevel: function(){ this.resets = (this.resets || 0) + 1; }
  });
  game._initializeMenus();
  game._registerInputHandlers();
  return { game, handlers, menus, manager };
}

test('Enter pausa una sola vez, detiene el bucle y continuar restaura los controles y el reloj', function(){
  const { game, handlers, menus } = setup();
  let prevented = 0;
  const enter = { key: 'Enter', preventDefault: function(){ prevented++; } };
  handlers.keydown(enter);
  assert.equal(game.paused, true);
  assert.equal(menus.PauseMenu.visible, true);
  assert.equal(game.navigationEnabled, false);
  assert.equal(game.cameraManager.controls.enabled, false);
  assert.equal(prevented, 1);
  handlers.keydown({ key: ' ', preventDefault: function(){ throw new Error('entrada procesada durante la pausa'); } });
  game._tick(1000);
  assert.equal(game.scheduled, 1);
  menus.PauseMenu.actions.resumeGame();
  assert.equal(game.paused, false);
  assert.equal(menus.PauseMenu.visible, false);
  assert.equal(game.navigationEnabled, true);
  assert.equal(game.cameraManager.controls.enabled, true);
  assert.equal(game._last, 5000);
  assert.equal(game.scheduled, 2);
});

test('Enter no pausa desde un menú ni mediante repetición; volver al principal abandona la partida', function(){
  const { game, handlers, menus } = setup();
  handlers.keydown({ key: 'Enter', repeat: true });
  handlers.keydown({ key: 'Enter', target: { closest: function(){ return {}; } } });
  assert.equal(game.paused, false);
  handlers.keydown({ key: 'Enter', preventDefault: function(){} });
  menus.PauseMenu.actions.goToMenu({ menu: 'MainMenu' });
  assert.equal(game.paused, false);
  assert.equal(game.started, false);
  assert.equal(game._exitedToMenu, true);
  assert.equal(menus.MainMenu.visible, true);
  assert.equal(menus.PauseMenu.visible, false);
  assert.equal(game.navigationEnabled, false);
  assert.equal(game.resets, 1);
});

test('salir durante el efecto de muerte cancela su consecuencia pendiente', function(){
  const { game, menus } = setup();
  let disposed = false;
  game.controlledEntity = { group: { visible: false } };
  game.smoke = { dispose: function(){ disposed = true; } };
  game.dying = true;
  game._smokeCallback = function(){ throw new Error('callback obsoleto'); };
  game.pauseGame();
  menus.PauseMenu.actions.goToMenu({ menu: 'MainMenu' });
  assert.equal(disposed, true);
  assert.equal(game.dying, false);
  assert.equal(game.controlledEntity.group.visible, true);
  assert.equal(game._smokeCallback, null);
});
