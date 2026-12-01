// Controlador de la luz puntual (point): emite luz en todas direcciones desde un punto.
// Ejemplo de configuración en el nivel:
// { type: 'point', position: { x: 0, y: 5, z: 0 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.2, distance: 15, decay: 1 }
(function () {
    class PointLightController {
        debugSphere;
        light;
        constructor(config) {
            this.light = new THREE.PointLight(0xffffff, 1.3);
            this.light.castShadow = true;
            this.debugSphere = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: this.light.color }));
            this.debugSphere.visible = false;
            this.applyConfig(config);
        }
        applyConfig(config) {
            const options = config || {};
            if (options.position)
                this.light.position.set(options.position.x || 0, options.position.y || 0, options.position.z || 0);
            if (options.color)
                this.light.color.setRGB((options.color.r || 0) / 255, (options.color.g || 0) / 255, (options.color.b || 0) / 255);
            if (options.intensity !== undefined)
                this.light.intensity = options.intensity;
            if (options.distance !== undefined)
                this.light.distance = options.distance;
            if (options.decay !== undefined)
                this.light.decay = options.decay;
            this.debugSphere.material.color.copy(this.light.color);
            this.debugSphere.position.copy(this.light.position);
        }
        setDebugVisible(visible) {
            this.debugSphere.visible = visible;
        }
        getDebugText() {
            const position = this.light.position;
            const color = this.light.color;
            const coordinates = '\nPoint: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')';
            const rgb = '\nPoint RGB: (' + Math.round(color.r * 255) + ', ' + Math.round(color.g * 255) + ', ' + Math.round(color.b * 255) + ')';
            return coordinates + rgb;
        }
    }
    // Aplica la posición, el color y el alcance configurados en el nivel.
    // Muestra u oculta la esfera de depuración que representa la luz.
    // Texto de depuración con la posición y el color RGB de la luz.
    window.PointLightController = PointLightController;
    window.LightControllers = window.LightControllers || {};
    window.LightControllers.point = PointLightController;
})();
