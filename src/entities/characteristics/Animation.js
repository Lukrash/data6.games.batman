(function(){
  function AnimationCharacteristic(options){
    options = options || {};
    this.clipName = options.clip || options.clipName;
    this.loop = options.loop !== false;
    this.states = {};
    for(const state of AnimationCharacteristic.STATES){
      const config = options[state];
      if(!config) continue;
      this.states[state] = typeof config === 'string'
        ? { clip: config, speed: 1 , loop: true }
        : { clip: config.clip || config.clipName, 
            speed: config.speed !== undefined ? Number(config.speed) : 1, 
            loop: config.loop !== false };
    }
    this.speed = options.speed !== undefined ? Number(options.speed) : 1;
    this.hasStates = Object.keys(this.states).length > 0;
    this.fadeDuration = options.fade !== undefined ? Number(options.fade) : 0.2;
    this.clips = [];
    this.actions = {};
    this.currentState = null;
    this.mixer = null;
    this.root = null;
  }
  AnimationCharacteristic.STATES = ['idle', 'walk', 'jump', 'fall', 'dead'];
  AnimationCharacteristic.prototype.play = function(root, clips){
    if(!Array.isArray(clips) || clips.length === 0) return false;
    if(this.hasStates){
      this.root = root;
      this.clips = clips;
      this.mixer = new THREE.AnimationMixer(root);
      this.setState('idle');
      return true;
    }
    const clip = this.clipName
      ? clips.find(function(candidate){ return candidate.name === this.clipName; }, this)
      : clips[0];
    if(!clip) return false;
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    const action = this.mixer.clipAction(clip);
    action.setLoop(this.loop ? THREE.LoopRepeat : THREE.LoopOnce, this.loop ? Infinity : 1);
    action.clampWhenFinished = !this.loop;
    action.timeScale = this.speed;
    action.play();
    return true;
  };
  // Cambia a la animación configurada para el estado; si no hay, usa la de idle.
  AnimationCharacteristic.prototype.setState = function(state){
    if(!this.hasStates || !this.mixer || state === this.currentState) return;
    const config = this.states[state] || this.states.idle;
    const clip = config && config.clip ? this.clips.find(function(candidate){ return candidate.name === config.clip; }) : null;
    if(!clip) return;
    this.currentState = state;
    const next = this.mixer.clipAction(clip);
    next.timeScale = config.speed;
    if(next === this.currentAction) return;
    next.reset();
    let loopType = config.loop ? THREE.LoopRepeat : THREE.LoopOnce;
    let numRep = config.loop ? Infinity : 1;
    next.setLoop(loopType, numRep);
    next.clampWhenFinished = !config.loop;
    next.play();
    if(this.currentAction) this.currentAction.crossFadeTo(next, this.fadeDuration, false);
    this.currentAction = next;
  };

  AnimationCharacteristic.prototype.playOnce = function(state, onFinished){
    const config = this.states[state];
    if(!this.mixer || !config || !config.clip || !Number.isFinite(config.speed) || config.speed <= 0) return false;
    const clip = this.clips.find(function(candidate){ return candidate.name === config.clip; });
    if(!clip || !Number.isFinite(clip.duration) || clip.duration <= 0) return false;
    this.cancelPlayOnce();
    const previousAction = this.currentAction;
    this.setState(state);
    const action = this.mixer.clipAction(clip);
    if(action === previousAction) action.reset();
    action.timeScale = config.speed;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    const animation = this;
    this._finishedListener = function(event){
      if(event.action !== action) return;
      animation.cancelPlayOnce();
      onFinished();
    };
    this.mixer.addEventListener('finished', this._finishedListener);
    return true;
  };
  AnimationCharacteristic.prototype.cancelPlayOnce = function(){
    if(this.mixer && this._finishedListener) this.mixer.removeEventListener('finished', this._finishedListener);
    this._finishedListener = null;
  };

  AnimationCharacteristic.prototype.updateState = function(entity, move){
    if(!this.hasStates) return;
    let state;
    if(!entity.isGrounded) state = entity.velocityY > 0 ? 'jump' : 'fall';
    else state = move && (move.x !== 0 || move.z !== 0) ? 'walk' : 'idle';
    this.setState(state);
    const fx = entity.characteristics.fxSound;
    if(fx && entity.has('fxSound')){
      const config = this.states[this.currentState];
      fx.onState(this.currentState, !!(config && config.loop));
    } else if(fx) fx.stop();
  };

  AnimationCharacteristic.prototype.update = function(deltaTime){
    if(this.mixer) this.mixer.update(deltaTime);
  };

  AnimationCharacteristic.prototype.dispose = function(){
    if(!this.mixer) return;
    this.cancelPlayOnce();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.mixer = null;
    this.root = null;
    this.currentAction = null;
    this.currentState = null;
  };
  window.AnimationCharacteristic = AnimationCharacteristic;
})();