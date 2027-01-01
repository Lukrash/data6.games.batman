(function(){
  function ShowMenuCharacteristic(options){
    options = options || {};
    if(typeof options.menu !== 'string' || !options.menu) throw new Error('ShowMenu requiere el id de un menu');
    if(options.messageType !== undefined && (typeof options.messageType !== 'string' || !options.messageType)) throw new Error('ShowMenu requiere un messageType no vacio');
    this.menu = options.menu;
    this.messageType = options.messageType;
    this.dynamicTitle = typeof options.dynamicTitle === 'string' ? options.dynamicTitle : undefined;
    this.dynamicText = typeof options.dynamicText === 'string' ? options.dynamicText : undefined;
  }
  ShowMenuCharacteristic.isEnabled = function(value){
    return (typeof value === 'string' && value !== '') || (!!value && typeof value === 'object');
  };
  ShowMenuCharacteristic.getOptions = function(options, instance){
    const value = instance && instance.showMenu;
    if(typeof value === 'string') return Object.assign({}, options, { menu: value });
    return value && typeof value === 'object' ? Object.assign({}, options, value) : options;
  };
  ShowMenuCharacteristic.prototype.validateEntity = function(entity){
    if(!entity.collision) throw new Error('ShowMenu requiere una colision configurada');
  };
  ShowMenuCharacteristic.applyConsumed = function(game, levelName){
    if(!game._consumedShowMenus) game._consumedShowMenus = new Set();
    for(let index = 0; index < game.entities.length; index += 1){
      const entity = game.entities[index];
      if(entity.has('showMenu') && !entity.has('powerUp') && game._consumedShowMenus.has(game._powerUpKey(levelName, index))) entity.stored = true;
    }
  };
  ShowMenuCharacteristic.show = function(game, entity, index){
    const levelName = game.currentLevelName || (game.level && game.level.name);
    const key = game._powerUpKey(levelName, index);
    if(game._consumedShowMenus && game._consumedShowMenus.has(key)) return false;
    const showMenu = entity.getCharacteristic('showMenu');
    if(showMenu.messageType !== undefined && game._shownMessageTypes && game._shownMessageTypes.has(showMenu.messageType)) return false;
    const menu = window.MenuManager && window.MenuManager.get(showMenu.menu);
    if(!menu) throw new Error('Menu no encontrado para ShowMenu: ' + showMenu.menu);
    if(typeof menu.setEntityText === 'function'){
      if(showMenu.dynamicTitle !== undefined) menu.setEntityText('dynamicTitle', showMenu.dynamicTitle);
      if(showMenu.dynamicText !== undefined) menu.setEntityText('dynamicText', showMenu.dynamicText);
    }
    if(!game._consumedShowMenus) game._consumedShowMenus = new Set();
    game._consumedShowMenus.add(key);
    game.pauseGame(menu);
    if(showMenu.messageType !== undefined){
      if(!game._shownMessageTypes) game._shownMessageTypes = new Set();
      game._shownMessageTypes.add(showMenu.messageType);
    }
    const close = function(event){
      if(event.repeat) return;
      window.removeEventListener('keydown', close);
      window.removeEventListener('click', close);
      event.preventDefault();
      game.resumeGame();
    };
    window.addEventListener('keydown', close);
    window.addEventListener('click', close);
    return true;
  };
  ShowMenuCharacteristic.collect = function(game){
    const player = game.controlledEntity;
    if(!player || !player.collision || !player.has('navigation') || game.paused) return;
    const playerPosition = player.getPosition();
    const playerBounds = player.getCollisionBoundsAt(playerPosition.x, playerPosition.y, playerPosition.z);
    for(let index = 0; index < game.entities.length; index += 1){
      const entity = game.entities[index];
      if(entity === player || entity.stored || !entity.collision || !entity.has('showMenu') || entity.has('powerUp')) continue;
      const position = entity.getPosition();
      const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
      if(!CollisionCharacteristic.overlapsAny(playerBounds, bounds)) continue;
      if(!ShowMenuCharacteristic.show(game, entity, index)) continue;
      entity.stored = true;
      game.scene.remove(entity.group);
      return;
    }
  };
  window.ShowMenuCharacteristic = ShowMenuCharacteristic;
})();
