// Protege los controles frente a acciones predeterminadas del navegador sin cancelar clics ni teclas.
(function(){
  const preventDefault = function(event){ event.preventDefault(); };
  for(const type of ['contextmenu', 'dragstart', 'gesturestart', 'gesturechange', 'gestureend']){
    document.addEventListener(type, preventDefault, { passive: false });
  }

  // Safari antiguo puede ignorar touch-action y overscroll-behavior.
  document.addEventListener('touchmove', function(event){
    if(event.cancelable) event.preventDefault();
  }, { passive: false });

  // Solo una interacción táctil real solicita pantalla completa, sin afectar a escritorio ni mandos.
  document.addEventListener('pointerup', function onFirstTouch(event){
    if(event.pointerType !== 'touch' || !event.isTrusted) return;
    document.removeEventListener('pointerup', onFirstTouch, true);
    const root = document.documentElement;
    if(document.fullscreenElement || typeof root.requestFullscreen !== 'function') return;
    try {
      Promise.resolve(root.requestFullscreen()).catch(function(error){
        console.warn('No se pudo activar la pantalla completa:', error);
      });
    } catch(error) {
      console.warn('No se pudo activar la pantalla completa:', error);
    }
  }, true);
})();
