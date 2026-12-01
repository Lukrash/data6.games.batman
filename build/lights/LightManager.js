// Gestiona las luces de la escena a partir del array `lights` declarado en cada nivel.
(function () {
    class LightManager {
        debugVisible;
        lights;
        pointLightsEnabled;
        scene;
        constructor(scene, level) {
            this.scene = scene;
            this.lights = [];
            this.debugVisible = false;
            this.pointLightsEnabled = true;
            this.applyLevelConfig(level);
        }
        _getLevelLightConfigs(level) {
            if (level && Array.isArray(level.lights))
                return level.lights;
            return [{ type: 'ambient' }, { type: 'hemisphere' }, { type: 'directional' }];
        }
        applyLevelConfig(level) {
            for (const entry of this.lights) {
                const controller = entry.controller;
                this.scene.remove(controller.light);
                controller.light.dispose();
                for (const helper of [controller.debugCube, controller.debugSphere, controller.debugPyramid]) {
                    if (!helper)
                        continue;
                    this.scene.remove(helper);
                    helper.geometry.dispose();
                    helper.material.dispose();
                }
                if (controller.target)
                    this.scene.remove(controller.target);
            }
            this.lights = this._getLevelLightConfigs(level).map(function (config) {
                const ControllerClass = window.LightControllers && window.LightControllers[config.type];
                if (!ControllerClass) {
                    console.error('Tipo de luz no soportado: ' + config.type);
                    return null;
                }
                const controller = new ControllerClass(config);
                return {
                    config: config,
                    controller: controller,
                    configuredIntensity: config.type === 'ambient' ? controller.light.intensity : undefined
                };
            }).filter(Boolean);
            for (const entry of this.lights) {
                this.scene.add(entry.controller.light);
                if (entry.controller.debugCube)
                    this.scene.add(entry.controller.debugCube);
                if (entry.controller.debugSphere)
                    this.scene.add(entry.controller.debugSphere);
                if (entry.controller.debugPyramid)
                    this.scene.add(entry.controller.debugPyramid);
                if (entry.controller.target)
                    this.scene.add(entry.controller.target);
                if (entry.config.type === 'point')
                    entry.controller.light.visible = this.pointLightsEnabled;
                if (entry.config.type === 'ambient' && !this.pointLightsEnabled)
                    entry.controller.light.intensity = 1;
                if (entry.controller.setDebugVisible)
                    entry.controller.setDebugVisible(this.debugVisible);
            }
        }
        togglePointLights() {
            this.pointLightsEnabled = !this.pointLightsEnabled;
            for (const entry of this.lights) {
                if (entry.config.type === 'point')
                    entry.controller.light.visible = this.pointLightsEnabled;
                if (entry.config.type === 'ambient') {
                    entry.controller.light.intensity = this.pointLightsEnabled ? entry.configuredIntensity : 1;
                }
            }
            return this.pointLightsEnabled;
        }
        setDebugVisible(visible) {
            this.debugVisible = visible;
            for (const entry of this.lights)
                if (entry.controller.setDebugVisible)
                    entry.controller.setDebugVisible(visible);
        }
        getDebugText() {
            return this.lights.map(function (entry) { return entry.controller.getDebugText ? entry.controller.getDebugText() : ''; }).join('');
        }
    }
    // Lee la lista de luces del nivel, con un set por defecto si no declara ninguna.
    // Reconstruye las luces de la escena según la configuración del nivel activo.
    // Muestra u oculta los elementos visuales de depuración de las luces.
    // Texto de depuración con la posición y el color de las luces que lo soportan.
    window.LightManager = LightManager;
})();
