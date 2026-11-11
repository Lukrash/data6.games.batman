const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const values = new Map();
const document = {};
Object.defineProperty(document, 'cookie', {
  get: function(){ return Array.from(values, function(entry){ return entry[0] + '=' + entry[1]; }).join('; '); },
  set: function(cookie){
    const parts = cookie.split(';');
    const separator = parts[0].indexOf('=');
    const name = parts[0].slice(0, separator);
    const value = parts[0].slice(separator + 1);
    if(parts.some(function(part){ return part.trim() === 'Max-Age=0'; })) values.delete(name);
    else values.set(name, value);
  }
});
const context = vm.createContext({ window: {}, document });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'Helper.js'), 'utf8'), context);

test('Helper guarda, recupera y elimina valores JSON de cookies', function(){
  context.window.Helper.saveCookie('checkpoint', { level: 'P01R010', lives: 2 });
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.Helper.getCookie('checkpoint'))), {
    level: 'P01R010',
    lives: 2
  });
  context.window.Helper.deleteCookie('checkpoint');
  assert.equal(context.window.Helper.getCookie('checkpoint'), null);
});

test('Helper informa cookies malformadas', function(){
  values.set('broken', '%');
  assert.throws(function(){ context.window.Helper.getCookie('broken'); }, /No se pudo recuperar la cookie/);
});
