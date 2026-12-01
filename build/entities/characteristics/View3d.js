import { OBJLoader } from '../../../thirdParty/three.js/loaders/OBJLoader.js';
import { GLTFLoader } from '../../../thirdParty/three.js/loaders/GLTFLoader.js';
(function () {
    class View3dCharacteristic {
        doubleSide;
        outline;
        outlineColor;
        path;
        rotationOffset;
        scale;
        texture;
        toon;
        static DEFAULT_OUTLINE = 0.035;
        static _toonGradient = null;
        constructor(options) {
            this.path = options.path;
            this.texture = options.texture;
            this.scale = options.scale || 1;
            this.rotationOffset = options.rotationOffset || {};
            this.doubleSide = options.doubleSide === true;
            this.toon = options.toon !== false;
            this.outline = this.toon ? (options.outline !== undefined ? Number(options.outline) : View3dCharacteristic.DEFAULT_OUTLINE) : 0;
            this.outlineColor = options.outlineColor !== undefined ? options.outlineColor : 0x000000;
        }
        load(entity) {
            return new Promise(function (resolve, reject) {
                const isGltf = this.path.toLowerCase().endsWith('.glb') || this.path.toLowerCase().endsWith('.gltf');
                const Loader = isGltf ? GLTFLoader : OBJLoader;
                const textureLoader = new THREE.TextureLoader();
                const doubleSide = this.doubleSide;
                const toon = this.toon;
                const outline = this.outline;
                const outlineColor = this.outlineColor;
                const unitScale = this.scale;
                const definitionRotationOffset = this.rotationOffset;
                // With an explicit texture configured, don't fetch the texture referenced inside the model.
                const manager = new THREE.LoadingManager();
                if (isGltf && this.texture) {
                    const blank = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
                    manager.setURLModifier(function (url) {
                        return /\.(png|jpe?g|webp|gif|ktx2?)(\?.*)?$/i.test(url) ? blank : url;
                    });
                }
                new Loader(manager).load(this.path, function (result) {
                    const object = result.scene || result;
                    object.scale.setScalar(this.scale);
                    const rotation = entity.instance.rotation || {};
                    const modelRotationOffset = entity.instance.modelRotationOffset || definitionRotationOffset;
                    object.rotation.set(THREE.MathUtils.degToRad((Number(rotation.x) || 0) + (Number(modelRotationOffset.x) || 0)), THREE.MathUtils.degToRad((Number(rotation.y) || 0) + (Number(modelRotationOffset.y) || 0)), THREE.MathUtils.degToRad((Number(rotation.z) || 0) + (Number(modelRotationOffset.z) || 0)));
                    const applyTexture = function (texture) {
                        if (texture) {
                            texture.flipY = !isGltf;
                            texture.colorSpace = THREE.SRGBColorSpace;
                            texture.needsUpdate = true;
                        }
                        const side = doubleSide ? THREE.DoubleSide : THREE.FrontSide;
                        const outlined = [];
                        object.traverse(function (child) {
                            if (!child.isMesh)
                                return;
                            if (outline > 0)
                                outlined.push(child);
                            child.castShadow = true;
                            child.receiveShadow = true;
                            const source = Array.isArray(child.material) ? child.material : [child.material];
                            const materials = source.map(function (original) {
                                if (!original || !toon)
                                    return original;
                                const toonMaterial = new THREE.MeshToonMaterial({
                                    color: original.color ? original.color.clone() : 0xffffff,
                                    map: original.map || null,
                                    transparent: original.transparent,
                                    opacity: original.opacity,
                                    alphaTest: original.alphaTest,
                                    gradientMap: View3dCharacteristic.getToonGradient()
                                });
                                original.dispose();
                                return toonMaterial;
                            });
                            child.material = Array.isArray(child.material) ? materials : materials[0];
                            for (const material of materials) {
                                if (!material)
                                    continue;
                                material.side = side;
                                if (texture) {
                                    material.map = texture;
                                    material.color.set(0xffffff);
                                }
                                material.needsUpdate = true;
                            }
                        });
                        for (const mesh of outlined)
                            mesh.parent.add(View3dCharacteristic.createOutline(mesh, outline, outlineColor, unitScale));
                        entity.group.add(object);
                        if (entity.has('animation'))
                            entity.getCharacteristic('animation').play(object, result.animations || []);
                        resolve(object);
                    };
                    if (!this.texture)
                        applyTexture(null);
                    else
                        textureLoader.load(this.texture, applyTexture, undefined, reject);
                }.bind(this), undefined, reject);
            }.bind(this));
        }
        static isFlat(geometry) {
            if (!geometry.boundingBox)
                geometry.computeBoundingBox();
            const size = geometry.boundingBox.getSize(new THREE.Vector3());
            const dimensions = [size.x, size.y, size.z].sort(function (a, b) { return a - b; });
            return dimensions[2] > 0 && dimensions[0] / dimensions[2] < 0.02;
        }
        static createOutline(mesh, thickness, color, unitScale) {
            const flat = View3dCharacteristic.isFlat(mesh.geometry);
            const unit = Math.abs(unitScale) || 1;
            const perAxis = new THREE.Vector3(thickness / (unit * (Math.abs(mesh.scale.x) || 1)), thickness / (unit * (Math.abs(mesh.scale.y) || 1)), thickness / (unit * (Math.abs(mesh.scale.z) || 1)));
            const geometry = flat
                ? View3dCharacteristic.createFrameGeometry(mesh.geometry, perAxis)
                : View3dCharacteristic.createSmoothGeometry(mesh.geometry);
            const material = new THREE.MeshBasicMaterial({ color: color, side: flat ? THREE.FrontSide : THREE.BackSide });
            if (!flat) {
                material.onBeforeCompile = function (shader) {
                    shader.uniforms.outlineOffset = { value: perAxis };
                    shader.vertexShader = 'uniform vec3 outlineOffset;\n' + shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * outlineOffset;');
                };
            }
            let outline;
            if (mesh.isSkinnedMesh) {
                outline = new THREE.SkinnedMesh(geometry, material);
                outline.bind(mesh.skeleton, mesh.bindMatrix);
            }
            else
                outline = new THREE.Mesh(geometry, material);
            outline.position.copy(mesh.position);
            outline.quaternion.copy(mesh.quaternion);
            outline.scale.copy(mesh.scale);
            outline.castShadow = false;
            outline.receiveShadow = false;
            outline.frustumCulled = false;
            outline.userData.isOutline = true;
            return outline;
        }
        static createSmoothGeometry(source) {
            const geometry = source.clone();
            const position = geometry.attributes.position;
            const normal = geometry.attributes.normal;
            if (!normal)
                return geometry;
            const sums = new Map();
            const keyOf = function (i) { return Math.round(position.getX(i) * 1e4) + '_' + Math.round(position.getY(i) * 1e4) + '_' + Math.round(position.getZ(i) * 1e4); };
            for (let i = 0; i < position.count; i += 1) {
                const key = keyOf(i);
                const sum = sums.get(key) || new THREE.Vector3();
                sum.x += normal.getX(i);
                sum.y += normal.getY(i);
                sum.z += normal.getZ(i);
                sums.set(key, sum);
            }
            for (let i = 0; i < position.count; i += 1) {
                const sum = sums.get(keyOf(i)).clone().normalize();
                normal.setXYZ(i, sum.x, sum.y, sum.z);
            }
            normal.needsUpdate = true;
            return geometry;
        }
        static createFrameGeometry(source, perAxis) {
            const geometry = source.clone();
            const position = geometry.attributes.position;
            const index = geometry.index;
            const vertexAt = function (i) { return new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i)); };
            const keyOf = function (i) { return Math.round(position.getX(i) * 1e4) + '_' + Math.round(position.getY(i) * 1e4) + '_' + Math.round(position.getZ(i) * 1e4); };
            const idAt = function (triangle, corner) { return index ? index.getX(triangle * 3 + corner) : triangle * 3 + corner; };
            const triangleCount = Math.floor((index ? index.count : position.count) / 3);
            const planeNormal = new THREE.Vector3();
            const normalAttribute = geometry.attributes.normal;
            if (normalAttribute) {
                for (let i = 0; i < normalAttribute.count; i += 1)
                    planeNormal.add(new THREE.Vector3(normalAttribute.getX(i), normalAttribute.getY(i), normalAttribute.getZ(i)));
            }
            const edges = new Map();
            for (let t = 0; t < triangleCount; t += 1) {
                const ids = [idAt(t, 0), idAt(t, 1), idAt(t, 2)];
                if (planeNormal.lengthSq() === 0) {
                    const a = vertexAt(ids[0]);
                    planeNormal.add(new THREE.Vector3().crossVectors(vertexAt(ids[1]).sub(a), vertexAt(ids[2]).sub(a)));
                }
                for (let corner = 0; corner < 3; corner += 1) {
                    const from = ids[corner];
                    const to = ids[(corner + 1) % 3];
                    const third = ids[(corner + 2) % 3];
                    const fromKey = keyOf(from);
                    const toKey = keyOf(to);
                    const key = fromKey < toKey ? fromKey + '|' + toKey : toKey + '|' + fromKey;
                    const edge = edges.get(key);
                    if (edge)
                        edge.count += 1;
                    else
                        edges.set(key, { from: from, to: to, third: third, count: 1 });
                }
            }
            planeNormal.normalize();
            // Un borde abierto pertenece a un solo triángulo; su dirección hacia fuera es la perpendicular contraria al triángulo.
            const offsets = new Map();
            for (const edge of edges.values()) {
                if (edge.count !== 1)
                    continue;
                const a = vertexAt(edge.from);
                const outward = new THREE.Vector3().crossVectors(planeNormal, vertexAt(edge.to).sub(a)).normalize();
                if (outward.dot(vertexAt(edge.third).sub(a)) > 0)
                    outward.negate();
                for (const key of [keyOf(edge.from), keyOf(edge.to)]) {
                    const entry = offsets.get(key) || { sum: new THREE.Vector3(), first: outward.clone() };
                    entry.sum.add(outward);
                    offsets.set(key, entry);
                }
            }
            for (let i = 0; i < position.count; i += 1) {
                const vertex = vertexAt(i);
                const entry = offsets.get(keyOf(i));
                if (entry && entry.sum.lengthSq() > 0) {
                    const direction = entry.sum.clone().normalize();
                    const factor = 1 / Math.max(direction.dot(entry.first), 0.35);
                    vertex.x += direction.x * factor * perAxis.x * 1.8;
                    vertex.y += direction.y * factor * perAxis.y * 1.8;
                    vertex.z += direction.z * factor * perAxis.z * 1.8;
                }
                vertex.x -= planeNormal.x * 1.2 * perAxis.x;
                vertex.y -= planeNormal.y * 1.2 * perAxis.y;
                vertex.z -= planeNormal.z * 1.2 * perAxis.z;
                position.setXYZ(i, vertex.x, vertex.y, vertex.z);
            }
            position.needsUpdate = true;
            return geometry;
        }
        static getToonGradient() {
            if (View3dCharacteristic._toonGradient)
                return View3dCharacteristic._toonGradient;
            const texture = new THREE.DataTexture(new Uint8Array([40, 120, 255]), 3, 1, THREE.RedFormat);
            texture.minFilter = THREE.NearestFilter;
            texture.magFilter = THREE.NearestFilter;
            texture.generateMipmaps = false;
            texture.needsUpdate = true;
            View3dCharacteristic._toonGradient = texture;
            return texture;
        }
    }
    // Grosor por defecto del contorno, en unidades del mundo (1 = una casilla).
    // Una malla es plana (un plano) cuando su grosor es mínimo frente a su mayor dimensión.
    // Contorno de una malla con volumen (casco invertido) o de un plano (marco trasero que sigue todos sus bordes, visible solo de frente).
    // thickness está en unidades del mundo; se compensa la escala del nodo y la de la entidad para que el grosor sea el mismo en todos los modelos.
    // Copia de la geometría con normales promediadas por posición, para que el casco inflado no se abra en las aristas.
    // Copia del plano con sus bordes abiertos (perímetro y huecos) desplazados hacia fuera del material y toda la malla un poco hacia atrás: solo asoma el marco.
    // Degradado de 3 tonos sin interpolar que produce el sombreado por bandas del estilo cartoon.
    window.View3dCharacteristic = View3dCharacteristic;
})();
