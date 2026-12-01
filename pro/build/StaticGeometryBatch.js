(function () {
    class StaticGeometryBatch {
        batches;
        originals;
        scene;
        constructor(scene) {
            this.scene = scene;
            this.batches = [];
            this.originals = [];
        }
        build(entities) {
            this.clear();
            const groups = new Map();
            for (const entity of entities) {
                if (entity.group.parent !== this.scene)
                    continue;
                const meshes = meshesOf(entity);
                if (!meshes)
                    continue;
                const key = entity.definition;
                const group = groups.get(key);
                if (!group)
                    groups.set(key, [{ entity: entity, meshes: meshes }]);
                else if (meshes.length === group[0].meshes.length && meshes.every(function (mesh, i) {
                    return compatibleMesh(group[0].meshes[i], mesh);
                }))
                    group.push({ entity: entity, meshes: meshes });
            }
            this.scene.updateMatrixWorld(true);
            const inverseScene = new THREE.Matrix4().copy(this.scene.matrixWorld).invert();
            const matrix = new THREE.Matrix4();
            for (const group of groups.values()) {
                if (group.length < 2)
                    continue;
                for (let index = 0; index < group[0].meshes.length; index += 1) {
                    const source = group[0].meshes[index];
                    const batch = new THREE.InstancedMesh(source.geometry, source.material, group.length);
                    batch.castShadow = source.castShadow;
                    batch.receiveShadow = source.receiveShadow;
                    batch.layers.mask = source.layers.mask;
                    batch.renderOrder = source.renderOrder;
                    batch.frustumCulled = false;
                    for (let i = 0; i < group.length; i += 1) {
                        const mesh = group[i].meshes[index];
                        batch.setMatrixAt(i, matrix.multiplyMatrices(inverseScene, mesh.matrixWorld));
                        this.originals.push(mesh);
                        mesh.visible = false;
                    }
                    batch.instanceMatrix.needsUpdate = true;
                    this.scene.add(batch);
                    this.batches.push(batch);
                }
            }
        }
        clear() {
            for (const mesh of this.originals)
                mesh.visible = true;
            for (const batch of this.batches) {
                this.scene.remove(batch);
                batch.dispose();
            }
            this.originals.length = 0;
            this.batches.length = 0;
        }
    }
    function meshesOf(entity) {
        if (!entity.group.visible || entity.stored || entity.group.parent === null)
            return null;
        if (entity.has('disappearTraps'))
            return null;
        if (entity.has('subsidenceTrap'))
            return null;
        if (entity.definition.type !== 'tile' && entity.definition.type !== 'wall')
            return null;
        if (Object.keys(entity.characteristics).some(function (name) { return name !== 'view3d' && name !== 'collision'; }))
            return null;
        if (!entity.has('view3d') || !entity.definition.visual || entity.definition.visual.shape !== 'model')
            return null;
        const meshes = [];
        let compatible = true;
        entity.group.traverse(function (object) {
            if (!object.visible)
                compatible = false;
            if (!object.isMesh)
                return;
            const material = object.material;
            if (object.isSkinnedMesh || object.isInstancedMesh || object.children.length || object.customDepthMaterial || object.customDistanceMaterial || Array.isArray(material) || !material
                || (!material.isMeshToonMaterial && !material.isMeshBasicMaterial)
                || !material.visible || material.transparent || !material.depthWrite
                || Object.keys(object.geometry.morphAttributes).length)
                compatible = false;
            meshes.push(object);
        });
        return compatible && meshes.length ? meshes : null;
    }
    function sameAttribute(a, b) {
        if (!a || !b || a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.count !== b.count
            || a.isInterleavedBufferAttribute || b.isInterleavedBufferAttribute || a.array.constructor !== b.array.constructor
            || a.array.length !== b.array.length)
            return false;
        for (let i = 0; i < a.array.length; i += 1)
            if (a.array[i] !== b.array[i])
                return false;
        return true;
    }
    function sameTexture(a, b) {
        if (a === b)
            return true;
        if (!a || !b || !a.image || !b.image || !a.image.src || a.image.src !== b.image.src)
            return false;
        return a.flipY === b.flipY && a.colorSpace === b.colorSpace && a.wrapS === b.wrapS && a.wrapT === b.wrapT
            && a.magFilter === b.magFilter && a.minFilter === b.minFilter && a.rotation === b.rotation
            && a.offset.equals(b.offset) && a.repeat.equals(b.repeat) && a.center.equals(b.center);
    }
    function compatibleMesh(a, b) {
        const ga = a.geometry, gb = b.geometry;
        const keys = Object.keys(ga.attributes);
        if (keys.length !== Object.keys(gb.attributes).length || keys.some(function (key) { return !sameAttribute(ga.attributes[key], gb.attributes[key]); }))
            return false;
        if (!!ga.index !== !!gb.index || (ga.index && !sameAttribute(ga.index, gb.index)))
            return false;
        if (ga.groups.length !== gb.groups.length || ga.groups.some(function (group, i) {
            const other = gb.groups[i];
            return group.start !== other.start || group.count !== other.count || group.materialIndex !== other.materialIndex;
        }))
            return false;
        if (ga.drawRange.start !== gb.drawRange.start || ga.drawRange.count !== gb.drawRange.count)
            return false;
        const ma = a.material, mb = b.material;
        return ma.type === mb.type && ma.side === mb.side && ma.opacity === mb.opacity
            && ma.alphaTest === mb.alphaTest && ma.color.equals(mb.color)
            && ma.depthTest === mb.depthTest && ma.depthWrite === mb.depthWrite && ma.colorWrite === mb.colorWrite
            && ma.toneMapped === mb.toneMapped && sameTexture(ma.map, mb.map) && sameTexture(ma.alphaMap, mb.alphaMap)
            && sameTexture(ma.gradientMap, mb.gradientMap)
            && a.castShadow === b.castShadow && a.receiveShadow === b.receiveShadow
            && a.layers.mask === b.layers.mask && a.renderOrder === b.renderOrder && a.scale.equals(b.scale);
    }
    window.StaticGeometryBatch = StaticGeometryBatch;
})();
