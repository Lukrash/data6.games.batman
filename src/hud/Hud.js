import { resolveDeviceConfig } from '../ui/DeviceConfig.js';

// Interfaz en pantalla durante la partida; sus elementos se posicionan igual que los de los menús.
export class Hud {
  constructor(configUrl, musicManager, layoutUrl = null) {
    this.configUrl = configUrl;
    this.musicManager = musicManager;
    this.layoutUrl = layoutUrl;
    this.elements = [];
    this.element = null;
    this.visible = false;
    this.powerUpImages = new Set();
    this.powerUpCounters = new Set();
  }
  async load() {
    const response = await fetch(this.configUrl);
    if(!response.ok) throw new Error('No se pudo cargar el HUD');
    let config = await response.json();
    if(this.layoutUrl){
      const layoutResponse = await fetch(this.layoutUrl);
      if(!layoutResponse.ok) throw new Error('No se pudo cargar el diseño del HUD');
      config = Object.assign({}, config, await layoutResponse.json());
    }
    config = resolveDeviceConfig(config);
    const baseUrl = new URL(this.layoutUrl || this.configUrl, window.location.href);
    this.element = document.createElement('div');
    this.element.id = config.id || 'hud';
    this.element.className = 'hud';
    this.element.setAttribute('aria-hidden', 'true');
    for(const entity of config.elements || []) this.createElement(entity, baseUrl, config);
    document.body.appendChild(this.element);
    return this;
  }
  createElement(entity, baseUrl, config) {
    if(entity.hidden) return;
    const frame = document.createElement('div');
    frame.className = entity.type === 'text' ? 'hud-item hud-item-text' : 'hud-item';
    frame.style.backgroundColor = config.backgroundColor || 'rgba(128, 128, 128, 0.5)';
    frame.style.borderColor = config.borderColor || '#000000';
    const element = document.createElement(entity.type === 'image' ? 'img' : entity.type === 'text' ? 'p' : entity.type === 'sound-toggle' ? 'button' : 'div');
    element.id = entity.id;
    if(entity.type === 'image'){
      element.src = new URL(entity.src, baseUrl).href; element.alt = entity.alt || '';
    } else if(entity.type === 'sound-toggle'){
      if(!this.musicManager) throw new Error('MusicManager no encontrado para el control de sonido del HUD');
      element.type = 'button';
      const icon = document.createElement('img');
      icon.alt = '';
      element.appendChild(icon);
      const update = () => {
        element.setAttribute('aria-pressed', String(!this.musicManager.muted));
        element.setAttribute('aria-label', this.musicManager.muted ? 'Activar sonido' : 'Silenciar sonido');
        icon.src = new URL(this.musicManager.muted ? entity.srcInactive : entity.srcActive, baseUrl).href;
      };
      this.updateSoundToggle = update;
      element.addEventListener('click', () => {
        this.musicManager.setMuted(!this.musicManager.muted);
        update();
      });
      element.addEventListener('keydown', (event) => {
        if(event.key === 'Enter' || event.key === ' ') event.stopPropagation();
      });
      update();
    }
    this.applyPosition(frame, entity.position);
    if(entity.width !== undefined) frame.style.width = entity.width;
    else if(entity.height !== undefined) frame.style.width = entity.height;
    if(entity.fontSize !== undefined) frame.style.fontSize = element.style.fontSize = entity.fontSize;
    if(entity.fontWeight !== undefined) element.style.fontWeight = entity.fontWeight;
    if(entity.color !== undefined) element.style.color = entity.color;
    frame.appendChild(element);
    this.element.appendChild(frame);
    this.elements.push({
      element: element, frame: frame,
      backgroundColor: config.backgroundColor || 'rgba(128, 128, 128, 0.5)',
      activeBackgroundColor: config.activeBackgroundColor || 'rgba(255, 215, 0, 0.65)',
      template: entity.type === 'text' ? (entity.text || '') : null, last: null
    });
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
  // Sustituye los marcadores {nombre} de cada texto por los valores actuales.
  update(values) {
    for(const item of this.elements){
      if(item.template === null) continue;
      const text = item.template.replace(/\{(\w+)\}/g, function(match, key){ return values && values[key] !== undefined ? values[key] : '-'; });
      if(text !== item.last){ item.element.textContent = text; item.last = text; }
    }
  }
  setImageState(id, active) {
    const item = this.elements.find(function(entry){ return entry.element.id === id; });
    if(item){
      item.element.classList.toggle('active', !!active);
      item.frame.style.backgroundColor = active ? item.activeBackgroundColor : item.backgroundColor;
    }
  }
  updatePowerUps(effects) {
    const images = new Set();
    const counters = new Map();
    for(const effect of effects){
      const id = effect.entry.hudId;
      if(!id) continue;
      if(effect.fixed){
        this.powerUpImages.add(id);
        images.add(id);
      } else {
        this.powerUpCounters.add(id);
        const remaining = Math.max(0, Math.ceil(effect.remaining - 1e-9));
        counters.set(id, Math.max(counters.get(id) || 0, remaining));
      }
    }
    for(const id of this.powerUpImages) this.setImageState(id, images.has(id));
    for(const id of this.powerUpCounters){
      const item = this.elements.find(function(entry){ return entry.element.id === id && entry.template !== null; });
      if(!item) continue;
      const text = String(counters.get(id) || 0);
      if(item.last !== text){ item.element.textContent = text; item.last = text; }
    }
  }
  setVisible(visible) {
    if(visible && this.updateSoundToggle) this.updateSoundToggle();
    if(!this.element || visible === this.visible) return;
    this.visible = visible;
    this.element.classList.toggle('visible', visible);
    this.element.setAttribute('aria-hidden', visible ? 'false' : 'true');
  }
}
