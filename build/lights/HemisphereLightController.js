// Controlador de la luz hemisférica: simula el contraste entre cielo y suelo.
// Ejemplo de configuración en el nivel:
// { type: 'hemisphere', skyColor: { r: 255, g: 255, b: 255 }, groundColor: { r: 102, g: 112, b: 133 }, intensity: 0.45 }
(function () {
    class HemisphereLightController {
        light;
        constructor(config) {
            this.light = new THREE.HemisphereLight(0xffffff, 0x667085, 0.45);
            this.applyConfig(config);
        }
        applyConfig(config) {
            const options = config || {};
            if (options.skyColor)
                this.light.color.setRGB((options.skyColor.r || 0) / 255, (options.skyColor.g || 0) / 255, (options.skyColor.b || 0) / 255);
            if (options.groundColor)
                this.light.groundColor.setRGB((options.groundColor.r || 0) / 255, (options.groundColor.g || 0) / 255, (options.groundColor.b || 0) / 255);
            if (options.intensity !== undefined)
                this.light.intensity = options.intensity;
        }
    }
    // Aplica los colores de cielo/suelo y la intensidad configurados en el nivel.
    window.HemisphereLightController = HemisphereLightController;
    window.LightControllers = window.LightControllers || {};
    window.LightControllers.hemisphere = HemisphereLightController;
})();
