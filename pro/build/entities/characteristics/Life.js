// Gestiona las vidas de una entidad.
(function () {
    class LifeCharacteristic {
        currentLives;
        maxLives;
        constructor(options) {
            options = options || {};
            this.maxLives = Math.max(0, Number(options.lives !== undefined ? options.lives : options.maxLives) || 0);
            this.currentLives = this.maxLives;
        }
        lose(amount) {
            this.currentLives = Math.max(0, this.currentLives - (amount || 1));
            return this.currentLives;
        }
        reset() { this.currentLives = this.maxLives; }
        isAlive() { return this.currentLives > 0; }
    }
    // Reduce las vidas actuales sin bajar de cero.
    // Restaura las vidas al valor configurado.
    // Indica si la entidad conserva al menos una vida.
    window.LifeCharacteristic = LifeCharacteristic;
})();
