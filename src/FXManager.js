export class FXManager {
  constructor(settings, musicManager) {
    if(settings === undefined) settings = {};
    if(!settings || typeof settings !== 'object' || Array.isArray(settings)){
      throw new Error('GameSettings.json requiere fx como objeto de identificadores');
    }
    this.musicManager = musicManager;
    this.sounds = {};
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
    audio.play().catch((error) => {
      if(error.name !== 'AbortError' && error.name !== 'NotAllowedError') console.error('No se pudo reproducir el FX ' + id, error);
    });
    return audio;
  }
}
