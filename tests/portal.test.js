const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const collision = {
  overlapsAny: function(){ return true; },
  overlaps2d: function(first, second){
    return first.minX < second.maxX && first.maxX > second.minX
      && first.minZ < second.maxZ && first.maxZ > second.minZ;
  }
};
const context = vm.createContext({
  window:{ CollisionCharacteristic:collision },
  CollisionCharacteristic:collision
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Portal.js'), 'utf8'), context);
const PortalCharacteristic = context.window.PortalCharacteristic;
context.PortalCharacteristic = PortalCharacteristic;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'build', 'entities', 'characteristics', 'Gravity.js'), 'utf8'), context);
const GravityCharacteristic = context.window.GravityCharacteristic;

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

test('un destino floor conserva X/Z de la colisión y usa Y configurada', function(){
  const portalCharacteristic = new PortalCharacteristic({ level:'Target', floor:2.75 });
  let loadArgs;
  const portal = {
    collision:true,
    group:{ position:{ x:8, y:4, z:-3 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return portalCharacteristic; },
    getCollisionBoundsAt:function(){ return [{}]; }
  };
  const game = {
    entities:[portal],
    levelManager:{ getLevel:function(){ return { entities:[] }; } },
    loadLevel:function(){ loadArgs = Array.from(arguments); }
  };
  const player = {
    group:{ position:{ x:1, y:4, z:2 } },
    has:function(name){ return name === 'navigation'; }
  };

  assert.equal(PortalCharacteristic.checkEntry(game, player, [{}], {
    position:{ x:1.25, y:4, z:2.5 }
  }), true);
  assert.deepEqual(JSON.parse(JSON.stringify(loadArgs)), [
    'Target',
    { x:1.25, y:2.75, z:2.5 },
    { x:0, z:0 },
    { keepLives:true }
  ]);
});

test('las entradas verticales conservan X/Z y quedan fuera del portal destino', function(){
  const destination = {
    entities: [{
      type:'Portal',
      name:'Portal_Superior',
      x:100,
      y:3,
      z:-100,
      width:4,
      depth:4,
      height:0.25
    }]
  };
  const bounds = [{ minX:0.5, maxX:1.35, minY:5, maxY:6.95, minZ:-2, maxZ:-1.15 }];

  const fromBelow = PortalCharacteristic._getArrival(destination, 'Portal_Superior', bounds, {
    axis:'y',
    direction:1,
    position:{ x:0.925, y:5, z:-1.575 }
  });
  assert.deepEqual(
    JSON.parse(JSON.stringify({ x:fromBelow.position.x, z:fromBelow.position.z })),
    { x:0.925, z:-1.575 }
  );
  assert.ok(Math.abs(fromBelow.position.y - 1) < 1e-9);

  const fromAbove = PortalCharacteristic._getArrival(destination, 'Portal_Superior', bounds, {
    axis:'y',
    direction:-1,
    position:{ x:0.925, y:5, z:-1.575 }
  });
  assert.deepEqual(
    JSON.parse(JSON.stringify({ x:fromAbove.position.x, z:fromAbove.position.z })),
    { x:0.925, z:-1.575 }
  );
  assert.ok(Math.abs(fromAbove.position.y - 3.3) < 1e-9);
});

test('detecta el cruce vertical y carga el nivel indicado', function(){
  const destination = {
    entities: [{
      type:'Portal',
      name:'Portal_Superior',
      x:0,
      y:2,
      z:0,
      width:4,
      depth:4,
      height:0.25
    }]
  };
  const portalCharacteristic = new PortalCharacteristic({ level:'Target', door:'Portal_Superior' });
  let loadArgs;
  const portal = {
    collision:true,
    group:{ position:{ x:0, y:4, z:0 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return portalCharacteristic; },
    getCollisionBoundsAt:function(){
      return [{ minX:-2, maxX:2, minY:4, maxY:4.25, minZ:-2, maxZ:2 }];
    }
  };
  const game = {
    entities:[portal],
    levelManager:{ getLevel:function(){ return destination; } },
    loadLevel:function(){ loadArgs = Array.from(arguments); }
  };
  const player = { has:function(name){ return name === 'navigation'; } };
  const previousBounds = [{ minX:-0.4, maxX:0.4, minY:1.9, maxY:3.85, minZ:-0.4, maxZ:0.4 }];
  const nextBounds = [{ minX:-0.4, maxX:0.4, minY:2.1, maxY:4.05, minZ:-0.4, maxZ:0.4 }];

  assert.equal(PortalCharacteristic.checkEntry(game, player, nextBounds, {
    axis:'y',
    direction:1,
    position:{ x:0, y:2.1, z:0 },
    previousBounds:previousBounds
  }), true);
  assert.equal(loadArgs[0], 'Target');
  assert.deepEqual(JSON.parse(JSON.stringify({ x:loadArgs[1].x, z:loadArgs[1].z })), { x:0, z:0 });
  assert.ok(Math.abs(loadArgs[1].y) < 1e-9);
  assert.deepEqual(JSON.parse(JSON.stringify(loadArgs[2])), { x:0, z:0 });
  assert.deepEqual(JSON.parse(JSON.stringify(loadArgs[3])), { keepLives:true });
});

test('la gravedad comprueba los portales al subir o caer', function(){
  const destination = {
    entities: [{
      type:'Portal',
      name:'Portal_Superior',
      x:0,
      y:2,
      z:0,
      width:4,
      depth:4,
      height:0.25
    }]
  };
  const portalCharacteristic = new PortalCharacteristic({ level:'Target', door:'Portal_Superior' });
  let loadedLevel;
  const portal = {
    collision:true,
    group:{ position:{ x:0, y:4, z:0 } },
    has:function(name){ return name === 'portal'; },
    getCharacteristic:function(){ return portalCharacteristic; },
    getCollisionBoundsAt:function(){
      return [{ minX:-2, maxX:2, minY:4, maxY:4.25, minZ:-2, maxZ:2 }];
    }
  };
  const gravity = new GravityCharacteristic({ acceleration:18 });
  const player = {
    alive:true,
    collision:true,
    stored:false,
    velocityY:5,
    group:{ position:{ x:0, y:1.9, z:0 } },
    has:function(name){ return name === 'navigation' || name === 'gravity'; },
    getCharacteristic:function(){ return gravity; },
    getCollisionBoundsAt:function(x,y,z){
      return [{ minX:x - 0.4, maxX:x + 0.4, minY:y, maxY:y + 1.95, minZ:z - 0.4, maxZ:z + 0.4 }];
    }
  };
  const game = {
    entities:[player, portal],
    levelManager:{ getLevel:function(){ return destination; } },
    loadLevel:function(level){ loadedLevel = level; }
  };

  GravityCharacteristic.updateAll(game, 0.05);
  assert.equal(loadedLevel, 'Target');
});

test('los destinos de nivel usan door o floor y resuelven portales existentes', function(){
  const levelsContext = vm.createContext({ window:{} });
  const levelsDirectory = path.join(__dirname, '..', 'Levels');
  for(const file of fs.readdirSync(levelsDirectory).filter(function(name){ return name.endsWith('.js'); })){
    vm.runInContext(fs.readFileSync(path.join(levelsDirectory, file), 'utf8'), levelsContext, { filename:file });
  }
  const levels = levelsContext.window.Levels;
  const missingLevels = new Set();
  for(const level of Object.values(levels)){
    for(const source of level.entities.filter(function(entity){ return entity.type === 'Portal' && entity.portal && entity.portal.level; })){
      assert.equal(Object.keys(source.portal).sort().includes('level'), true, source.name);
      const destinationLevel = levels[source.portal.level];
      if(!destinationLevel){
        missingLevels.add(source.portal.level);
        continue;
      }
      if(source.portal.door){
        assert.ok(destinationLevel.entities.some(function(entity){
          return entity.type === 'Portal' && entity.name === source.portal.door;
        }), source.name + ' -> ' + source.portal.level + '/' + source.portal.door);
      } else if(source.portal.floor !== undefined){
        assert.equal(Number.isFinite(source.portal.floor), true, source.name);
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
