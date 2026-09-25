// Controlador de la luz direccional: aplica la posición y el color configurados por el nivel y su cubo de depuración.
(function(){
  function DirectionalLightController(color, intensity){
    this.light = new THREE.DirectionalLight(color !== undefined ? color : 0xffffff, intensity !== undefined ? intensity : 1.3);
    this.light.castShadow = true;
    this.debugCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshBasicMaterial({ color: this.light.color })
    );
    this.debugCube.visible = false;
  }
  // Aplica la posición y el color de la luz según la configuración del nivel activo.
  DirectionalLightController.prototype.applyLevelConfig = function(level){
    const position = level && level.lightPosition;
    const color = level && level.lightColor;
    if(position) this.light.position.set(position.x || 0, position.y || 0, position.z || 0);
    if(color) this.light.color.setRGB((color.r || 0) / 255, (color.g || 0) / 255, (color.b || 0) / 255);
    else this.light.color.set(0xffffff);
    this.debugCube.material.color.copy(this.light.color);
    this.debugCube.position.copy(this.light.position);
  };
  // Muestra u oculta el cubo de depuración que representa la luz.
  DirectionalLightController.prototype.setDebugVisible = function(visible){
    this.debugCube.visible = visible;
  };
  // Texto de depuración con la posición y el color RGB de la luz.
  DirectionalLightController.prototype.getDebugText = function(){
    const position = this.light.position;
    const color = this.light.color;
    const coordinates = '\nLight: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')';
    const rgb = '\nLight RGB: (' + Math.round(color.r * 255) + ', ' + Math.round(color.g * 255) + ', ' + Math.round(color.b * 255) + ')';
    return coordinates + rgb;
  };
  window.DirectionalLightController = DirectionalLightController;
})();
