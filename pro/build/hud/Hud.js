import { resolveDeviceConfig } from '../ui/DeviceConfig.js';
// Interfaz en pantalla durante la partida; sus elementos se posicionan igual que los de los menús.
export class Hud {
    configUrl;
    elements;
    element;
    visible;
    constructor(configUrl) {
        this.configUrl = configUrl;
        this.elements = [];
        this.element = null;
        this.visible = false;
    }
    async load() {
        const response = await fetch(this.configUrl);
        if (!response.ok)
            throw new Error('No se pudo cargar el HUD');
        const config = resolveDeviceConfig(await response.json());
        const baseUrl = new URL(this.configUrl, window.location.href);
        this.element = document.createElement('div');
        this.element.id = config.id || 'hud';
        this.element.className = 'hud';
        this.element.setAttribute('aria-hidden', 'true');
        for (const entity of config.elements || [])
            this.createElement(entity, baseUrl);
        document.body.appendChild(this.element);
        return this;
    }
    createElement(entity, baseUrl) {
        if (entity.hidden)
            return;
        const element = document.createElement(entity.type === 'image' ? 'img' : entity.type === 'text' ? 'p' : 'div');
        element.id = entity.id;
        if (entity.type === 'image') {
            element.src = new URL(entity.src, baseUrl).href;
            element.alt = entity.alt || '';
        }
        this.applyPosition(element, entity.position);
        if (entity.width !== undefined)
            element.style.width = entity.width;
        if (entity.height !== undefined)
            element.style.height = entity.height;
        if (entity.fontSize !== undefined)
            element.style.fontSize = entity.fontSize;
        if (entity.fontWeight !== undefined)
            element.style.fontWeight = entity.fontWeight;
        if (entity.color !== undefined)
            element.style.color = entity.color;
        this.element.appendChild(element);
        this.elements.push({ element: element, template: entity.type === 'text' ? (entity.text || '') : null, last: null });
    }
    applyPosition(element, position) {
        if (!element || !position)
            return;
        if (position.x !== undefined)
            element.style.left = position.x;
        if (position.y !== undefined)
            element.style.top = position.y;
        if (position.anchorX !== undefined || position.anchorY !== undefined) {
            const anchorX = position.anchorX || 0;
            const anchorY = position.anchorY || 0;
            const formatAnchor = function (value) { return typeof value === 'string' ? '-' + value : (-value) + '%'; };
            element.style.transform = `translate(${formatAnchor(anchorX)}, ${formatAnchor(anchorY)})`;
        }
        if (position.x !== undefined || position.y !== undefined)
            element.style.position = 'absolute';
    }
    // Sustituye los marcadores {nombre} de cada texto por los valores actuales.
    update(values) {
        for (const item of this.elements) {
            if (item.template === null)
                continue;
            const text = item.template.replace(/\{(\w+)\}/g, function (match, key) { return values && values[key] !== undefined ? String(values[key]) : '-'; });
            if (text !== item.last) {
                item.element.textContent = text;
                item.last = text;
            }
        }
    }
    setImageState(id, active) {
        const item = this.elements.find(function (entry) { return entry.element.id === id; });
        if (item)
            item.element.classList.toggle('active', !!active);
    }
    setVisible(visible) {
        if (!this.element || visible === this.visible)
            return;
        this.visible = visible;
        this.element.classList.toggle('visible', visible);
        this.element.setAttribute('aria-hidden', visible ? 'false' : 'true');
    }
}
