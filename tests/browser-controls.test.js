const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function setup(requestFullscreen){
  const listeners = new Map();
  const warnings = [];
  const document = {
    documentElement: { requestFullscreen },
    addEventListener: function(type, handler, options){ listeners.set(type, { handler, options }); },
    removeEventListener: function(type, handler){
      if(listeners.get(type)?.handler === handler) listeners.delete(type);
    }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'BrowserControls.js'), 'utf8'), {
    document,
    console: { warn: function(...args){ warnings.push(args); } }
  });
  return { document, listeners, warnings };
}

test('bloquea gestos, arrastre y desplazamiento sin cancelar clics ni teclas', function(){
  const { listeners } = setup();
  for(const type of ['contextmenu', 'dragstart', 'gesturestart', 'gesturechange', 'gestureend', 'touchmove']){
    let prevented = false;
    const listener = listeners.get(type);
    assert.equal(listener.options.passive, false);
    listener.handler({ cancelable: true, preventDefault: function(){ prevented = true; } });
    assert.equal(prevented, true, type);
  }
  listeners.get('touchmove').handler({ cancelable: false, preventDefault: function(){ assert.fail('evento no cancelable'); } });
  assert.equal(listeners.has('click'), false);
  assert.equal(listeners.has('keydown'), false);
});

test('solicita pantalla completa una sola vez tras un toque real', async function(){
  let requests = 0;
  const { listeners } = setup(function(){ requests++; return Promise.resolve(); });
  const handler = listeners.get('pointerup').handler;
  handler({ pointerType: 'mouse', isTrusted: true });
  handler({ pointerType: 'touch', isTrusted: false });
  assert.equal(requests, 0);
  handler({ pointerType: 'touch', isTrusted: true });
  assert.equal(requests, 1);
  assert.equal(listeners.has('pointerup'), false);
});

test('continúa si la pantalla completa no existe, ya está activa o falla', async function(){
  const unsupported = setup();
  unsupported.listeners.get('pointerup').handler({ pointerType: 'touch', isTrusted: true });
  assert.equal(unsupported.listeners.has('pointerup'), false);

  const active = setup(function(){ assert.fail('ya está en pantalla completa'); });
  active.document.fullscreenElement = {};
  active.listeners.get('pointerup').handler({ pointerType: 'touch', isTrusted: true });

  const failure = new Error('denegada');
  for(const request of [function(){ throw failure; }, function(){ return Promise.reject(failure); }]){
    const context = setup(request);
    context.listeners.get('pointerup').handler({ pointerType: 'touch', isTrusted: true });
    await new Promise(setImmediate);
    assert.equal(context.warnings.length, 1);
    assert.equal(context.warnings[0][1], failure);
  }
});
