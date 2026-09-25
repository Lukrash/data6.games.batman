// Controlador de la luz ambiental: ilumina uniformemente toda la escena.
(function(){
  function AmbientLightController(color, intensity){
    this.light = new THREE.AmbientLight(color !== undefined ? color : 0xffffff, intensity !== undefined ? intensity : 0.7);
  }
  window.AmbientLightController = AmbientLightController;
})();
