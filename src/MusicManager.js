export class MusicManager {
  constructor(settings) {
    this.tracks = {};
    for(const name of ['menu', 'game']){
      const config = settings && settings[name];
      if(!config || typeof config.file !== 'string' || !config.file.trim()
        || typeof config.volume !== 'number' || !Number.isFinite(config.volume)
        || config.volume < 0 || config.volume > 1){
        throw new Error('GameSettings.json requiere music.' + name + '.file y un volumen entre 0 y 1');
      }
      const track = new Audio(config.file);
      track.volume = config.volume;
      track.loop = true;
      track.muted = true;
      track.addEventListener('error', () => console.error('No se pudo cargar la música de ' + name + ': ' + track.src, track.error));
      this.tracks[name] = track;
    }
    this.current = null;
    this.muted = true;
    this.generation = 0;
    const retry = () => {
      if(!this.muted && this.current && this.current.paused && !this.current.error) this._play(this.current);
    };
    document.addEventListener('pointerdown', retry, true);
    document.addEventListener('keydown', retry, true);
  }
  setMuted(muted) {
    if(this.muted === muted) return;
    this.muted = muted;
    for(const track of Object.values(this.tracks)) track.muted = muted;
    this.generation++;
    if(this.current){
      if(muted) this.current.pause();
      else if(this.current.paused) this._play(this.current);
    }
  }
  play(name) {
    const track = this.tracks[name];
    if(!track) throw new Error('Música desconocida: ' + name);
    if(this.current === track) return;
    if(this.current) this.current.pause();
    this.current = track;
    this.generation++;
    if(!this.muted) this._play(track);
  }
  _play(track) {
    const generation = this.generation;
    track.play().catch((error) => {
      if(this.current !== track || this.generation !== generation || error.name === 'AbortError') return;
      if(error.name === 'NotAllowedError'){
        console.warn('La música comenzará tras una interacción con el juego.', error);
      } else {
        console.error('No se pudo reproducir la música: ' + track.src, error);
      }
    });
  }
}
