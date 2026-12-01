// Controlador de la luz ambiental: ilumina uniformemente toda la escena.
// Ejemplo de configuración en el nivel:
// { type: 'ambient', color: { r: 255, g: 255, b: 255 }, intensity: 0.7 }
(function () {
    class AmbientLightController {
        light;
        constructor(config) {
            this.light = new THREE.AmbientLight(0xffffff, 0.7);
            this.applyConfig(config);
        }
        applyConfig(config) {
            const options = config || {};
            if (options.color)
                this.light.color.setRGB((options.color.r || 0) / 255, (options.color.g || 0) / 255, (options.color.b || 0) / 255);
            if (options.intensity !== undefined)
                this.light.intensity = options.intensity;
        }
    }
    // Aplica el color y la intensidad configurados en el nivel.
    window.AmbientLightController = AmbientLightController;
    window.LightControllers = window.LightControllers || {};
    window.LightControllers.ambient = AmbientLightController;
})();
