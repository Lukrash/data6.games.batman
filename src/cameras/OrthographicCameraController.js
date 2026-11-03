// Controlador de la cámara ortográfica (vista isométrica): gestiona el frustum según el tamaño configurado.
(function(){
  function OrthographicCameraController(aspect, size){
    this.size = size;
    this.camera = new THREE.OrthographicCamera(-size * aspect, size * aspect, size, -size, 0.1, 1000);
  }
  // Recalcula el frustum a partir del tamaño y el aspecto actuales.
  OrthographicCameraController.prototype.updateFrustum = function(aspect){
    this.camera.left = -this.size * aspect;
    this.camera.right = this.size * aspect;
    this.camera.top = this.size;
    this.camera.bottom = -this.size;
    this.camera.updateProjectionMatrix();
  };
  // Cambia el tamaño del frustum y lo aplica de inmediato.
  OrthographicCameraController.prototype.setSize = function(size, aspect){
    this.size = size;
    this.updateFrustum(aspect);
  };
  // Acerca o aleja la cámara ajustando el tamaño del frustum dentro de los límites permitidos.
  OrthographicCameraController.prototype.zoom = function(direction, aspect){
    this.setSize(Math.max(4, Math.min(30, this.size + direction)), aspect);
    return this.size;
  };
  window.OrthographicCameraController = OrthographicCameraController;
})();
