// Gestiona la navegación de una entidad mediante las teclas de dirección.
(function(){
  function NavigationCharacteristic(){
    this.enabled = false;
    this.keys = { ArrowUp:false, ArrowDown:false, ArrowLeft:false, ArrowRight:false };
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
    if(this.enabled && Object.prototype.hasOwnProperty.call(this.keys, event.key)) this.keys[event.key] = true;
  };
  // Libera una tecla de dirección cuando deja de pulsarse.
  NavigationCharacteristic.prototype.onKeyUp = function(event){
    if(Object.prototype.hasOwnProperty.call(this.keys, event.key)) this.keys[event.key] = false;
  };
  // Borra todas las teclas retenidas, por ejemplo al abrir un menú.
  NavigationCharacteristic.prototype.clear = function(){
    for(const key of Object.keys(this.keys)) this.keys[key] = false;
  };
  // Devuelve el vector de movimiento solicitado por las teclas actuales.
  NavigationCharacteristic.prototype.getDirection = function(){
    const direction = new THREE.Vector3();
    if(!this.enabled) return direction;
    if(this.keys.ArrowUp) direction.z -= 1;
    if(this.keys.ArrowDown) direction.z += 1;
    if(this.keys.ArrowLeft) direction.x -= 1;
    if(this.keys.ArrowRight) direction.x += 1;
    return direction;
  };
  window.NavigationCharacteristic = NavigationCharacteristic;
})();
