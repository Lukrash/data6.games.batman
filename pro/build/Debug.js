(function () {
    function getTrapCharacteristic(entity) {
        if (entity.has('disappearTraps'))
            return entity.getCharacteristic('disappearTraps');
        if (entity.has('repulsionTrap'))
            return entity.getCharacteristic('repulsionTrap');
        if (entity.has('subsidenceTrap'))
            return entity.getCharacteristic('subsidenceTrap');
        return null;
    }
    class Debug {
        axes;
        axisLabels;
        axisSize;
        bounds;
        doorHelpers;
        enabled;
        frameCount;
        game;
        lastUpdate;
        mode;
        overlay;
        trapTriggerBounds;
        constructor(game) {
            this.game = game;
            this.axisSize = 16;
            this.enabled = false;
            this.mode = 0;
            this.frameCount = 0;
            this.lastUpdate = performance.now();
            this.overlay = document.getElementById('debug-overlay');
            this.axes = new THREE.AxesHelper(this.axisSize);
            this.axes.visible = false;
            game.scene.add(this.axes);
            this.axisLabels = [
                this._createAxisLabel('X', 0xff0000, new THREE.Vector3(this.axisSize, 0, 0)),
                this._createAxisLabel('Y', 0x00ff00, new THREE.Vector3(0, this.axisSize, 0)),
                this._createAxisLabel('Z', 0x0000ff, new THREE.Vector3(0, 0, this.axisSize))
            ];
            for (const label of this.axisLabels) {
                label.visible = false;
                game.scene.add(label);
            }
            this.bounds = [];
            this.trapTriggerBounds = [];
            this.doorHelpers = [];
        }
        initializeLevel() {
            const game = this.game;
            const self = this;
            for (const entity of game.entities)
                if (entity.has('portal'))
                    entity.group.visible = this.enabled;
            this.bounds = game.entities.flatMap(function (entity, entityIndex) {
                if (!entity.collision)
                    return null;
                const position = entity.group.position;
                const bounds = entity.getCollisionBoundsAt(position.x, position.y, position.z);
                const color = self._getEntityColor(entityIndex, game.entities.length);
                return bounds.map(function (bound, index) {
                    const helper = self._createBoundsHelper(bound, color);
                    helper.visible = self.enabled && !entity.stored;
                    game.scene.add(helper);
                    return { entity: entity, helper: helper, index: index };
                });
            }).filter(Boolean);
            this.trapTriggerBounds = game.entities.flatMap(function (entity) {
                const trap = getTrapCharacteristic(entity);
                if (!trap || !trap.triggerCollision)
                    return null;
                const position = entity.group.position;
                const bounds = trap.getTriggerBoundsAt(entity, position.x, position.y, position.z);
                return bounds.map(function (bound, index) {
                    const helper = self._createDisappearTrapBoundsHelper(bound);
                    helper.visible = self.enabled && !entity.stored;
                    game.scene.add(helper);
                    return { entity: entity, trap: trap, helper: helper, index: index };
                });
            }).filter(Boolean);
            this.doorHelpers = this._createDoorHelpers(game.entities);
            this.axes.position.set(0, 0, 0);
            this.axisLabels[0].position.set(this.axisSize, 0, 0);
            this.axisLabels[1].position.set(0, this.axisSize, 0);
            this.axisLabels[2].position.set(0, 0, this.axisSize);
        }
        clearLevel() {
            for (const entry of this.bounds) {
                this.game.scene.remove(entry.helper);
                entry.helper.geometry.dispose();
                entry.helper.material.dispose();
            }
            this.bounds = [];
            for (const entry of this.trapTriggerBounds) {
                this.game.scene.remove(entry.helper);
                entry.helper.traverse(function (object) {
                    if (object.geometry)
                        object.geometry.dispose();
                    if (object.material)
                        object.material.dispose();
                });
            }
            this.trapTriggerBounds = [];
            for (const helper of this.doorHelpers) {
                this.game.scene.remove(helper);
                helper.traverse(function (object) {
                    if (object.geometry)
                        object.geometry.dispose();
                    if (object.material)
                        object.material.dispose();
                });
            }
            this.doorHelpers = [];
        }
        _getEntityColor(index, count) {
            const color = new THREE.Color();
            color.setHSL(count > 1 ? index / count : 0, 0.9, 0.55);
            return color;
        }
        _createDoorHelpers(entities) {
            const game = this.game;
            const self = this;
            return entities.filter(function (entity) { return entity.definition && entity.definition.type === 'door'; }).map(function (door) {
                const rotation = door.instance.rotation || {};
                const euler = new THREE.Euler(THREE.MathUtils.degToRad(Number(rotation.x) || 0), THREE.MathUtils.degToRad(Number(rotation.y) || 0), THREE.MathUtils.degToRad(Number(rotation.z) || 0));
                const direction = new THREE.Vector3(1, 0, 0).applyEuler(euler).normalize();
                const position = door.group.position;
                const helper = new THREE.Group();
                const shaftLength = 0.95;
                const headLength = 0.3;
                const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, shaftLength, 10), new THREE.MeshBasicMaterial({ color: 0x00ffff, depthTest: false, depthWrite: false, toneMapped: false }));
                const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, headLength, 12), new THREE.MeshBasicMaterial({ color: 0x00ffff, depthTest: false, depthWrite: false, toneMapped: false }));
                shaft.position.y = shaftLength / 2;
                head.position.y = shaftLength + headLength / 2;
                helper.add(shaft, head);
                helper.position.set(position.x, position.y + 1.5, position.z);
                helper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
                helper.visible = self.enabled;
                helper.renderOrder = 1000;
                shaft.renderOrder = 1000;
                head.renderOrder = 1000;
                game.scene.add(helper);
                return helper;
            });
        }
        _createAxisLabel(text, color, position) {
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const context = canvas.getContext('2d');
            context.font = 'bold 48px Arial';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillStyle = '#' + color.toString(16).padStart(6, '0');
            context.fillText(text, 32, 32);
            const material = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false });
            const sprite = new THREE.Sprite(material);
            sprite.position.copy(position);
            sprite.scale.set(0.8, 0.8, 1);
            return sprite;
        }
        _createBoundsHelper(bound, color) {
            if (bound.shape !== 'cylinder')
                return new THREE.Box3Helper(this._toThreeBox(bound), color);
            const helper = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(1, 1, 1, 16), 20), new THREE.LineBasicMaterial({ color: color }));
            helper.isCylinderHelper = true;
            this._updateBoundsHelper(helper, bound);
            return helper;
        }
        _createDisappearTrapBoundsHelper(bound) {
            const helper = new THREE.Group();
            const geometry = new THREE.BoxGeometry(1, 1, 1);
            const fill = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
                color: 0xff0000, transparent: true, opacity: 0.3, depthWrite: false
            }));
            const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x990000, depthTest: false }));
            helper.add(fill, edges);
            helper.renderOrder = 1000;
            fill.renderOrder = 1000;
            edges.renderOrder = 1001;
            this._updateDisappearTrapBoundsHelper(helper, bound);
            return helper;
        }
        _updateDisappearTrapBoundsHelper(helper, bound) {
            helper.position.set((bound.minX + bound.maxX) / 2, (bound.minY + bound.maxY) / 2, (bound.minZ + bound.maxZ) / 2);
            helper.scale.set(bound.maxX - bound.minX, bound.maxY - bound.minY, bound.maxZ - bound.minZ);
        }
        _updateBoundsHelper(helper, bound) {
            if (!helper.isCylinderHelper) {
                helper.box.copy(this._toThreeBox(bound));
                return;
            }
            helper.position.set(bound.centerX, (bound.minY + bound.maxY) / 2, bound.centerZ);
            helper.scale.set(bound.radius, bound.maxY - bound.minY, bound.radius);
        }
        _toThreeBox(bounds) {
            return new THREE.Box3(new THREE.Vector3(bounds.minX, bounds.minY, bounds.minZ), new THREE.Vector3(bounds.maxX, bounds.maxY, bounds.maxZ));
        }
        toggle() {
            const game = this.game;
            this.mode = (this.mode + 1) % 3;
            this.enabled = this.mode === 2;
            if (this.overlay) {
                this.overlay.hidden = this.mode === 0;
                this.overlay.textContent = '';
            }
            for (const entry of this.bounds)
                entry.helper.visible = this.enabled && !entry.entity.stored;
            for (const entry of this.trapTriggerBounds)
                entry.helper.visible = this.enabled && !entry.entity.stored;
            for (const helper of this.doorHelpers)
                helper.visible = this.enabled;
            for (const entity of game.entities)
                if (entity.has('portal'))
                    entity.group.visible = this.enabled;
            this.axes.visible = this.enabled;
            for (const label of this.axisLabels)
                label.visible = this.enabled;
            game.lightManager.setDebugVisible(this.enabled);
            this.frameCount = 0;
            this.lastUpdate = performance.now();
        }
        _countLevelPolys() {
            let triangles = 0;
            for (const entity of this.game.entities) {
                entity.group.traverse(function (object) {
                    if (!object.isMesh || object.userData.isOutline)
                        return;
                    const geometry = object.geometry;
                    const vertices = geometry.index || geometry.attributes.position;
                    if (vertices)
                        triangles += Math.floor(vertices.count / 3) * (object.isInstancedMesh ? object.count : 1);
                });
            }
            return triangles;
        }
        update(time) {
            const game = this.game;
            if (this.mode === 0 || !this.overlay)
                return;
            if (this.enabled) {
                for (const entry of this.bounds) {
                    entry.helper.visible = !entry.entity.stored;
                    if (entry.entity.stored)
                        continue;
                    const position = entry.entity.group.position;
                    const bounds = entry.entity.getCollisionBoundsAt(position.x, position.y, position.z);
                    if (bounds[entry.index])
                        this._updateBoundsHelper(entry.helper, bounds[entry.index]);
                }
                for (const entry of this.trapTriggerBounds) {
                    entry.helper.visible = !entry.entity.stored;
                    if (entry.entity.stored)
                        continue;
                    const position = entry.entity.group.position;
                    const bounds = entry.trap.getTriggerBoundsAt(entry.entity, position.x, position.y, position.z);
                    if (bounds[entry.index])
                        this._updateDisappearTrapBoundsHelper(entry.helper, bounds[entry.index]);
                }
            }
            this.frameCount += 1;
            const elapsed = time - this.lastUpdate;
            if (elapsed < 250)
                return;
            const levelName = game.level && game.level.name ? game.level.name : 'Unknown';
            let text = 'FPS: ' + Math.round(this.frameCount * 1000 / elapsed) + ' [' + levelName + ']'
                + '\nPolys: ' + this._countLevelPolys();
            if (this.enabled) {
                const position = game.navigationEntity && game.navigationEntity.getPosition();
                const coordinates = position ? '\nPlayer: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')' : '';
                const lightText = game.lightManager.getDebugText();
                const cameraDistance = '\nCam dist: ' + game.cameraManager.getDebugDistance().toFixed(2);
                text += coordinates + lightText + cameraDistance;
            }
            this.overlay.textContent = text;
            this.frameCount = 0;
            this.lastUpdate = time;
        }
    }
    // Update debug overlay with FPS, poly count, and other debug info
    window.Debug = Debug;
})();
