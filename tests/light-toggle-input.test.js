const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

test('L conmuta las luces point en cualquier estado y solo una vez por pulsación', function(){
  const handlers = {};
  function Game(){}
  const window = {
    Game,
    addEventListener: function(type, handler){ handlers[type] = handler; }
  };
  const context = vm.createContext({ window });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'GameInput.js'), 'utf8'), context);

  let calls = 0;
  const game = Object.assign(new Game(), {
    lightManager: { togglePointLights: function(){ calls += 1; } },
    started: false,
    gameOver: true
  });
  game._registerInputHandlers();

  handlers.keydown({ key:'l', repeat:false });
  handlers.keydown({ key:'L', repeat:true });
  game.started = true;
  game.gameOver = false;
  handlers.keydown({ key:'L', repeat:false });

  assert.equal(calls, 2);
});
