import { Menu } from './Menu.js';

export class MenuManager {
  constructor(manifestUrl) {
    this.manifestUrl = manifestUrl;
    this.menus = new Map();
  }
  async load() {
    const manifestResponse = await fetch(this.manifestUrl);
    if(!manifestResponse.ok) throw new Error('No se pudo cargar el manifiesto de menús');
    const manifest = await manifestResponse.json();
    const menuEntries = Array.isArray(manifest.menus) ? manifest.menus : [];
    const manifestUrl = new URL(this.manifestUrl, window.location.href);
    const menuConfigs = await Promise.all(menuEntries.map(async (entry) => {
      const response = await fetch(new URL(entry.file, manifestUrl));
      if(!response.ok) throw new Error('No se pudo cargar el menú: ' + entry.id);
      return { id: entry.id, file: entry.file, config: await response.json() };
    }));
    for(const menu of menuConfigs) this.register(menu.id, new Menu(menu.config, new URL(menu.file, manifestUrl)));
    return this;
  }
  register(id, menu) { this.menus.set(id, menu); }
  get(id) { return this.menus.get(id); }
}
