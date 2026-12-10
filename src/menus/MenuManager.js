import { Menu } from './Menu.js';

export class MenuManager {
  constructor(manifestUrl, musicManager) {
    this.manifestUrl = manifestUrl;
    this.musicManager = musicManager;
    this.menus = new Map();
  }
  async load() {
    const manifestResponse = await fetch(this.manifestUrl);
    if(!manifestResponse.ok) throw new Error('No se pudo cargar el manifiesto de menús');
    const manifest = await manifestResponse.json();
    const menuEntries = Array.isArray(manifest.menus) ? manifest.menus : [];
    const manifestUrl = new URL(this.manifestUrl, window.location.href);
    const menuConfigs = await Promise.all(menuEntries.map(async (entry) => {
      const file = window.IsMobileDevice && entry.mobileFile ? entry.mobileFile : entry.file;
      const response = await fetch(new URL(file, manifestUrl));
      if(!response.ok) throw new Error('No se pudo cargar el menú: ' + entry.id);
      return { id: entry.id, file: file, config: await response.json() };
    }));
    for(const menu of menuConfigs){
      const instance = new Menu(menu.config, new URL(menu.file, manifestUrl),
        this.musicManager ? () => {
          if(menu.config.music) this.musicManager.play(menu.config.music);
          else this.musicManager.stop();
        } : null);
      instance.setAction('goToMenu', (parameters) => this.goToMenu(parameters.menu));
      if(menu.id === 'Audio'){
        if(!this.musicManager) throw new Error('MusicManager no encontrado para el menú Audio');
        instance.setAction('enableAudio', (parameters) => {
          this.musicManager.setMuted(false);
          this.goToMenu(parameters.menu);
        });
        instance.setAction('disableAudio', (parameters) => {
          this.musicManager.setMuted(true);
          this.goToMenu(parameters.menu);
        });
      }
      this.register(menu.id, instance);
    }
    return this;
  }
  register(id, menu) { this.menus.set(id, menu); }
  get(id) { return this.menus.get(id); }
  setAction(actionName, handler) {
    for(const menu of this.menus.values()) menu.setAction(actionName, handler);
  }
  hideAll() {
    for(const menu of this.menus.values()) menu.hide();
  }
  goToMenu(menuName) {
    const target = this.get(menuName);
    if(!target) throw new Error('Menú no encontrado: ' + menuName);
    this.hideAll();
    target.show();
  }
}
