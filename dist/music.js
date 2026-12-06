(() => {
  const config = window.WEDDING;
  const button = document.querySelector('#music-toggle');
  const dock = document.querySelector('#music-dock');
  const status = document.querySelector('#music-status');
  const audio = document.querySelector('#music');
  const slot = document.querySelector('#youtube-player-slot');
  const source = document.querySelector('#music-source');
  const useAudio = Boolean(config.musicUrl);
  const videoId = config.youtubeVideoId || '';
  const configured = useAudio || /^[\w-]{11}$/.test(videoId);
  let wanted = false, player = null, ready = false, loading = false;
  let timeout, checkTimer;

  document.querySelector('#music-title').textContent = config.musicTitle || 'Musik undangan';
  source.href = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  source.hidden = useAudio;
  slot.hidden = useAudio;
  if (useAudio) audio.src = config.musicUrl;

  function render(playing, message = '') {
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Matikan musik' : 'Nyalakan musik');
    button.title = playing ? 'Matikan musik' : 'Nyalakan musik';
    button.classList.toggle('is-playing', playing);
    button.setAttribute('aria-busy', String(loading && wanted));
    status.textContent = message;
  }
  function stop() {
    wanted = false;
    clearTimeout(checkTimer);
    if (useAudio) audio.pause();
    else if (ready) player.pauseVideo();
    render(false);
    dock.hidden = true;
  }
  function fail(message) {
    wanted = false; loading = false;
    clearTimeout(timeout); clearTimeout(checkTimer);
    if (ready) player.pauseVideo();
    render(false, message);
  }
  function playYouTube() {
    if (!ready || !wanted) return;
    dock.hidden = false;
    player.unMute(); player.playVideo();
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      if (wanted && player.getPlayerState() !== 1) {
        wanted = false;
        render(false, 'Ketuk tombol putar di video atau ikon speaker untuk memulai musik.');
      }
    }, 5000);
  }
  function createPlayer() {
    if (player) return;
    const vars = {playsinline:1, controls:1, rel:0, loop:1, playlist:videoId};
    if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
    player = new YT.Player('youtube-player', {
      width:'100%', height:'200', videoId, playerVars:vars,
      events: {
        onReady(event) {
          player = event.target; ready = true; loading = false; clearTimeout(timeout);
          const iframe = player.getIframe();
          iframe.title = config.musicTitle || 'Musik undangan dari YouTube';
          iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
          iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          if (wanted) playYouTube();
          else render(false);
        },
        onStateChange(event) {
          if (event.data === 1) {
            if (dock.hidden) {player.pauseVideo(); return;}
            clearTimeout(checkTimer); wanted = true;
            render(!player.isMuted() && player.getVolume() > 0, 'Musik diputar.');
          } else if (event.data === 2) {
            wanted = false; clearTimeout(checkTimer); render(false, dock.hidden ? '' : 'Musik dijeda.');
          } else if (event.data === 0) {
            if (wanted) {player.seekTo(0); playYouTube();} else render(false);
          }
        },
        onAutoplayBlocked() {
          wanted = false; clearTimeout(checkTimer);
          render(false, 'Ketuk tombol putar di video atau ikon speaker untuk memulai musik.');
        },
        onError(event) {
          fail(event.data === 153 ? 'Buka undangan melalui tautan web untuk memutar musik YouTube.' : 'Musik tidak dapat diputar di sini. Coba lagi atau buka di YouTube.');
        }
      }
    });
  }
  function loadPlayer() {
    if (loading) return;
    loading = true; render(false, 'Memuat musik…');
    timeout = setTimeout(() => fail('Musik belum berhasil dimuat. Periksa koneksi lalu coba lagi.'), 15000);
    if (window.YT?.Player) {createPlayer(); return;}
    window.onYouTubeIframeAPIReady = createPlayer;
    let script = document.querySelector('#youtube-api');
    if (!script) {
      script = document.createElement('script'); script.id = 'youtube-api';
      script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
      script.onerror = () => {script.remove(); fail('YouTube tidak dapat dimuat. Periksa koneksi lalu coba lagi.');};
      document.head.append(script);
    }
  }
  function start() {
    if (!configured) return;
    button.hidden = false; wanted = true;
    if (useAudio) {
      audio.play().catch(() => {
        if (!wanted) return;
        wanted = false; dock.hidden = false;
        render(false, 'Ketuk ikon speaker untuk memulai musik.');
      });
      return;
    }
    dock.hidden = false;
    if (location.protocol === 'file:') {
      fail('Musik YouTube tersedia saat undangan dibuka melalui tautan web.');
      return;
    }
    if (ready) playYouTube();
    else if (player) {
      player.destroy(); player = null; loading = false;
      slot.replaceChildren(Object.assign(document.createElement('div'), {id:'youtube-player'}));
      loadPlayer();
    } else loadPlayer();
  }
  audio.addEventListener('playing', () => {if (!wanted) {audio.pause(); return;} dock.hidden = true; render(true);});
  audio.addEventListener('pause', () => render(false));
  audio.addEventListener('error', () => {dock.hidden = false; fail('Berkas musik tidak tersedia. Silakan periksa file musik.');});
  button.onclick = () => {if (wanted || button.getAttribute('aria-pressed') === 'true') stop(); else start();};
  document.querySelector('#music-close').onclick = stop;
  document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
  window.addEventListener('pagehide', stop);
  window.invitationMusic = {start, stop};
  render(false);
})();
