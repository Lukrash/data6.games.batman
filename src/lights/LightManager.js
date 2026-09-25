// Gestiona las luces de la escena (ambiental, hemisférica y direccional) y su configuración por nivel.
(function(){
  if(typeof AmbientLightController === 'undefined') return console.error('AmbientLightController no encontrado para LightManager');
  if(typeof HemisphereLightController === 'undefined') return console.error('HemisphereLightController no encontrado para LightManager');
  if(typeof DirectionalLightController === 'undefined') return console.error('DirectionalLightController no encontrado para LightManager');

  function LightManager(scene, level){
    this.ambient = new AmbientLightController();
    this.hemisphere = new HemisphereLightController();
    this.directional = new DirectionalLightController();
    scene.add(this.ambient.light);
    scene.add(this.hemisphere.light);
    scene.add(this.directional.light);
    scene.add(this.directional.debugCube);
    this.applyLevelConfig(level);
  }
  // Aplica la configuración de luz del nivel activo a la luz direccional.
  LightManager.prototype.applyLevelConfig = function(level){
    this.directional.applyLevelConfig(level);
  };
  // Muestra u oculta los elementos visuales de depuración de las luces.
  LightManager.prototype.setDebugVisible = function(visible){
    this.directional.setDebugVisible(visible);
  };
  // Texto de depuración con la posición y el color de la luz direccional.
  LightManager.prototype.getDebugText = function(){
    return this.directional.getDebugText();
  };
  window.LightManager = LightManager;
})();
