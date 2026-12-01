// Pad táctil en pantalla definido en Hud/pad.json; emite eventos de teclado sintéticos.
(async function () {
    if (!window.IsMobileDevice)
        return;
    const configUrl = new URL('./Hud/pad.json', window.location.href);
    const response = await fetch(configUrl);
    if (!response.ok) {
        console.error('No se pudo cargar la configuración del pad');
        return;
    }
    const config = await response.json();
    const defaultOpacity = config.opacity !== undefined ? config.opacity : 0.35;
    const defaultPressed = config.pressedOpacity !== undefined ? config.pressedOpacity : 1;
    const root = document.createElement('div');
    root.id = 'mobile-pad';
    root.hidden = true;
    document.body.appendChild(root);
    function emit(type, key) {
        window.dispatchEvent(new KeyboardEvent(type, { key: key, bubbles: true, cancelable: true }));
    }
    for (const definition of config.buttons || []) {
        const button = document.createElement('button');
        button.type = 'button';
        button.id = definition.id;
        button.setAttribute('aria-label', definition.label || '');
        const image = document.createElement('img');
        image.src = new URL(definition.image, configUrl).href;
        image.alt = '';
        image.draggable = false;
        button.appendChild(image);
        const position = definition.position || {};
        for (const side of ['left', 'right', 'top', 'bottom'])
            if (position[side] !== undefined)
                button.style[side] = position[side];
        if (position.x !== undefined)
            button.style.left = position.x;
        if (position.y !== undefined)
            button.style.top = position.y;
        if (position.anchorX !== undefined || position.anchorY !== undefined) {
            const format = function (value) { return typeof value === 'string' ? '-' + value : (-(value || 0)) + '%'; };
            button.style.transform = `translate(${format(position.anchorX)}, ${format(position.anchorY)})`;
        }
        if (definition.width !== undefined)
            button.style.width = definition.width;
        if (definition.height !== undefined)
            button.style.height = definition.height;
        const opacity = definition.opacity !== undefined ? definition.opacity : defaultOpacity;
        const pressedOpacity = definition.pressedOpacity !== undefined ? definition.pressedOpacity : defaultPressed;
        button.style.opacity = opacity;
        root.appendChild(button);
        const key = definition.key;
        const pointers = new Set();
        button.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            button.setPointerCapture(e.pointerId);
            if (pointers.size === 0) {
                button.style.opacity = pressedOpacity;
                button.classList.add('active');
                emit('keydown', key);
            }
            pointers.add(e.pointerId);
        });
        const release = function (e) {
            if (!pointers.delete(e.pointerId) || pointers.size > 0)
                return;
            button.style.opacity = opacity;
            button.classList.remove('active');
            emit('keyup', key);
        };
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
        button.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    // Muestra el pad solo mientras hay una partida en curso.
    setInterval(function () {
        const game = window.GameInstance;
        root.hidden = !(game && game.started && !game.gameOver);
    }, 200);
})();
