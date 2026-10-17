(function(){
  function AnimationCharacteristic(options){
    options = options || {};
    this.clipName = options.clip || options.clipName;
    this.loop = options.loop !== false;
    this.mixer = null;
    this.root = null;
  }
  AnimationCharacteristic.prototype.play = function(root, clips){
    if(!Array.isArray(clips) || clips.length === 0) return false;
    const clip = this.clipName
      ? clips.find(function(candidate){ return candidate.name === this.clipName; }, this)
      : clips[0];
    if(!clip) return false;
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    const action = this.mixer.clipAction(clip);
    action.setLoop(this.loop ? THREE.LoopRepeat : THREE.LoopOnce, this.loop ? Infinity : 1);
    action.clampWhenFinished = !this.loop;
    action.play();
    return true;
  };
  AnimationCharacteristic.prototype.update = function(deltaTime){
    if(this.mixer) this.mixer.update(deltaTime);
  };
  AnimationCharacteristic.prototype.dispose = function(){
    if(!this.mixer) return;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.mixer = null;
    this.root = null;
  };
  window.AnimationCharacteristic = AnimationCharacteristic;
})();