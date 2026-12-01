// Controlador de la cámara con perspectiva: gestiona la distancia física respecto al objetivo enfocado.
(function () {
    class PerspectiveCameraController {
        camera;
        distance;
        constructor(aspect, distance) {
            this.distance = distance;
            this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
        }
        onResize(aspect) {
            this.camera.aspect = aspect;
            this.camera.updateProjectionMatrix();
        }
        applyDistance(target, offsetDirection) {
            const offset = offsetDirection.clone();
            if (offset.lengthSq() === 0)
                offset.set(1, 1, 1);
            offset.setLength(this.distance);
            this.camera.position.copy(target).add(offset);
            this.camera.lookAt(target);
        }
        zoom(direction, target) {
            this.distance = Math.max(4, Math.min(60, this.distance + direction * 2));
            this.applyDistance(target, this.camera.position.clone().sub(target));
            return this.distance;
        }
    }
    // Actualiza el aspecto tras un cambio de tamaño de ventana.
    // Coloca la cámara a la distancia configurada del objetivo, conservando la dirección indicada.
    // Acerca o aleja la cámara ajustando la distancia física dentro de los límites permitidos.
    window.PerspectiveCameraController = PerspectiveCameraController;
})();
