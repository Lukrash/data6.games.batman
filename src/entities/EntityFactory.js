// Fabrica de entidades disponibles en el juego.
(function(){
  function EntityFactory(definitions, game){
    this.definitions = definitions || {};
    this.game = game || null;
  }
  EntityFactory.prototype.create = function(instance){
    const definition = this.definitions[instance.type];
    if(!definition) throw new Error('Entidad no definida: ' + instance.type);
    const entity = new Entity(definition, instance);
    entity.game = this.game;
    return entity;
  };
  window.EntityFactory = EntityFactory;
})();
