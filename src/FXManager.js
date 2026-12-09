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
      this.sounds[id] = { file: config.file, volume: volume };
    }
  }
  has(id) {
    return Object.prototype.hasOwnProperty.call(this.sounds, id);
  }
  isMuted() {
    return !this.musicManager || this.musicManager.muted;
  }
  // Devuelve el audio en reproducción (o null si está silenciado o no existe el FX).
  play(id, loop, speed) {
    if(!this.has(id) || this.isMuted()) return null;
    const config = this.sounds[id];
    const audio = new Audio(config.file);
    audio.volume = config.volume;
    audio.loop = !!loop;
    audio.playbackRate = speed || 1;
    audio.addEventListener('error', () => console.error('No se pudo cargar el FX ' + id + ': ' + audio.src, audio.error));
    this.active.add(audio);
    audio.addEventListener('ended', () => this.active.delete(audio));
    audio.play().catch((error) => {
      if(error.name !== 'AbortError' && error.name !== 'NotAllowedError') console.error('No se pudo reproducir el FX ' + id, error);
    });
    return audio;
  }
  // Detiene definitivamente un FX; ya no se reanudará con resumeAll.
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
  // Pausa los FX en reproducción mientras el juego está parado por un menú.
  pauseAll() {
    for(const audio of this.active){
      if(audio.paused) continue;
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
