// Gestiona ambas cámaras (ortográfica y perspectiva), los OrbitControls y la alternancia entre vistas.
(function(){
  if(typeof OrthographicCameraController === 'undefined') return console.error('OrthographicCameraController no encontrado para CameraManager');
  if(typeof PerspectiveCameraController === 'undefined') return console.error('PerspectiveCameraController no encontrado para CameraManager');

  function CameraManager(renderer, level){
    const aspect = window.innerWidth / window.innerHeight;
    const distances = this._getLevelDistances(level);
    const target = this._getLevelTarget(level);
    this.orthographicElevation = this._getOrthographicElevation(level);
    this.orthographic = new OrthographicCameraController(aspect, distances.orthographic);
    this.perspective = new PerspectiveCameraController(aspect, distances.perspective);
    this.isPerspective = false;
    this.camera = this.orthographic.camera;
    this.camera.position.copy(target).add(this._withOrthographicElevation(new THREE.Vector3(20,20,20), this.orthographicElevation)); this.camera.lookAt(target);
    this.perspective.camera.position.copy(this.camera.position); this.perspective.camera.lookAt(target);

    if(typeof OrbitControls === 'undefined') throw new Error('OrbitControls local no encontrado');
    this.controls = new OrbitControls(this.camera, renderer.domElement);
    this.controls.enableRotate = false; this.controls.enablePan = false; this.controls.enableZoom = false; this.controls.target.copy(target); this.controls.update();
    this.controls.enabled = false;
  }
  CameraManager.prototype._getLevelCameraConfigs = function(level){
    if(Array.isArray(level && level.cameras)) return level.cameras;
    const legacy = (level && level.cameras) || {};
    return [
      { type:'orthographic', distance:legacy.orthographicDistance || legacy.distance, elevation:legacy.orthographicElevation, target:legacy.target },
      { type:'perspective', distance:legacy.perspectiveDistance || legacy.distance, target:legacy.target }
    ];
  };
  CameraManager.prototype._getCameraConfig = function(level, type){
    return this._getLevelCameraConfigs(level).find(function(config){ return config.type === type; }) || {};
  };
  // Lee la distancia de cada perfil, con valores por defecto si un tipo no está declarado.
  CameraManager.prototype._getLevelDistances = function(level){
    const orthographic = this._getCameraConfig(level, 'orthographic');
    const perspective = this._getCameraConfig(level, 'perspective');
    return {
      orthographic: Number(orthographic.distance) || 12,
      perspective: Number(perspective.distance) || 12
    };
  };
  CameraManager.prototype._getOrthographicElevation = function(level){
    const value = Number(this._getCameraConfig(level, 'orthographic').elevation);
    return Number.isFinite(value) ? Math.max(1, Math.min(89, value)) : 35.26438968;
  };
  CameraManager.prototype._withOrthographicElevation = function(offset, elevation){
    const horizontalDistance = Math.hypot(offset.x, offset.z);
    offset.y = horizontalDistance * Math.tan(THREE.MathUtils.degToRad(elevation));
    return offset;
  };
  CameraManager.prototype._getLevelTarget = function(level){
    const target = this._getCameraConfig(level, 'orthographic').target || this._getCameraConfig(level, 'perspective').target || {};
    return new THREE.Vector3(Number(target.x) || 0, Number(target.y) || 0, Number(target.z) || 0);
  };
  // Aplica las distancias y el objetivo configurados por el nivel activo.
  CameraManager.prototype.applyLevelDistances = function(level){
    const distances = this._getLevelDistances(level);
    const offset = this.camera.position.clone().sub(this.controls.target);
    const target = this._getLevelTarget(level);
    this.orthographicElevation = this._getOrthographicElevation(level);
    this.controls.target.copy(target);
    this.orthographic.size = distances.orthographic;
    this.perspective.distance = distances.perspective;
    const orthographicOffset = this._withOrthographicElevation(offset.clone(), this.orthographicElevation);
    this.orthographic.camera.position.copy(target).add(orthographicOffset);
    this.orthographic.camera.lookAt(target);
    if(this.isPerspective) this.perspective.applyDistance(target, offset);
    else this.camera.position.copy(target).add(orthographicOffset);
    this.camera.lookAt(target);
  };
  // Alterna entre la vista isométrica ortográfica y la vista con perspectiva.
  CameraManager.prototype.toggleProjection = function(){
    const target = this.controls.target.clone();
    const position = this.camera.position.clone();
    this.isPerspective = !this.isPerspective;
    this.camera = this.isPerspective ? this.perspective.camera : this.orthographic.camera;
    if(this.isPerspective) this.perspective.applyDistance(target, position.clone().sub(target));
    else this.camera.position.copy(target).add(this._withOrthographicElevation(position.clone().sub(target), this.orthographicElevation));
    this.camera.lookAt(target);
    this.controls.object = this.camera;
    this.controls.target.copy(target);
    this.onResize();
    this.controls.update();
  };
  // Acerca o aleja la cámara activa dentro de los límites permitidos.
  CameraManager.prototype.zoom = function(direction){
    if(this.isPerspective){
      this.perspective.zoom(direction, this.controls.target);
      this.controls.update();
      return;
    }
    this.orthographic.zoom(direction, this._aspect());
  };
  // Gira la cámara activa 90 grados alrededor del objetivo enfocado.
  CameraManager.prototype.rotate = function(direction){
    const target = this.controls.target;
    const offset = this.camera.position.clone().sub(target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), direction * Math.PI / 2);
    this.camera.position.copy(target).add(offset);
    this.camera.lookAt(target);
    this.controls.update();
  };
  // Devuelve la cámara activa a su posición y objetivo originales.
  CameraManager.prototype.reset = function(){
    const isoOffset = new THREE.Vector3(20,20,20);
    // En perspectiva se conserva el zoom actual y solo se restaura la orientación.
    if(this.isPerspective && this.controls && this.controls.target) this.perspective.applyDistance(this.controls.target, isoOffset);
    else if(this.controls && this.controls.target) this.camera.position.copy(this.controls.target).add(this._withOrthographicElevation(isoOffset, this.orthographicElevation));
    else this.camera.position.set(20,20,20);
    if(this.controls && this.controls.target) this.camera.lookAt(this.controls.target);
    if(this.controls && this.controls.update) this.controls.update();
  };
  // Actualiza la proyección de la cámara activa al cambiar el tamaño de la ventana.
  CameraManager.prototype.onResize = function(){
    const aspect = this._aspect();
    if(this.isPerspective) this.perspective.onResize(aspect);
    else this.orthographic.updateFrustum(aspect);
  };
  // Distancia mostrada en el overlay de depuración para la cámara activa.
  CameraManager.prototype.getDebugDistance = function(){
    return this.isPerspective ? this.camera.position.distanceTo(this.controls.target) : this.orthographic.size;
  };
  CameraManager.prototype._aspect = function(){ return window.innerWidth / window.innerHeight; };
  window.CameraManager = CameraManager;
})();
