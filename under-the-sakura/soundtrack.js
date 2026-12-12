(() => {
  const music = document.querySelector("#campus-music");
  const toggle = document.querySelector("#music-toggle");
  const volume = document.querySelector("#music-volume");
  const message = document.querySelector("#music-status");
  const afterHours = new URLSearchParams(location.search).get("mode") === "after-hours";
  const trackName = afterHours ? "Emergency Channel" : "Lantern Walk";
  if (afterHours) {
    music.src = "assets/after-hours.wav";
    document.querySelector(".track-info strong").textContent = trackName;
  }
  const volumeKey = "ada-escape:music-volume";
  let requested = false;
  let playAttempt = 0;

  try {
    const saved = localStorage.getItem(volumeKey);
    if (saved !== null && /^([0-9]{1,2}|100)$/.test(saved)) volume.value = saved;
  } catch {}
  function applyVolume() {
    music.volume = Number(volume.value) / 100;
    volume.setAttribute("aria-valuetext", volume.value + " percent");
  }
  applyVolume();
  volume.addEventListener("input", () => {
    applyVolume();
    try { localStorage.setItem(volumeKey, volume.value); } catch {}
  });

  function drawButton() {
    const playing = !music.paused;
    toggle.dataset.playing = String(playing);
    toggle.title = playing ? `Pause ${trackName}` : `Play ${trackName}`;
    toggle.setAttribute("aria-label", toggle.title);
    toggle.firstElementChild.textContent = playing ? "Ⅱ" : "▶";
  }
  async function syncPlayback() {
    const attempt = ++playAttempt;
    if (!requested || document.hidden) {
      music.pause();
      message.textContent = requested ? "" : `${trackName} is paused.`;
      return;
    }
    try {
      await music.play();
      if (attempt === playAttempt) message.textContent = `${trackName} is playing.`;
    } catch {
      if (attempt !== playAttempt) return;
      requested = false;
      message.textContent = "Music could not start. Press Play to try again.";
      drawButton();
    }
  }
  drawButton();
  toggle.addEventListener("click", () => {
    requested = !requested;
    syncPlayback();
  });
  music.addEventListener("play", drawButton);
  music.addEventListener("pause", drawButton);
  document.addEventListener("visibilitychange", syncPlayback);
})();
