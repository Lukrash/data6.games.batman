// Pad táctil en pantalla (cruceta + dos botones) que emite eventos de teclado sintéticos.
(function(){
  if(!window.IsMobileDevice) return;
  const root = document.createElement('div');
  root.id = 'mobile-pad';
  root.hidden = true;
  root.innerHTML =
    '<div class="pad-dpad">' +
      '<button type="button" data-key="ArrowUp" class="pad-up">▲</button>' +
      '<button type="button" data-key="ArrowLeft" class="pad-left">◀</button>' +
      '<button type="button" data-key="ArrowRight" class="pad-right">▶</button>' +
      '<button type="button" data-key="ArrowDown" class="pad-down">▼</button>' +
    '</div>' +
    '<div class="pad-actions">' +
      '<button type="button" data-key="a" class="pad-b">B</button>' +
      '<button type="button" data-key=" " class="pad-a">A</button>' +
    '</div>';
  document.body.appendChild(root);

  function emit(type, key){
    window.dispatchEvent(new KeyboardEvent(type, { key: key, bubbles: true, cancelable: true }));
  }
  for(const button of root.querySelectorAll('button')){
    const key = button.dataset.key;
    const pointers = new Set();
    button.addEventListener('pointerdown', function(e){
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      if(pointers.size === 0){ button.classList.add('active'); emit('keydown', key); }
      pointers.add(e.pointerId);
    });
    const release = function(e){
      if(!pointers.delete(e.pointerId) || pointers.size > 0) return;
      button.classList.remove('active');
      emit('keyup', key);
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  }

  // Muestra el pad solo mientras hay una partida en curso.
  setInterval(function(){
    const game = window.GameInstance;
    root.hidden = !(game && game.started && !game.gameOver);
  }, 200);
})();
