// Crea la instancia después de cargar las responsabilidades del juego.
(function () {
    if (!window.Game)
        return;
    try {
        window.GameInstance = new window.Game();
    }
    catch (err) {
        console.error('Error iniciando Game', err);
        const overlay = document.getElementById('overlay') || document.body.appendChild(document.createElement('div'));
        overlay.style.background = 'rgba(128,0,0,0.9)';
        overlay.style.color = '#fff';
        overlay.style.padding = '8px';
        overlay.style.borderRadius = '6px';
        overlay.textContent = 'Error inicializando el juego: ' + (err && err.message ? err.message : String(err));
    }
})();
