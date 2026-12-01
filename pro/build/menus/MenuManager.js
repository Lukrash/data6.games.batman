import { Menu } from './Menu.js';
export class MenuManager {
    manifestUrl;
    menus;
    constructor(manifestUrl) {
        this.manifestUrl = manifestUrl;
        this.menus = new Map();
    }
    async load() {
        const manifestResponse = await fetch(this.manifestUrl);
        if (!manifestResponse.ok)
            throw new Error('No se pudo cargar el manifiesto de menús');
        const manifest = await manifestResponse.json();
        const menuEntries = Array.isArray(manifest.menus) ? manifest.menus : [];
        const manifestUrl = new URL(this.manifestUrl, window.location.href);
        const menuConfigs = await Promise.all(menuEntries.map(async (entry) => {
            const file = window.IsMobileDevice && entry.mobileFile ? entry.mobileFile : entry.file;
            const response = await fetch(new URL(file, manifestUrl));
            if (!response.ok)
                throw new Error('No se pudo cargar el menú: ' + entry.id);
            return { id: entry.id, file: file, config: await response.json() };
        }));
        for (const menu of menuConfigs) {
            const instance = new Menu(menu.config, new URL(menu.file, manifestUrl));
            instance.setAction('goToMenu', (parameters) => this.goToMenu(parameters.menu));
            this.register(menu.id, instance);
        }
        return this;
    }
    register(id, menu) { this.menus.set(id, menu); }
    get(id) { return this.menus.get(id); }
    setAction(actionName, handler) {
        for (const menu of this.menus.values())
            menu.setAction(actionName, handler);
    }
    goToMenu(menuName) {
        const target = this.get(menuName);
        if (!target)
            throw new Error('Menú no encontrado: ' + menuName);
        for (const menu of this.menus.values())
            menu.hide();
        target.show();
    }
}
