// Gestiona la navegación de una entidad mediante las teclas de dirección.
(function(){
  function NavigationCharacteristic(){
    this.enabled = false;
    this.keys = { ArrowUp:false, ArrowDown:false, ArrowLeft:false, ArrowRight:false };
    this.keyOrder = [];
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }
  // Activa o desactiva la respuesta a las teclas de dirección.
  NavigationCharacteristic.prototype.setEnabled = function(enabled){
    this.enabled = enabled;
    if(!enabled) this.clear();
  };
  // Registra una tecla de dirección pulsada.
  NavigationCharacteristic.prototype.onKeyDown = function(event){
    if(!this.enabled || !Object.prototype.hasOwnProperty.call(this.keys, event.key)) return;
    if(!this.keys[event.key]) this.keyOrder.push(event.key);
    this.keys[event.key] = true;
  };
  // Libera una tecla de dirección cuando deja de pulsarse.
  NavigationCharacteristic.prototype.onKeyUp = function(event){
    if(!Object.prototype.hasOwnProperty.call(this.keys, event.key)) return;
    this.keys[event.key] = false;
    this.keyOrder = this.keyOrder.filter(function(key){ return key !== event.key; });
  };
  // Borra todas las teclas retenidas, por ejemplo al abrir un menú.
  NavigationCharacteristic.prototype.clear = function(){
    for(const key of Object.keys(this.keys)) this.keys[key] = false;
    this.keyOrder = [];
  };
  // Devuelve el vector de movimiento solicitado por las teclas actuales.
  NavigationCharacteristic.prototype.getDirection = function(){
    const direction = new THREE.Vector3();
    if(!this.enabled) return direction;
    const key = this.keyOrder[this.keyOrder.length - 1];
    if(key === 'ArrowUp') direction.z = -1;
    if(key === 'ArrowDown') direction.z = 1;
    if(key === 'ArrowLeft') direction.x = -1;
    if(key === 'ArrowRight') direction.x = 1;
    return direction;
  };
  NavigationCharacteristic.prototype.turnToDirection = function(entity, direction){
    if(direction.lengthSq() === 0 || !entity.has('view3d')) return;
    const rotation = entity.instance.rotation || {};
    const modelRotationY = THREE.MathUtils.degToRad(Number(rotation.y) || 0);
    entity.group.rotation.y = Math.atan2(direction.x, direction.z) - modelRotationY;
  };
  // Mueve una entidad navegable no controlada por el bucle principal, aplicando colisiones y gravedad.
  NavigationCharacteristic.prototype.update = function(game, entity, dt){
    const move = this.getDirection();
    const facing = move.clone();
    const position = entity.getPosition();
    const speed = entity.characteristics.movement.speed;
    const nextX = position.x + move.x * speed * dt;
    const nextZ = position.z + move.z * speed * dt;
    if(game._entityCollides(nextX, position.z, entity, undefined, 'apply')) move.x = 0;
    if(game._entityCollides(position.x, nextZ, entity, undefined, 'apply')) move.z = 0;
    entity.update(move, dt, GravityCharacteristic.getGroundY(game, entity, dt, nextX, nextZ), facing);
  };
  window.NavigationCharacteristic = NavigationCharacteristic;
})();
