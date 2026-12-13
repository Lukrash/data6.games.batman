import { resolveDeviceConfig } from '../ui/DeviceConfig.js';

export class Menu {
  constructor(config, configUrl, onShow) {
    config = resolveDeviceConfig(config);
    this.config = config;
    this.configUrl = configUrl;
    this.onShow = onShow;
    this.actions = {};
    this.timerId = null;
    this.element = document.createElement('div');
    this.element.id = config.id;
    this.element.className = 'menu';
    this.element.setAttribute('aria-hidden', 'true');
    this.element.addEventListener('click', () => {
      if(this.timerId !== null) this.runAction(this.config.timer.action);
    });
    this.onTimerKeyDown = (event) => {
      if(event.key !== ' ' || event.repeat || event.defaultPrevented) return;
      if(event.target && event.target.closest && event.target.closest('.menu-interactive')) return;
      event.preventDefault();
      this.runAction(this.config.timer.action);
    };
    this.applyPosition(this.element, config.position);
    // Color de fondo del menú (cualquier color CSS, p. ej. "rgba(5,6,12,0.1)" o "transparent").
    if(config.backgroundColor !== undefined) this.element.style.background = config.backgroundColor;
    if(config.background) this.createBackground(config.background);
    this.entities = config.entities || [];
    this.creditsRollConfig = config.creditsRoll || {};
    this.entityElements = new Map();
    this.statElements = [];
    this.creditsRollElements = [];
    this.creditsRollViewport = null;
    this.creditsRollTrack = null;
    this.creditsRollSequence = null;
    this.creditsRollDuplicate = null;
    if(this.entities.some(function(entity){ return entity.creditsRoll && !entity.hidden; })){
      this.creditsRollViewport = document.createElement('div');
      this.creditsRollViewport.className = 'menu-credits-viewport';
      this.creditsRollViewport.style.top = this.creditsRollConfig.top || '32%';
      this.creditsRollViewport.style.bottom = this.creditsRollConfig.bottom || '20%';
      this.creditsRollTrack = document.createElement('div');
      this.creditsRollTrack.className = 'menu-credits-track';
      this.creditsRollSequence = document.createElement('div');
      this.creditsRollSequence.className = 'menu-credits-sequence';
      this.creditsRollTrack.appendChild(this.creditsRollSequence);
      this.creditsRollViewport.appendChild(this.creditsRollTrack);
      this.element.appendChild(this.creditsRollViewport);
    }
    for(const entity of this.entities) this.createEntity(entity);
    if(this.creditsRollSequence){
      const duplicate = this.creditsRollSequence.cloneNode(true);
      duplicate.setAttribute('aria-hidden', 'true');
      for(const child of duplicate.children) child.removeAttribute('id');
      this.creditsRollDuplicate = duplicate;
      this.creditsRollTrack.appendChild(duplicate);
    }
    document.body.appendChild(this.element);
    if(config.visibleInitially) this.show();
  }
  createEntity(entity) {
    if(entity.hidden) return;
    const element = document.createElement(entity.type === 'image' ? 'img' : entity.type === 'button' ? 'button' : entity.type === 'text' ? 'p' : 'div');
    if(entity.hiddenInitially) element.hidden = true;
    element.id = entity.id;
    if(entity.type === 'button'){
      element.type = 'button'; element.textContent = entity.label || '';
    } else if(entity.type === 'image'){
      if(!entity.src) throw new Error('La imagen del menú no tiene una ruta src: ' + (entity.id || 'sin id'));
      element.src = new URL(entity.src, this.configUrl || window.location.href).href; element.alt = entity.alt || '';
    } else element.textContent = entity.text || entity.label || '';
    if(entity.action) this.makeInteractive(element, entity.action, entity.type === 'button');
    this.applyPosition(element, entity.position);
    if(entity.zIndex !== undefined) element.style.zIndex = entity.zIndex;
    if(entity.opacity !== undefined) element.style.opacity = entity.opacity;
    if(entity.type === 'image'){
      element.draggable = false;
      element.style.objectFit = entity.objectFit || entity.fit || '';
      element.style.objectPosition = entity.objectPosition || '';
    }
    if(entity.width !== undefined) element.style.width = entity.width;
    if(entity.height !== undefined) element.style.height = entity.height;
    if(entity.fontFamily !== undefined) element.style.fontFamily = entity.fontFamily;
    if(entity.fontSize !== undefined) element.style.fontSize = entity.fontSize;
    if(entity.fontWeight !== undefined) element.style.fontWeight = entity.fontWeight;
    if(entity.color !== undefined) element.style.color = entity.color;
    if(entity.textAlign !== undefined) element.style.textAlign = entity.textAlign;
    if(entity.lineHeight !== undefined) element.style.lineHeight = entity.lineHeight;
    if(entity.whiteSpace !== undefined) element.style.whiteSpace = entity.whiteSpace;
    if(entity.creditsRoll) this.creditsRollElements.push(element);
    (entity.creditsRoll ? this.creditsRollSequence : this.element).appendChild(element);
    if(entity.id) this.entityElements.set(entity.id, element);
    if(entity.stat) this.statElements.push({ element: element, stat: entity.stat, template: entity.text || '{value}' });
  }
  // Rellena los textos con "stat" sustituyendo {value} en su plantilla.
  setStats(values) {
    for(const item of this.statElements){
      if(values[item.stat] === undefined) continue;
      item.element.textContent = item.template.split('{value}').join(values[item.stat]);
    }
  }
  makeInteractive(element, action, nativeButton) {
    element.classList.add('menu-interactive');
    element.addEventListener('click', () => this.runAction(action));
    if(nativeButton) return;
    element.setAttribute('role', 'button');
    element.setAttribute('tabindex', '0');
    element.addEventListener('keydown', (event) => {
      if(event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      this.runAction(action);
    });
  }
  createBackground(background) {
    const image = typeof background === 'string' ? { src: background } : background;
    if(!image || !image.src) throw new Error('El fondo del menú no tiene una ruta src');
    const element = document.createElement('img');
    element.className = 'menu-background';
    element.src = new URL(image.src, this.configUrl || window.location.href).href;
    element.alt = image.alt || '';
    element.draggable = false;
    element.style.objectFit = image.objectFit || image.fit || 'cover';
    element.style.objectPosition = image.objectPosition || 'center';
    if(image.opacity !== undefined) element.style.opacity = image.opacity;
    if(image.width !== undefined) element.style.width = image.width;
    if(image.height !== undefined) element.style.height = image.height;
    this.element.appendChild(element);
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
  setEntityText(entityId, text) {
    const element = this.entityElements.get(entityId);
    if(!element) throw new Error('Elemento de menú no encontrado: ' + entityId);
    element.textContent = text;
  }
  runAction(action) {
    this.hide();
    const actionName = typeof action === 'string' ? action : action && action.name;
    const parameters = typeof action === 'object' ? action : {};
    if(typeof this.actions[actionName] === 'function') this.actions[actionName](parameters);
  }
  show() {
    const speed = this.creditsRollConfig.speed;
    const gap = this.creditsRollConfig.gap === undefined ? 0 : this.creditsRollConfig.gap;
    if(this.creditsRollTrack && speed !== undefined && (!Number.isFinite(speed) || speed <= 0)){
      throw new Error('La velocidad de créditos debe ser un número positivo en píxeles por segundo');
    }
    if(this.creditsRollTrack && (!Number.isFinite(gap) || gap < 0)){
      throw new Error('El espacio entre ciclos de créditos debe ser un número no negativo en píxeles');
    }
    this.element.classList.add('visible');
    this.element.setAttribute('aria-hidden', 'false');
    if(this.creditsRollTrack){
      const viewportHeight = this.creditsRollViewport.getBoundingClientRect().height;
      if(viewportHeight <= 0) throw new Error('No se pudo calcular la altura del scroll de créditos');
      this.creditsRollSequence.style.height = viewportHeight + 'px';
      this.creditsRollDuplicate.style.height = viewportHeight + 'px';
      const sequenceRect = this.creditsRollSequence.getBoundingClientRect();
      let firstTop = Infinity;
      let lastBottom = -Infinity;
      for(const element of this.creditsRollElements){
        if(element.hidden) continue;
        const rect = element.getBoundingClientRect();
        firstTop = Math.min(firstTop, rect.top - sequenceRect.top);
        lastBottom = Math.max(lastBottom, rect.bottom - sequenceRect.top);
      }
      const cycleDistance = lastBottom - firstTop + gap;
      if(!Number.isFinite(cycleDistance) || cycleDistance <= 0){
        throw new Error('No se pudo calcular la distancia del ciclo de créditos');
      }
      this.creditsRollDuplicate.style.top = cycleDistance + 'px';
      this.creditsRollTrack.style.height = (cycleDistance * 2) + 'px';
      if(speed !== undefined) this.creditsRollTrack.style.animationDuration = (cycleDistance / speed) + 's';
      this.creditsRollTrack.classList.remove('menu-credits-track-active');
      void this.creditsRollTrack.offsetWidth;
      this.creditsRollTrack.classList.add('menu-credits-track-active');
    }
    this.startTimer();
    if(this.onShow) this.onShow();
  }
  hide() {
    this.cancelTimer();
    if(this.creditsRollTrack) this.creditsRollTrack.classList.remove('menu-credits-track-active');
    this.element.classList.remove('visible');
    this.element.setAttribute('aria-hidden', 'true');
  }
  startTimer() {
    this.cancelTimer();
    if(this.config.type !== 'timer') return;
    const timer = this.config.timer;
    if(!timer || typeof timer.duration !== 'number' || !Number.isFinite(timer.duration) || timer.duration < 0){
      throw new Error('El menú de tipo timer requiere una duración no negativa en timer.duration');
    }
    if(!timer.action) throw new Error('El menú de tipo timer requiere una acción en timer.action');
    this.timerId = setTimeout(() => {
      this.timerId = null;
      this.runAction(timer.action);
    }, timer.duration);
    document.addEventListener('keydown', this.onTimerKeyDown);
  }
  cancelTimer() {
    document.removeEventListener('keydown', this.onTimerKeyDown);
    if(this.timerId !== null){
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}
