// Estadísticas de la partida: habitaciones visitadas, tiempo y objetos recogidos.
(function(){
  class RunStats {
    constructor(totals){
      this.totalRooms = (totals && totals.rooms) || 0;
      this.totalPowerUps = (totals && totals.powerUps) || 0;
      this.totalEasterEggs = (totals && totals.easterEggs) || 0;
      this.reset();
    }
    // Cuenta habitaciones y objetos de todos los niveles registrados.
    static countContent(levels, definitions){
      const names = Object.keys(levels || {});
      let powerUps = 0;
      let easterEggs = 0;
      for(const name of names){
        for(const instance of (levels[name].entities || [])){
          const definition = definitions && definitions[instance.type];
          if(definition && definition.type === 'easterEgg') easterEggs += 1;
          else if(instance.powerUp || (definition && definition.characteristics && definition.characteristics.powerUp)) powerUps += 1;
        }
      }
      return { rooms: names.length, powerUps: powerUps, easterEggs: easterEggs };
    }
    reset(){
      this.visitedRooms = new Set();
      this.collectedPowerUpKeys = new Set();
      this.collectedPowerUps = [];
      this.collectedEasterEggKeys = new Set();
      this.collectedEasterEggs = [];
      this.elapsedSeconds = 0;
    }
    // Suma solo tiempo de juego activo; el llamador excluye menús y cargas.
    addTime(dt){
      if(dt > 0) this.elapsedSeconds += dt;
    }
    visitRoom(levelName){
      if(levelName) this.visitedRooms.add(levelName);
    }
    // La clave evita contar dos veces el mismo PowerUp si reaparece tras morir.
    collectPowerUp(name, key){
      if(key !== undefined){
        if(this.collectedPowerUpKeys.has(key)) return;
        this.collectedPowerUpKeys.add(key);
      }
      if(name) this.collectedPowerUps.push(name);
    }
    collectEasterEgg(name, key){
      if(key !== undefined){
        if(this.collectedEasterEggKeys.has(key)) return;
        this.collectedEasterEggKeys.add(key);
      }
      if(name) this.collectedEasterEggs.push(name);
    }
    // 100% al visitar todas las habitaciones y recoger todos los objetos.
    getCompletionPercent(){
      const total = this.totalRooms + this.totalPowerUps + this.totalEasterEggs;
      if(total <= 0) return 0;
      const done = Math.min(this.visitedRooms.size, this.totalRooms) + Math.min(this.collectedPowerUps.length, this.totalPowerUps)
        + Math.min(this.collectedEasterEggs.length, this.totalEasterEggs);
      return Math.round(done / total * 100);
    }
    formatTime(){
      const total = Math.floor(this.elapsedSeconds);
      const pad = function(value){ return String(value).padStart(2, '0'); };
      return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
    }
    getSummary(){
      return {
        visitedRooms: Array.from(this.visitedRooms),
        roomCount: this.visitedRooms.size,
        totalRooms: this.totalRooms,
        elapsedSeconds: this.elapsedSeconds,
        elapsedTime: this.formatTime(),
        powerUps: this.collectedPowerUps.slice(),
        powerUpCount: this.collectedPowerUps.length,
        totalPowerUps: this.totalPowerUps,
        easterEggs: this.collectedEasterEggs.slice(),
        easterEggCount: this.collectedEasterEggs.length,
        totalEasterEggs: this.totalEasterEggs,
        completionPercent: this.getCompletionPercent()
      };
    }
    getSnapshot(){
      return {
        visitedRooms: Array.from(this.visitedRooms),
        collectedPowerUpKeys: Array.from(this.collectedPowerUpKeys),
        collectedPowerUps: this.collectedPowerUps.slice(),
        collectedEasterEggKeys: Array.from(this.collectedEasterEggKeys),
        collectedEasterEggs: this.collectedEasterEggs.slice(),
        elapsedSeconds: this.elapsedSeconds
      };
    }
    restore(snapshot){
      this.visitedRooms = new Set(snapshot.visitedRooms);
      this.collectedPowerUpKeys = new Set(snapshot.collectedPowerUpKeys);
      this.collectedPowerUps = snapshot.collectedPowerUps.slice();
      this.collectedEasterEggKeys = new Set(snapshot.collectedEasterEggKeys || []);
      this.collectedEasterEggs = (snapshot.collectedEasterEggs || []).slice();
      this.elapsedSeconds = snapshot.elapsedSeconds;
    }
  }
  window.RunStats = RunStats;
})();
