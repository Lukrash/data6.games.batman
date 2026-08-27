import { OBJLoader } from '../../../thirdParty/three.js/loaders/OBJLoader.js';
import { GLTFLoader } from '../../../thirdParty/three.js/loaders/GLTFLoader.js';

(function(){
  function View3dCharacteristic(options){
    this.path = options.path;
    this.scale = options.scale || 1;
  }
  View3dCharacteristic.prototype.load = function(entity){
    return new Promise(function(resolve, reject){
      const Loader = this.path.toLowerCase().endsWith('.glb') || this.path.toLowerCase().endsWith('.gltf') ? GLTFLoader : OBJLoader;
      new Loader().load(this.path, function(result){
        const object = result.scene || result;
        object.scale.setScalar(this.scale);
        object.traverse(function(child){
          if(child.isMesh){ child.castShadow = true; child.receiveShadow = true; }
        });
        entity.group.add(object);
        resolve(object);
      }.bind(this), undefined, reject);
    }.bind(this));
  };
  window.View3dCharacteristic = View3dCharacteristic;
})();
