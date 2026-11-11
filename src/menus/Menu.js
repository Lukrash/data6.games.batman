import { resolveDeviceConfig } from '../ui/DeviceConfig.js';

export class Menu {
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
    this.entities = config.entities || [];
    this.entityElements = new Map();
    for(const entity of this.entities) this.createEntity(entity);
    document.body.appendChild(this.element);
    if(config.visibleInitially) this.show();
  }
  createEntity(entity) {
    if(entity.hidden) return;
    const element = document.createElement(entity.type === 'image' ? 'img' : entity.type === 'button' ? 'button' : entity.type === 'text' ? 'p' : 'div');
    if(entity.hiddenInitially) element.hidden = true;
    element.id = entity.id;
    if(entity.type === 'button'){
      element.type = 'button'; element.textContent = entity.label || ''; element.addEventListener('click', () => this.runAction(entity.action));
    } else if(entity.type === 'image'){
      element.src = new URL(entity.src, this.configUrl || window.location.href).href; element.alt = entity.alt || '';
    } else element.textContent = entity.text || entity.label || '';
    this.applyPosition(element, entity.position);
    if(entity.width !== undefined) element.style.width = entity.width;
    if(entity.height !== undefined) element.style.height = entity.height;
    if(entity.fontSize !== undefined) element.style.fontSize = entity.fontSize;
    if(entity.fontWeight !== undefined) element.style.fontWeight = entity.fontWeight;
    if(entity.color !== undefined) element.style.color = entity.color;
    this.element.appendChild(element);
    if(entity.id) this.entityElements.set(entity.id, element);
  }
  applyPosition(element, position) {
    if(!element || !position) return;
    if(position.x !== undefined) element.style.left = position.x;
    if(position.y !== undefined) element.style.top = position.y;
    if(position.anchorX !== undefined || position.anchorY !== undefined){
      const anchorX = position.anchorX || 0; const anchorY = position.anchorY || 0;
      const formatAnchor = function(value){ return typeof value === 'string' ? '-' + value : (-value) + '%'; };
      element.style.transform = `translate(${formatAnchor(anchorX)}, ${formatAnchor(anchorY)})`;
    }
    if(position.x !== undefined || position.y !== undefined) element.style.position = 'absolute';
  }
  setAction(actionName, handler) { this.actions[actionName] = handler; }
  setEntityVisible(entityId, visible) {
    const element = this.entityElements.get(entityId);
    if(!element) throw new Error('Elemento de menú no encontrado: ' + entityId);
    element.hidden = !visible;
  }
  runAction(action) {
    this.hide();
    const actionName = typeof action === 'string' ? action : action && action.name;
    const parameters = typeof action === 'object' ? action : {};
    if(typeof this.actions[actionName] === 'function') this.actions[actionName](parameters);
  }
  show() { this.element.classList.add('visible'); this.element.setAttribute('aria-hidden', 'false'); }
  hide() { this.element.classList.remove('visible'); this.element.setAttribute('aria-hidden', 'true'); }
}
