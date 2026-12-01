import { resolveDeviceConfig } from '../ui/DeviceConfig.js';
export class Menu {
    config;
    configUrl;
    actions;
    element;
    entities;
    entityElements;
    constructor(config, configUrl) {
        config = resolveDeviceConfig(config);
        this.config = config;
        this.configUrl = configUrl;
        this.actions = {};
        this.element = document.createElement('div');
        this.element.id = config.id;
        this.element.className = 'menu';
        this.element.setAttribute('aria-hidden', 'true');
        this.applyPosition(this.element, config.position);
        if (config.background)
            this.createBackground(config.background);
        this.entities = config.entities || [];
        this.entityElements = new Map();
        for (const entity of this.entities)
            this.createEntity(entity);
        document.body.appendChild(this.element);
        if (config.visibleInitially)
            this.show();
    }
    createEntity(entity) {
        if (entity.hidden)
            return;
        const element = document.createElement(entity.type === 'image' ? 'img' : entity.type === 'button' ? 'button' : entity.type === 'text' ? 'p' : 'div');
        if (entity.hiddenInitially)
            element.hidden = true;
        element.id = entity.id;
        if (entity.type === 'button') {
            element.type = 'button';
            element.textContent = entity.label || '';
            element.addEventListener('click', () => this.runAction(entity.action));
        }
        else if (entity.type === 'image') {
            if (!entity.src)
                throw new Error('La imagen del menú no tiene una ruta src: ' + (entity.id || 'sin id'));
            element.src = new URL(entity.src, this.configUrl || window.location.href).href;
            element.alt = entity.alt || '';
            //Si la imagen tiene accion
            if (entity.action) {
                console.log('La imagen tiene acción:' + entity.src);
                element.style.cursor = 'pointer';
                element.addEventListener('click', () => this.runAction(entity.action));
            }
        }
        else
            element.textContent = entity.text || entity.label || '';
        this.applyPosition(element, entity.position);
        if (entity.zIndex !== undefined)
            element.style.zIndex = entity.zIndex;
        if (entity.opacity !== undefined)
            element.style.opacity = entity.opacity;
        if (entity.type === 'image') {
            element.draggable = false;
            element.style.objectFit = entity.objectFit || entity.fit || '';
            element.style.objectPosition = entity.objectPosition || '';
        }
        if (entity.width !== undefined)
            element.style.width = entity.width;
        if (entity.height !== undefined)
            element.style.height = entity.height;
        if (entity.fontFamily !== undefined)
            element.style.fontFamily = entity.fontFamily;
        if (entity.fontSize !== undefined)
            element.style.fontSize = entity.fontSize;
        if (entity.fontWeight !== undefined)
            element.style.fontWeight = entity.fontWeight;
        if (entity.color !== undefined)
            element.style.color = entity.color;
        if (entity.textAlign !== undefined)
            element.style.textAlign = entity.textAlign;
        if (entity.lineHeight !== undefined)
            element.style.lineHeight = entity.lineHeight;
        if (entity.whiteSpace !== undefined)
            element.style.whiteSpace = entity.whiteSpace;
        this.element.appendChild(element);
        if (entity.id)
            this.entityElements.set(entity.id, element);
    }
    createBackground(background) {
        const image = typeof background === 'string' ? { src: background } : background;
        if (!image || !image.src)
            throw new Error('El fondo del menú no tiene una ruta src');
        const element = document.createElement('img');
        element.className = 'menu-background';
        element.src = new URL(image.src, this.configUrl || window.location.href).href;
        element.alt = image.alt || '';
        element.draggable = false;
        element.style.objectFit = image.objectFit || image.fit || 'cover';
        element.style.objectPosition = image.objectPosition || 'center';
        if (image.opacity !== undefined)
            element.style.opacity = image.opacity;
        if (image.width !== undefined)
            element.style.width = image.width;
        if (image.height !== undefined)
            element.style.height = image.height;
        this.element.appendChild(element);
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
    setAction(actionName, handler) { this.actions[actionName] = handler; }
    setEntityVisible(entityId, visible) {
        const element = this.entityElements.get(entityId);
        if (!element)
            throw new Error('Elemento de menú no encontrado: ' + entityId);
        element.hidden = !visible;
    }
    runAction(action) {
        this.hide();
        const actionName = typeof action === 'string' ? action : action && action.name;
        const parameters = typeof action === 'object' ? action : {};
        if (typeof this.actions[actionName] === 'function')
            this.actions[actionName](parameters);
    }
    show() { this.element.classList.add('visible'); this.element.setAttribute('aria-hidden', 'false'); }
    hide() { this.element.classList.remove('visible'); this.element.setAttribute('aria-hidden', 'true'); }
}
