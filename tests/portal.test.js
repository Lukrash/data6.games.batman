const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const collision = { overlapsAny: function(){ return true; } };
const context = vm.createContext({
  window:{ CollisionCharacteristic:collision },
  CollisionCharacteristic:collision
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'entities', 'characteristics', 'Portal.js'), 'utf8'), context);
const PortalCharacteristic = context.window.PortalCharacteristic;

test('el portal calcula la llegada en el interior y la orientación según la puerta destino', function(){
  for(const [side, target, expected] of [
    ['Oeste', { x:-2.5, y:1.5, z:0.5, width:0.25, depth:1 }, { x:-1.9, y:1.5, z:0.5, direction:{ x:1, z:0 } }],
    ['Este', { x:2.5, y:1.5, z:0.5, width:0.25, depth:1 }, { x:1.9, y:1.5, z:0.5, direction:{ x:-1, z:0 } }],
    ['Norte', { x:0.5, y:1.5, z:-2.5, width:1, depth:0.25 }, { x:0.5, y:1.5, z:-1.9, direction:{ x:0, z:1 } }],
    ['Sur', { x:0.5, y:1.5, z:2.5, width:1, depth:0.25 }, { x:0.5, y:1.5, z:1.9, direction:{ x:0, z:-1 } }]
  ]){
    const bounds = [{ minX:-0.425, maxX:0.425, minZ:-0.425, maxZ:0.425 }];
    const arrival = PortalCharacteristic._getArrival({
      entities: [{ type:'Portal', name:'Portal_' + side + '_X0_Z0', ...target }]
    }, 'Portal_' + side + '_X0_Z0', bounds);
    assert.deepEqual(JSON.parse(JSON.stringify(arrival.position)), { x:expected.x, y:expected.y, z:expected.z }, side);
    assert.deepEqual(JSON.parse(JSON.stringify(arrival.direction)), expected.direction, side);
  }
});

