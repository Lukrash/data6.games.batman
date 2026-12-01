(function () {
    class SpeedCharacteristic {
        constructor() { }
        static isEnabled(value) { return value !== false; }
        static getMultiplier(entity) {
            return entity.has('speed') ? 2 : 1;
        }
    }
    window.SpeedCharacteristic = SpeedCharacteristic;
})();
