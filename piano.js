(() => {
  const button = document.querySelector('.sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    button.hidden = true;
    return;
  }

  // Each row is one bar; the gaps let the upper notes ring over the bass.
  const bars = [
    [48, 55, 62, 67, 71, 0, 64, 0],
    [45, 52, 60, 64, 0, 71, 69, 0],
    [41, 48, 57, 64, 67, 0, 60, 64],
    [43, 50, 59, 62, 0, 69, 0, 67],
    [40, 47, 55, 62, 71, 0, 74, 0],
    [45, 52, 60, 67, 0, 72, 71, 64],
    [38, 45, 53, 60, 65, 0, 64, 0],
    [43, 50, 57, 62, 0, 59, 0, 0]
  ];
  let audio, keys, output, timer, nextBeat;
  let bar = 0;

  function scheduleBar() {
    const beat = 0.39;
    const start = Math.max(audio.currentTime + 0.02, nextBeat);
    bars[bar].forEach((note, index) => {
      if (!note) return;
      const at = start + index * beat;
      const voice = audio.createOscillator();
      const envelope = audio.createGain();
      voice.setPeriodicWave(keys);
      voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(index === 0 ? 0.15 : 0.10, at + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 3.4);
      voice.connect(envelope).connect(output);
      voice.start(at);
      voice.stop(at + 3.4);
    });
    bar = (bar + 1) % bars.length;
    nextBeat = start + 8 * beat;
    timer = setTimeout(scheduleBar, (nextBeat - audio.currentTime) * 1000 - 200);
  }

  function stop() {
    if (!audio) return;
    clearTimeout(timer);
    output.gain.setTargetAtTime(0, audio.currentTime, 0.025);
    const previous = audio;
    setTimeout(() => previous.close(), 150);
    audio = null;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Putar piano');
  }

  button.addEventListener('click', async () => {
    if (audio) return stop();
    const context = new Audio();
    audio = context;
    output = audio.createGain();
    output.connect(audio.destination);
    keys = audio.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.43, 0.15, 0.08, 0.04, 0.02]));
    await context.resume();
    if (context !== audio) return;
    nextBeat = context.currentTime;
    scheduleBar();
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-label', 'Hentikan piano');
  });
  window.addEventListener('pagehide', stop);
  window.addEventListener('hashchange', () => {
    if (location.hash !== storyHash) stop();
  });
})();
