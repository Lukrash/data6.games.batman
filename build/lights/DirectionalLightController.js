// Controlador de la luz direccional: aplica la posición y el color configurados por el nivel y su cubo de depuración.
// Ejemplo de configuración en el nivel:
// { type: 'directional', position: { x: 0, y: 20, z: 10 }, color: { r: 255, g: 220, b: 180 }, intensity: 1.3 }
(function () {
    class DirectionalLightController {
        debugCube;
        light;
        constructor(config) {
            this.light = new THREE.DirectionalLight(0xffffff, 1.3);
            this.light.castShadow = true;
            this.debugCube = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: this.light.color }));
            this.debugCube.visible = false;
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
            this.debugCube.material.color.copy(this.light.color);
            this.debugCube.position.copy(this.light.position);
        }
        setDebugVisible(visible) {
            this.debugCube.visible = visible;
        }
        getDebugText() {
            const position = this.light.position;
            const color = this.light.color;
            const coordinates = '\nLight: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')';
            const rgb = '\nLight RGB: (' + Math.round(color.r * 255) + ', ' + Math.round(color.g * 255) + ', ' + Math.round(color.b * 255) + ')';
            return coordinates + rgb;
        }
    }
    // Aplica la posición, el color y la intensidad configurados en el nivel.
    // Muestra u oculta el cubo de depuración que representa la luz.
    // Texto de depuración con la posición y el color RGB de la luz.
    window.DirectionalLightController = DirectionalLightController;
    window.LightControllers = window.LightControllers || {};
    window.LightControllers.directional = DirectionalLightController;
})();
