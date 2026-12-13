// input.js — keyboard and mouse translation. One button does the fishing:
// press-and-hold charges and reels, a tap jigs and strikes.

export function attachInput(canvas, handlers) {
  let actionDown = false;

  function pressAction() {
    if (actionDown) return;
    actionDown = true;
    handlers.onActionDown();
  }
  function releaseAction() {
    if (!actionDown) return;
    actionDown = false;
    handlers.onActionUp();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space') {
      event.preventDefault();
      pressAction();
    } else if (code === 'Enter') handlers.onConfirm();
    else if (code === 'Digit1') handlers.onNumber(1);
    else if (code === 'Digit2') handlers.onNumber(2);
    else if (code === 'Digit3') handlers.onNumber(3);
    else if (code === 'Digit4') handlers.onNumber(4);
    else if (code === 'Digit5') handlers.onNumber(5);
    else if (code === 'Digit6') handlers.onNumber(6);
    else if (code === 'KeyB') handlers.onShop();
    else if (code === 'KeyX') handlers.onRecast();
    else if (code === 'KeyP') handlers.onPause();
    else if (code === 'KeyM') handlers.onMute();
    else if (code === 'KeyR') handlers.onRestart();
    else if (code === 'Escape') handlers.onEscape();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') releaseAction();
  });

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onCanvasDown(x, y, pressAction);
  });
  window.addEventListener('mouseup', releaseAction);

  return { isActionDown: () => actionDown };
}
