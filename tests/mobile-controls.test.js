const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

test('los botones móviles de zoom emiten W y S al pulsar y soltar', async function(){
  const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Hud', 'pad.json'), 'utf8'));
  const events = [];
  const elements = [];
  function createElement(){
    return {
      style: {},
      children: [],
      handlers: {},
      classList: { add: function(){}, remove: function(){} },
      setAttribute: function(name, value){ this[name] = value; },
      appendChild: function(child){ this.children.push(child); },
      addEventListener: function(type, handler){ this.handlers[type] = handler; },
      setPointerCapture: function(){}
    };
  }
  const window = {
    IsMobileDevice: true,
    location: { href: 'http://localhost/index.html' },
    dispatchEvent: function(event){ events.push(event); }
  };
  const context = vm.createContext({
    window,
    document: { createElement, body: { appendChild: function(element){ elements.push(element); } } },
    fetch: async function(){ return { ok: true, json: async function(){ return config; } }; },
    KeyboardEvent: function(type, options){ this.type = type; this.key = options.key; },
    URL,
    setInterval: function(){},
    console
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'MobileControls.js'), 'utf8'), context);
  await new Promise(setImmediate);
  const buttons = elements[0].children;
  for(const [id, key, image] of [
    ['pad-zoom-in', 'w', 'button-plus.svg'],
    ['pad-zoom-out', 's', 'button-minus.svg']
  ]){
    const button = buttons.find(function(element){ return element.id === id; });
    assert.ok(button);
    assert.ok(button.children[0].src.endsWith('/Assets/Pad/' + image));
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'Assets', 'Pad', image)));
    const pointer = { pointerId: 1, preventDefault: function(){} };
    button.handlers.pointerdown(pointer);
    button.handlers.pointerup(pointer);
    assert.deepEqual(events.splice(0).map(function(event){ return [event.type, event.key]; }), [
      ['keydown', key], ['keyup', key]
    ]);
  }
});
