import { OBJLoader } from '../../../thirdParty/three.js/loaders/OBJLoader.js';
import { GLTFLoader } from '../../../thirdParty/three.js/loaders/GLTFLoader.js';


(function(){
  function View3dCharacteristic(options){
    this.path = options.path;
    this.texture = options.texture;
    this.scale = options.scale || 1;
    this.doubleSide = options.doubleSide === true;
  }
  View3dCharacteristic.prototype.load = function(entity){
    return new Promise(function(resolve, reject){
      const isGltf = this.path.toLowerCase().endsWith('.glb') || this.path.toLowerCase().endsWith('.gltf');
      const Loader = isGltf ? GLTFLoader : OBJLoader;
      const textureLoader = new THREE.TextureLoader();
      const doubleSide = this.doubleSide;
      new Loader().load(this.path, function(result){
        const object = result.scene || result;
        object.scale.setScalar(this.scale);
        const rotation = entity.instance.rotation || {};
        object.rotation.set(
          THREE.MathUtils.degToRad(Number(rotation.x) || 0),
          THREE.MathUtils.degToRad(Number(rotation.y) || 0),
          THREE.MathUtils.degToRad(Number(rotation.z) || 0)
        );
        const applyTexture = function(texture){
          if(texture){
            texture.flipY = !isGltf;
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.needsUpdate = true;
          }
          const side = doubleSide ? THREE.DoubleSide : THREE.FrontSide;
          object.traverse(function(child){
            if(!child.isMesh) return;
            child.castShadow = true;
            child.receiveShadow = true;
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            for(const material of materials){
              if(!material) continue;
              material.side = side;
              if(texture){ material.map = texture; material.color.set(0xffffff); }
              material.needsUpdate = true;
            }
          });
          entity.group.add(object);
          if(entity.has('animation')) entity.getCharacteristic('animation').play(object, result.animations || []);
          resolve(object);
        };
        if(!this.texture) applyTexture(null);
        else textureLoader.load(this.texture, applyTexture, undefined, reject);
      }.bind(this), undefined, reject);
    }.bind(this));
  };
  window.View3dCharacteristic = View3dCharacteristic;
})();
