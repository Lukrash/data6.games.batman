// Controlador de la luz focal (spot): ilumina un cono orientado hacia un objetivo.
// Ejemplo de configuración en el nivel:
// { type: 'spot', position: { x: 0, y: 8, z: 0 }, target: { x: 0, y: 0, z: 0 }, color: { r: 255, g: 255, b: 255 }, intensity: 1.5, angle: 35, penumbra: 0.3, distance: 20, decay: 1 }
(function(){
  function randomBlinkInterval(blink){
    return blink.minSeg + Math.random() * (blink.maxSeg - blink.minSeg);
  }
  function SpotLightController(config){
    this.light = new THREE.SpotLight(0xffffff, 1.3);
    this.light.castShadow = true;
    this.target = this.light.target;
    this.debugPyramid = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.7, 4),
      new THREE.MeshBasicMaterial({ color: this.light.color })
    );
    this.debugPyramid.visible = false;
    this.applyConfig(config);
  }
  // Aplica la posición, el objetivo, el color y el cono configurados en el nivel.
  SpotLightController.prototype.applyConfig = function(config){
    const options = config || {};
    const blinking = options.blinking;
    if(blinking !== undefined &&
       (!blinking || typeof blinking !== 'object' ||
        !Number.isFinite(blinking.minSeg) || !Number.isFinite(blinking.maxSeg) ||
        blinking.minSeg < 0 || blinking.maxSeg < blinking.minSeg)){
      throw new Error('blinking requiere minSeg y maxSeg finitos, no negativos y ordenados');
    }
    if(this.blinkState && this.blinkState.off) this.light.intensity = this.blinkState.intensity;
    this.blinkState = blinking === undefined ? null : {
      off: false, minSeg: blinking.minSeg, maxSeg: blinking.maxSeg,
      remaining: randomBlinkInterval(blinking)
    };
    if(options.position) this.light.position.set(options.position.x || 0, options.position.y || 0, options.position.z || 0);
    if(options.target) this.target.position.set(options.target.x || 0, options.target.y || 0, options.target.z || 0);
    this.targetMotion = null;
    if(options.targetFrom !== undefined || options.targetTo !== undefined || options.targetSpeed !== undefined){
      const validPoint = function(point){
        return point && Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z);
      };
      if(!validPoint(options.targetFrom) || !validPoint(options.targetTo) ||
         !Number.isFinite(options.targetSpeed) || options.targetSpeed < 0){
        throw new Error('El balanceo spot requiere targetFrom y targetTo con coordenadas finitas y targetSpeed no negativa');
      }
      const from = new THREE.Vector3(options.targetFrom.x, options.targetFrom.y, options.targetFrom.z);
      const to = new THREE.Vector3(options.targetTo.x, options.targetTo.y, options.targetTo.z);
      this.targetMotion = { from: from, to: to, speed: options.targetSpeed, distance: from.distanceTo(to), progress: 0 };
      this.target.position.copy(from);
    }
    if(options.color) this.light.color.setRGB((options.color.r || 0) / 255, (options.color.g || 0) / 255, (options.color.b || 0) / 255);
    if(options.intensity !== undefined) this.light.intensity = options.intensity;
    if(options.angle !== undefined) this.light.angle = THREE.MathUtils.degToRad(options.angle);
    if(options.penumbra !== undefined) this.light.penumbra = options.penumbra;
    if(options.distance !== undefined) this.light.distance = options.distance;
    if(options.decay !== undefined) this.light.decay = options.decay;
    this.debugPyramid.material.color.copy(this.light.color);
    this.debugPyramid.position.copy(this.light.position);
    this.updateDebugDirection();
  };
  SpotLightController.prototype.updateDebugDirection = function(){
    const direction = this.target.position.clone().sub(this.light.position);
    if(direction.lengthSq() > 0){
      this.debugPyramid.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    }
  };
  SpotLightController.prototype.update = function(dt){
    const blink = this.blinkState;
    if(blink){
      blink.remaining -= dt;
      if(blink.remaining <= 0){
        if(blink.off){
          this.light.intensity = blink.intensity;
          blink.off = false;
          blink.remaining = randomBlinkInterval(blink);
        }else{
          blink.intensity = this.light.intensity;
          this.light.intensity = 0;
          blink.off = true;
          blink.remaining = 0.05 + Math.random() * 0.1;
        }
      }
    }
    const motion = this.targetMotion;
    if(!motion || motion.distance === 0 || motion.speed === 0) return;
    const cycle = motion.distance * 2;
    motion.progress = (motion.progress + motion.speed * dt) % cycle;
    const distance = motion.progress <= motion.distance ? motion.progress : cycle - motion.progress;
    this.target.position.lerpVectors(motion.from, motion.to, distance / motion.distance);
    this.updateDebugDirection();
  };
  // Muestra u oculta la pirámide de depuración que representa la luz focal.
  SpotLightController.prototype.setDebugVisible = function(visible){
    this.debugPyramid.visible = visible;
  };
  // Texto de depuración con la posición y el color RGB de la luz.
  SpotLightController.prototype.getDebugText = function(){
    const position = this.light.position;
    const color = this.light.color;
    const coordinates = '\nSpot: (' + position.x.toFixed(2) + ', ' + position.y.toFixed(2) + ', ' + position.z.toFixed(2) + ')';
    const rgb = '\nSpot RGB: (' + Math.round(color.r * 255) + ', ' + Math.round(color.g * 255) + ', ' + Math.round(color.b * 255) + ')';
    return coordinates + rgb;
  };
  window.SpotLightController = SpotLightController;
  window.LightControllers = window.LightControllers || {};
  window.LightControllers.spot = SpotLightController;
})();
