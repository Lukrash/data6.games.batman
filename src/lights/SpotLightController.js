// Controlador de la luz focal (spot): ilumina un cono orientado hacia un objetivo.
// Ejemplo de configuración en el nivel:
// { type: 'spot', position: { x: 0, y: 8, z: 0 }, target: { x: 0, y: 0, z: 0 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.5, angle: 35, penumbra: 0.3, distance: 20, decay: 1 }
(function(){
  function SpotLightController(config){
    this.light = new THREE.SpotLight(0xffffff, 1.3);
    this.light.castShadow = true;
    this.target = this.light.target;
    this.debugCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshBasicMaterial({ color: this.light.color })
    );
    this.debugCube.visible = false;
    this.applyConfig(config);
  }
  // Aplica la posición, el objetivo, el color y el cono configurados en el nivel.
  SpotLightController.prototype.applyConfig = function(config){
    const options = config || {};
    if(options.position) this.light.position.set(options.position.x || 0, options.position.y || 0, options.position.z || 0);
    if(options.target) this.target.position.set(options.target.x || 0, options.target.y || 0, options.target.z || 0);
    if(options.color) this.light.color.setRGB((options.color.r || 0) / 255, (options.color.g || 0) / 255, (options.color.b || 0) / 255);
    if(options.intensity !== undefined) this.light.intensity = options.intensity;
    if(options.angle !== undefined) this.light.angle = THREE.MathUtils.degToRad(options.angle);
    if(options.penumbra !== undefined) this.light.penumbra = options.penumbra;
    if(options.distance !== undefined) this.light.distance = options.distance;
    if(options.decay !== undefined) this.light.decay = options.decay;
    this.debugCube.material.color.copy(this.light.color);
    this.debugCube.position.copy(this.light.position);
  };
  // Muestra u oculta el cubo de depuración que representa la luz.
  SpotLightController.prototype.setDebugVisible = function(visible){
    this.debugCube.visible = visible;
  };
  // Texto de depuración con la posición y el color RGB de la luz.
  SpotLightController.prototype.getDebugText = function(){
    const position = this.light.position;
    const color = this.light.color;
    const coordinates = '\nSpot: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')';
    const rgb = '\nSpot RGB: (' + Math.round(color.r * 255) + ', ' + Math.round(color.g * 255) + ', ' + Math.round(color.b * 255) + ')';
    return coordinates + rgb;
  };
  window.SpotLightController = SpotLightController;
  window.LightControllers = window.LightControllers || {};
  window.LightControllers.spot = SpotLightController;
})();
