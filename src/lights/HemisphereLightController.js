// Controlador de la luz hemisférica: simula el contraste entre cielo y suelo.
(function(){
  function HemisphereLightController(skyColor, groundColor, intensity){
    this.light = new THREE.HemisphereLight(
      skyColor !== undefined ? skyColor : 0xffffff,
      groundColor !== undefined ? groundColor : 0x667085,
      intensity !== undefined ? intensity : 0.45
    );
  }
  window.HemisphereLightController = HemisphereLightController;
})();
