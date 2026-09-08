// Gestiona las vidas de una entidad.
(function(){
  function LifeCharacteristic(options){
    options = options || {};
    this.maxLives = Math.max(0, Number(options.lives !== undefined ? options.lives : options.maxLives) || 0);
    this.currentLives = this.maxLives;
  }
  // Reduce las vidas actuales sin bajar de cero.
  LifeCharacteristic.prototype.lose = function(amount){
    this.currentLives = Math.max(0, this.currentLives - (amount || 1));
    return this.currentLives;
  };
  // Restaura las vidas al valor configurado.
  LifeCharacteristic.prototype.reset = function(){ this.currentLives = this.maxLives; };
  // Indica si la entidad conserva al menos una vida.
  LifeCharacteristic.prototype.isAlive = function(){ return this.currentLives > 0; };
  window.LifeCharacteristic = LifeCharacteristic;
})();
