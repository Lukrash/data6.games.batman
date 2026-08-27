// Fabrica de entidades disponibles en el juego.
(function(){
  function EntityFactory(definitions){ this.definitions = definitions || {}; }
  EntityFactory.prototype.create = function(instance){
    const definition = this.definitions[instance.type];
    if(!definition) throw new Error('Entidad no definida: ' + instance.type);
    return new Entity(definition, instance);
  };
  window.EntityFactory = EntityFactory;
})();
