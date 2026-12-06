(() => {
  const config = window.WEDDING || {};
  const button = document.querySelector('#music-toggle');
  const audio = document.querySelector('#music');
  const credit = document.querySelector('#music-credit');
  const src = config.musicUrl || '';
  const configured = Boolean(src);
  let wanted = false;

  if (credit && config.musicCredit) {
    credit.textContent = `♪ ${config.musicCredit}`;
  }
  if (configured) {
    audio.src = src;
  }

  function render(playing) {
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Matikan musik' : 'Nyalakan musik');
    button.title = playing
      ? `Matikan musik — ${config.musicTitle || 'Musik undangan'}`
      : `Nyalakan musik — ${config.musicTitle || 'Musik undangan'}`;
    button.classList.toggle('is-playing', playing);
  }

  function stop() {
    wanted = false;
    audio.pause();
    render(false);
  }

  function start() {
    if (!configured) return;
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

  button.onclick = () => {
    if (wanted || button.getAttribute('aria-pressed') === 'true') stop();
    else start();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);

  window.invitationMusic = { start, stop };
  render(false);
})();
