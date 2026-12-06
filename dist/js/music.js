export function initMusicController(config = {}, doc = document, win = window) {
  const button = doc.querySelector('#music-toggle');
  const audio = doc.querySelector('#music');
  const credit = doc.querySelector('#music-credit');
  const src = config.musicUrl || '';
  const configured = Boolean(src);
  let wanted = false;

  if (credit && config.musicCredit) {
    credit.textContent = `♪ ${config.musicCredit}`;
  }
  if (configured && audio) {
    audio.src = src;
  }

  function render(playing) {
    if (!button) return;
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Matikan musik' : 'Nyalakan musik');
    button.title = playing
      ? `Matikan musik — ${config.musicTitle || 'Musik undangan'}`
      : `Nyalakan musik — ${config.musicTitle || 'Musik undangan'}`;
    button.classList.toggle('is-playing', playing);
  }

  function stop() {
    wanted = false;
    if (audio) audio.pause();
    render(false);
  }

  function start() {
    if (!configured || !audio || !button) return;
    button.hidden = false;
    wanted = true;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (!wanted) {
            audio.pause();
            render(false);
          } else {
            render(true);
          }
        })
        .catch(() => {
          wanted = false;
          render(false);
        });
    } else {
      render(true);
    }
  }

  if (audio) {
    audio.addEventListener('playing', () => {
      if (!wanted) {
        audio.pause();
        return;
      }
      render(true);
    });
    audio.addEventListener('pause', () => render(false));
    audio.addEventListener('error', () => {
      wanted = false;
      render(false);
    });
  }

  if (button) {
    button.onclick = () => {
      if (wanted || button.getAttribute('aria-pressed') === 'true') stop();
      else start();
    };
  }

  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) stop();
  });
  win.addEventListener('pagehide', stop);

  const controller = { start, stop };
  win.invitationMusic = controller;
  render(false);
  return controller;
}
