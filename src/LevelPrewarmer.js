(function(){
  function LevelPrewarmer(game){
    this.game = game;
    this.jobs = new Map();
    this.queue = [];
    this.active = null;
    this.entityGuards = new WeakMap();
    this.warnedIdle = false;
    this.warnedShaders = false;
  }

  LevelPrewarmer.prototype.prepare = function(name, level, entities){
    const warmer = this;
    this.cancel(name);
    if(typeof window.requestIdleCallback !== 'function'){
      if(!this.warnedIdle){
        console.warn('La preparación gráfica en segundo plano requiere requestIdleCallback');
        this.warnedIdle = true;
      }
      return Promise.resolve();
    }
    const job = { name:name, level:level, entities:entities, cancelled:false, idleId:null, idleResolve:null };
    job.safe = new Promise(function(resolve){ job.resolveSafe = resolve; });
    job.result = new Promise(function(resolve, reject){ job.resolve = resolve; job.reject = reject; });
    for(const entity of entities){
      const previous = this.entityGuards.get(entity);
      const guard = previous ? Promise.all([previous, job.safe]) : job.safe;
      this.entityGuards.set(entity, guard);
      guard.then(function(){
        if(warmer.entityGuards.get(entity) === guard) warmer.entityGuards.delete(entity);
      });
    }
    this.jobs.set(name, job);
    this.queue.push(job);
    this.startNext();
    return job.result;
  };

  LevelPrewarmer.prototype.whenSafeToDispose = function(entity){
    return this.entityGuards.get(entity) || Promise.resolve();
  };

  LevelPrewarmer.prototype.cancel = function(name){
    const job = this.jobs.get(name);
    if(!job) return;
    this.jobs.delete(name);
    job.cancelled = true;
    if(job.idleId !== null){
      window.cancelIdleCallback(job.idleId);
      job.idleId = null;
      job.idleResolve(false);
      job.idleResolve = null;
    }
    if(this.active !== job){
      this.queue = this.queue.filter(function(entry){ return entry !== job; });
      job.resolveSafe();
      job.resolve();
    }
  };

  LevelPrewarmer.prototype.cancelAll = function(){
    for(const name of Array.from(this.jobs.keys())) this.cancel(name);
  };

  LevelPrewarmer.prototype.startNext = function(){
    if(this.active || !this.queue.length) return;
    const warmer = this;
    const job = this.queue.shift();
    this.active = job;
    this.run(job).then(function(){
      job.resolve();
    }, function(error){
      job.reject(error);
    }).finally(function(){
      if(warmer.jobs.get(job.name) === job) warmer.jobs.delete(job.name);
      warmer.active = null;
      job.resolveSafe();
      warmer.startNext();
    });
  };

  LevelPrewarmer.prototype.waitForIdle = function(job){
    if(job.cancelled) return Promise.resolve(false);
    return new Promise(function(resolve){
      job.idleResolve = resolve;
      function schedule(){
        job.idleId = window.requestIdleCallback(function(deadline){
          job.idleId = null;
          if(job.cancelled){ job.idleResolve = null; resolve(false); return; }
          if(deadline.timeRemaining() < 6){ schedule(); return; }
          job.idleResolve = null;
          resolve(true);
        });
      }
      schedule();
    });
  };

  LevelPrewarmer.prototype.run = async function(job){
    const game = this.game;
    const renderer = game.renderer;
    const objects = [];
    let lights, batch, target, hidden;
    try {
      if(!await this.waitForIdle(job)) return;
      const scene = new THREE.Scene();
      lights = new LightManager(scene, job.level);
      if(!game.lightManager.pointLightsEnabled) lights.togglePointLights();
      batch = new StaticGeometryBatch(scene);
      try {
        for(const entity of job.entities) scene.add(entity.group);
        batch.build(job.entities);
        scene.traverseVisible(function(object){
          if(!object.isMesh && !object.isLine && !object.isPoints && !object.isSprite) return;
          const copy = object.clone(false);
          copy.frustumCulled = false;
          objects.push(copy);
        });
      } finally {
        batch.clear();
        for(const entity of job.entities) scene.remove(entity.group);
      }
      const uploadScene = new THREE.Scene();
      target = new THREE.WebGLRenderTarget(1, 1);
      hidden = new THREE.MeshBasicMaterial({ visible:false });
      const textures = new Set();
      const parallelShaders = renderer.getContext().getExtension('KHR_parallel_shader_compile');
      if(!parallelShaders && !this.warnedShaders){
        console.warn('La preparación gráfica omite shaders: KHR_parallel_shader_compile no está disponible');
        this.warnedShaders = true;
      }
      for(const object of objects){
        if(parallelShaders){
          if(!await this.waitForIdle(job)) return;
          await renderer.compileAsync(object, game.cameraManager.camera, scene);
          if(job.cancelled) return;
        }
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for(const material of materials){
          if(!material) continue;
          for(const value of Object.values(material)) if(value && value.isTexture) textures.add(value);
        }
        if(!await this.waitForIdle(job)) return;
        const material = object.material;
        const previousTarget = renderer.getRenderTarget();
        const face = renderer.getActiveCubeFace();
        const mip = renderer.getActiveMipmapLevel();
        const shadows = renderer.shadowMap.enabled;
        try {
          object.material = hidden;
          uploadScene.add(object);
          renderer.shadowMap.enabled = false;
          renderer.setRenderTarget(target);
          renderer.render(uploadScene, game.cameraManager.camera);
        } finally {
          renderer.setRenderTarget(previousTarget, face, mip);
          renderer.shadowMap.enabled = shadows;
          uploadScene.remove(object);
          object.material = material;
        }
      }
      for(const texture of textures){
        if(!await this.waitForIdle(job)) return;
        renderer.initTexture(texture);
      }
    } finally {
      for(const object of objects) if(object.isInstancedMesh) object.dispose();
      if(target) target.dispose();
      if(hidden) hidden.dispose();
      if(lights) lights.applyLevelConfig({ lights:[] });
    }
  };

  window.LevelPrewarmer = LevelPrewarmer;
})();
