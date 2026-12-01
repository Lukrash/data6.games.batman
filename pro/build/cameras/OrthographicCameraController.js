// Controlador de la cámara ortográfica (vista isométrica): gestiona el frustum según el tamaño configurado.
(function () {
    class OrthographicCameraController {
        camera;
        size;
        constructor(aspect, size) {
            this.size = size;
            this.camera = new THREE.OrthographicCamera(-size * aspect, size * aspect, size, -size, 0.1, 1000);
        }
        updateFrustum(aspect) {
            this.camera.left = -this.size * aspect;
            this.camera.right = this.size * aspect;
            this.camera.top = this.size;
            this.camera.bottom = -this.size;
            this.camera.updateProjectionMatrix();
        }
        setSize(size, aspect) {
            this.size = size;
            this.updateFrustum(aspect);
        }
        zoom(direction, aspect) {
            this.setSize(Math.max(4, Math.min(30, this.size + direction)), aspect);
            return this.size;
        }
    }
    // Recalcula el frustum a partir del tamaño y el aspecto actuales.
    // Cambia el tamaño del frustum y lo aplica de inmediato.
    // Acerca o aleja la cámara ajustando el tamaño del frustum dentro de los límites permitidos.
    window.OrthographicCameraController = OrthographicCameraController;
})();
