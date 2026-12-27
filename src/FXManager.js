export class FXManager {
  constructor(settings, musicManager) {
    if(settings === undefined) settings = {};
    if(!settings || typeof settings !== 'object' || Array.isArray(settings)){
      throw new Error('GameSettings.json requiere fx como objeto de identificadores');
    }
    this.musicManager = musicManager;
    this.sounds = {};
    this.active = new Set();
    this.pausedByGame = new Set();
    for(const [id, config] of Object.entries(settings)){
      const volume = config && config.volume !== undefined ? config.volume : 1;
      if(!config || typeof config.file !== 'string' || !config.file.trim()
        || typeof volume !== 'number' || !Number.isFinite(volume) || volume < 0 || volume > 1){
        throw new Error('GameSettings.json requiere fx.' + id + '.file y un volumen entre 0 y 1');
      }
      const priority = config && config.priority !== undefined ? config.priority : 2;
      const audio = new Audio(config.file);
      audio.volume = volume;
      audio.priority = priority;
      audio.preload = 'auto';
      audio.addEventListener('error', () => console.error('No se pudo cargar el FX ' + id + ': ' + audio.src, audio.error));
      audio.addEventListener('ended', () => {
        this.active.delete(audio);
        this.pausedByGame.delete(audio);
      });
      this.sounds[id] = audio;
    }
  }
  has(id) {
    return Object.prototype.hasOwnProperty.call(this.sounds, id);
  }
  isMuted() {
    return !this.musicManager || this.musicManager.muted;
  }
  // Reutiliza el audio preparado en el constructor.
  play(id, loop, speed) {
    if(!this.has(id) || this.isMuted()) return null;
    const audio = this.sounds[id];
    // Ignora nuevas solicitudes mientras el FX siga activo (incluso pausado por el juego).
    if(this.active.has(audio)) return audio;
    audio.currentTime = 0;
    audio.loop = !!loop;
    audio.playbackRate = speed || 1;
    this.pausedByGame.delete(audio);
    this.active.add(audio);
    audio.play().catch((error) => {
      if(error.name !== 'AbortError' && error.name !== 'NotAllowedError') 
        console.error('No se pudo reproducir el FX ' + id, error);
      if(audio.paused){
        this.active.delete(audio);
        this.pausedByGame.delete(audio);
      }
    });
    console.log('Playing FX:', id);
    return audio;
  }
  // Detiene definitivamente un FX; ya no se reanudara con resumeAll.
  stop(audio) {
    if(!audio) return;
    this.active.delete(audio);
    this.pausedByGame.delete(audio);
    audio.pause();
  }
  stopAll() {
    for(const audio of this.active) this.stop(audio);
    this.pausedByGame.clear();
  }

  pauseAll() {
    for (const audio of this.active) {
        // No pausar los sonidos de prioridad 1 definido en el Settings
        if (audio.priority === 1) continue;

        if (audio.paused) continue;
        audio.pause();
        this.pausedByGame.add(audio);
    }
}

  resumeAll() {
    for(const audio of this.pausedByGame){
      if(this.active.has(audio) && !this.isMuted()) audio.play().catch(() => {});
    }
    this.pausedByGame.clear();
  }
}