test('al entrar, resuelve level y door y carga el punto de llegada inferido', function(){
  const destination = {
    entities: [{
      type:'Portal',
      name:'Portal_Oeste_X-2.5_Z0.5',
      x:-2.5,
      y:1.5,
      z:0.5,
      width:0.25,
      depth:1
    }]
  };
  const portalCharacteristic = new PortalCharacteristic({ level:'Target', door:'Portal_Oeste_X-2.5_Z0.5' });
  let loadArgs;
  const portal = {
    collision:true,
    group:{ position:{ x:0, y:0, z:0 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return portalCharacteristic; },
    getCollisionBoundsAt:function(){ return [{}]; }
  };
  const game = {
    entities:[portal],
    levelManager:{ getLevel:function(level){ return level === 'Target' ? destination : null; } },
    loadLevel:function(){ loadArgs = Array.from(arguments); }
  };
  const player = { has:function(name){ return name === 'navigation'; } };
  const bounds = [{ minX:-0.425, maxX:0.425, minZ:-0.425, maxZ:0.425 }];

  assert.equal(PortalCharacteristic.checkEntry(game, player, bounds), true);
  assert.deepEqual(JSON.parse(JSON.stringify(loadArgs)), [
    'Target',
    { x:-1.9, y:1.5, z:0.5 },
    { x:1, z:0 },
    { keepLives:true }
  ]);
});

test('un portal sin door conserva X/Z, usa coordY y mantiene la dirección al entrar', function(){
  const portalCharacteristic = new PortalCharacteristic({ level:'Target', coordY:4 });
  const portal = {
    collision:true,
    group:{ position:{ x:0, y:6, z:0 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return portalCharacteristic; },
    getCollisionBoundsAt:function(){
      return [{ minX:-1, maxX:1, minY:6, maxY:6.25, minZ:-1, maxZ:1 }];
    }
  };
  let loadArgs;
  const game = {
    entities:[portal],
    levelManager:{ getLevel:function(level){ return level === 'Target' ? { entities:[] } : null; } },
    loadLevel:function(){ loadArgs = Array.from(arguments); }
  };
  const player = {
    group:{ position:{ x:0.75, y:5.75, z:-0.5 }, rotation:{ y:0 } },
    instance:{ rotation:{ y:0 } },
    has:function(name){ return name === 'navigation' || name === 'view3d'; }
  };
  const bounds = [{ minX:0.25, maxX:1.25, minY:5.75, maxY:7.25, minZ:-1, maxZ:0 }];

  assert.equal(PortalCharacteristic.checkEntry(game, player, bounds), true);
  assert.deepEqual(JSON.parse(JSON.stringify(loadArgs)), [
    'Target',
    { x:0.75, y:4, z:-0.5 },
    { x:0, z:1 },
    { keepLives:true }
  ]);
});

test('coordY conserva las coordenadas horizontales y la dirección aunque exista una puerta destino', function(){
  const arrival = PortalCharacteristic._getArrival({
    entities: [{
      type:'Portal',
      name:'Portal_Oeste_X-2.5_Z0.5',
      x:-2.5,
      y:1.5,
      z:0.5,
      width:0.25,
      depth:1
    }]
  }, 'Portal_Oeste_X-2.5_Z0.5', [
    { minX:-0.425, maxX:0.425, minZ:-0.425, maxZ:0.425 }
  ], { x:0.75, y:0, z:-0.5 }, 4, { x:0, z:-1 });

  assert.deepEqual(JSON.parse(JSON.stringify(arrival.position)), { x:0.75, y:4, z:-0.5 });
  assert.deepEqual(JSON.parse(JSON.stringify(arrival.direction)), { x:0, z:-1 });
});

test('los destinos de nivel usan solo level y door, y resuelven portales existentes', function(){
  const levelsContext = vm.createContext({ window:{} });
  const levelsDirectory = path.join(__dirname, '..', 'Levels');
  for(const file of fs.readdirSync(levelsDirectory).filter(function(name){ return name.endsWith('.js'); })){
    vm.runInContext(fs.readFileSync(path.join(levelsDirectory, file), 'utf8'), levelsContext, { filename:file });
  }
  const levels = levelsContext.window.Levels;
  const missingLevels = new Set();
  for(const level of Object.values(levels)){
    for(const source of level.entities.filter(function(entity){ return entity.type === 'Portal' && entity.portal && entity.portal.level; })){
      const allowedDestinationKeys = source.portal.door ? ['door', 'level'] : ['coordY', 'level'];
      assert.deepEqual(Object.keys(source.portal).sort(), allowedDestinationKeys, source.name);
      const destinationLevel = levels[source.portal.level];
      if(!destinationLevel){
        missingLevels.add(source.portal.level);
        continue;
      }
      if(source.portal.door){
        assert.ok(destinationLevel.entities.some(function(entity){
          return entity.type === 'Portal' && entity.name === source.portal.door;
        }), source.name + ' -> ' + source.portal.level + '/' + source.portal.door);
      }
    }
  }
  for(const [sourceLevel, sourceName, destinationLevel, destinationName] of [
    ['P01R016', 'Portal_Oeste_X-4.25_Z0.5', 'P01R008', 'Portal_Este_X4.25_Z0.5'],
    ['P01R016', 'Portal_Este_X5.25_Z0.5', 'P01R017', 'Portal_Oeste_X-3.25_Z0.5']
  ]){
    const source = levels[sourceLevel].entities.find(function(entity){ return entity.name === sourceName; });
    const destination = levels[destinationLevel].entities.find(function(entity){ return entity.name === destinationName; });
    assert.equal(source.portal.level, destinationLevel);
    assert.equal(source.portal.door, destinationName);
    assert.equal(destination.portal.level, sourceLevel);
    assert.equal(destination.portal.door, sourceName);
  }
  for(const name of missingLevels) assert.equal(name, 'P01R014');
});
