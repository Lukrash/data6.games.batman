// Fabrica de entidades disponibles en el juego.
(function () {
    class EntityFactory {
        definitions;
        game;
        constructor(definitions, game) {
            this.definitions = definitions || {};
            this.game = game || null;
        }
        create(instance) {
            const definition = this.definitions[instance.type];
            if (!definition)
                throw new Error('Entidad no definida: ' + instance.type);
            const entity = new Entity(definition, instance);
            entity.game = this.game;
            return entity;
        }
    }
    window.EntityFactory = EntityFactory;
})();
