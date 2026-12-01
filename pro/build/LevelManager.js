// Gestiona la carga, precarga, reinicio y descarga de niveles.
(function () {
    class LevelManager {
        entryPoint;
        game;
        originLevelName;
        preloadedLevels;
        constructor(game) {
            this.game = game;
            this.preloadedLevels = new Map();
            this.originLevelName = null;
            this.entryPoint = null;
        }
        getLevel(name) {
            return (window.Levels && window.Levels[name]) || window[name];
        }
        initialize() {
            const game = this.game;
            const definitions = Array.isArray(game.level.entities) ? game.level.entities : [];
            game.entities = definitions.map(function (definition) { return game.entityFactory.create(definition); });
            game.controlledEntity = game.entities.find(function (entity) { return entity.has('navigation') && entity.has('movement'); });
            game.navigationEntity = game.entities.find(function (entity) { return entity.has('navigation'); });
            for (const entity of game.entities)
                game.scene.add(entity.group);
        }
        loadLevel(levelName, position, direction, options) {
            const game = this.game;
            const manager = this;
            const nextLevel = manager.getLevel(levelName);
            if (!nextLevel)
                throw new Error('Nivel no encontrado: ' + levelName);
            if (game.levelLoading)
                return;
            if (options && options.keepLives && game._commitPendingEquipment)
                game._commitPendingEquipment();
            const previousLife = game.controlledEntity && game.controlledEntity.getCharacteristic('life');
            const previousLives = previousLife ? previousLife.currentLives : null;
            const previousControlled = game.controlledEntity;
            manager.entryPoint = position ? { position: position, direction: direction } : null;
            game.levelTransitioned = true;
            game.levelLoading = true;
            game._doorBounceContact = null;
            if (game.loadingOverlay)
                game.loadingOverlay.hidden = false;
            game.staticGeometryBatch.clear();
            for (const entity of game.entities)
                game.scene.remove(entity.group);
            game.debugger.clearLevel();
            const previousName = game.currentLevelName || (game.level && game.level.name);
            game.level = nextLevel;
            game.cameraManager.applyLevelDistances(game.level);
            game.lightManager.applyLevelConfig(game.level);
            game.onResize();
            const definitions = Array.isArray(nextLevel.entities) ? nextLevel.entities : [];
            const self = game;
            if (previousName && game.entities && game.entities.length) {
                for (const entity of game.entities) {
                    entity.reset();
                    entity.stored = false;
                    const carry = entity.getCharacteristic('carry');
                    if (carry)
                        carry.storedEntities.length = 0;
                }
                manager.preloadedLevels.set(previousName, game.entities);
            }
            manager.originLevelName = previousName;
            game.currentLevelName = levelName;
            const preloaded = manager.preloadedLevels.get(levelName);
            if (preloaded)
                manager.preloadedLevels.delete(levelName);
            game.entities = preloaded || definitions.map(function (definition) { return self.entityFactory.create(definition); });
            game.controlledEntity = game.entities.find(function (entity) { return entity.has('navigation') && entity.has('movement'); });
            game.navigationEntity = game.entities.find(function (entity) { return entity.has('navigation'); });
            if (options && options.keepLives && previousControlled && previousControlled !== game.controlledEntity && previousControlled.transferPowerUpsTo) {
                previousControlled.transferPowerUpsTo(game.controlledEntity);
            }
            game._applyConsumedPowerUps(levelName);
            const newLife = game.controlledEntity && game.controlledEntity.getCharacteristic('life');
            if (options && options.keepLives && newLife && previousLives !== null)
                newLife.currentLives = previousLives;
            manager.placeAtEntryPoint();
            for (const entity of game.entities) {
                if (!entity.stored)
                    game.scene.add(entity.group);
            }
            game.debugger.initializeLevel();
            game._setNavigationEnabled(game.started && !game.gameOver);
            const entitiesReady = game.entities.map(function (entity) { return entity.ready; });
            Promise.all(entitiesReady).then(function () {
                self.staticGeometryBatch.build(self.entities);
                self.levelLoading = false;
                self.levelTransitioned = false;
                if (self.loadingOverlay)
                    self.loadingOverlay.hidden = true;
                manager.preloadLinkedLevels();
            }).catch(function (error) {
                console.error('Error cargando el nivel', error);
                self.levelLoading = false;
                self.levelTransitioned = false;
                if (self.loadingOverlay)
                    self.loadingOverlay.hidden = true;
            });
        }
        preloadLinkedLevels() {
            const game = this.game;
            const manager = this;
            const self = game;
            const names = new Set();
            for (const entity of game.entities) {
                if (!entity.has('portal'))
                    continue;
                const destination = entity.getCharacteristic('portal').getDestination();
                if (destination && destination.level)
                    names.add(destination.level);
            }
            names.forEach(function (name) {
                if (manager.preloadedLevels.has(name))
                    return;
                const level = manager.getLevel(name);
                if (!level)
                    return;
                const definitions = Array.isArray(level.entities) ? level.entities : [];
                manager.preloadedLevels.set(name, definitions.map(function (definition) { return self.entityFactory.create(definition); }));
            });
            for (const name of Array.from(manager.preloadedLevels.keys())) {
                if (!names.has(name) && name !== manager.originLevelName) {
                    for (const entity of manager.preloadedLevels.get(name))
                        manager.disposeEntity(entity);
                    manager.preloadedLevels.delete(name);
                }
            }
        }
        disposeEntity(entity) {
            Promise.resolve(entity.ready).catch(function () { }).then(function () {
                if (entity.has('animation'))
                    entity.getCharacteristic('animation').dispose();
                LevelManager.disposeObject(entity.group);
            });
        }
        placeAtEntryPoint() {
            const game = this.game;
            const entry = this.entryPoint;
            const entity = game.navigationEntity;
            if (!entry || !entity)
                return;
            entity.setPosition(entry.position.x || 0, entry.position.z || 0, entry.position.y || 0);
            const direction = entry.direction;
            if (!direction)
                return;
            const directionX = Number(direction.x) || 0;
            const directionZ = Number(direction.z) || 0;
            if (directionX === 0 && directionZ === 0)
                return;
            const rotation = entity.instance.rotation || {};
            const modelRotationY = entity.has('view3d') ? THREE.MathUtils.degToRad(Number(rotation.y) || 0) : 0;
            entity.group.rotation.y = Math.atan2(directionX, directionZ) - modelRotationY;
        }
        unloadAllLevels() {
            const game = this.game;
            game.staticGeometryBatch.clear();
            for (const entity of game.entities) {
                game.scene.remove(entity.group);
                this.disposeEntity(entity);
            }
            for (const entities of this.preloadedLevels.values()) {
                for (const entity of entities)
                    this.disposeEntity(entity);
            }
            this.preloadedLevels.clear();
            game.debugger.clearLevel();
            game.entities = [];
            game.controlledEntity = null;
            game.navigationEntity = null;
            game.currentLevelName = null;
            this.originLevelName = null;
            this.entryPoint = null;
            game._doorBounceContact = null;
            game._consumedPowerUps = new Set();
            if (game._pendingEquipmentPowerUps)
                game._pendingEquipmentPowerUps.clear();
        }
        resetLevel() {
            const game = this.game;
            if (game._rollbackPendingEquipment)
                game._rollbackPendingEquipment();
            for (const entity of game.entities) {
                entity.reset();
                if (entity.has('disappearTraps')) {
                    entity.stored = false;
                    if (entity.group.parent !== game.scene)
                        game.scene.add(entity.group);
                }
            }
            this.placeAtEntryPoint();
            game.cameraManager.reset();
        }
        static disposeObject(root) {
            const skeletons = new Set();
            root.traverse(function (object) {
                if (object.isSkinnedMesh && object.skeleton)
                    skeletons.add(object.skeleton);
                if (object.geometry)
                    object.geometry.dispose();
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                for (const material of materials) {
                    if (!material)
                        continue;
                    for (const key in material) {
                        if (material[key] && material[key].isTexture)
                            material[key].dispose();
                    }
                    material.dispose();
                }
            });
            for (const skeleton of skeletons)
                skeleton.dispose();
        }
    }
    // Carga un nivel declarado globalmente y coloca allí la entidad navegable.
    // Crea en segundo plano las entidades de los niveles a los que llevan los portales del nivel activo.
    // Libera la memoria de GPU de geometrías, materiales y texturas de una entidad descartada.
    // Coloca la entidad navegable en la puerta por la que entró al nivel actual, si la hay.
    // Descarga todas las entidades del nivel activo y de los niveles precargados, liberando su memoria.
    // Devuelve todas las entidades y la cámara a su estado inicial.
    window.LevelManager = LevelManager;
})();
