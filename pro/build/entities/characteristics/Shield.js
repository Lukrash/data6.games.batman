(function () {
    class ShieldCharacteristic {
        remaining;
        seconds;
        preservePowerUpStateOnReset = true;
        constructor(options) {
            const seconds = options && options.seconds !== undefined ? options.seconds : 99;
            if (typeof seconds !== 'number' || !Number.isFinite(seconds)
                || (seconds < 0 && seconds !== -1)) {
                throw new Error('Shield requiere seconds: -1 o un numero no negativo');
            }
            this.seconds = seconds;
            this.remaining = this.seconds;
        }
        update(dt) {
            if (this.remaining !== -1) {
                this.remaining = Math.max(0, this.remaining - dt);
                if (this.remaining < 1e-9)
                    this.remaining = 0;
            }
        }
        isExpired() { return this.remaining === 0; }
        getPowerUpOptions() { return { seconds: this.remaining }; }
        resetState() { this.remaining = this.seconds; }
        static isEnabled(value) { return value !== false; }
        static isProtecting(entity) {
            const shield = entity.getCharacteristic('shield');
            return !!shield && (shield.remaining === -1 || shield.remaining > 0);
        }
    }
    window.ShieldCharacteristic = ShieldCharacteristic;
})();
