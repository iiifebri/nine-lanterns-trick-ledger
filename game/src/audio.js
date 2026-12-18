// Sound: WebAudio synth only, no assets, created on first user gesture
(function () {
  var ctx = null;
  var master = null;

  function ensure(state) {
    if (!state.soundOn || state.shot || ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.15;
    master.connect(ctx.destination);
  }

  function tone(freq, durMs, type, delayMs, gain) {
    if (!ctx) return;
    var start = ctx.currentTime + (delayMs || 0) / 1000;
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    env.gain.setValueAtTime(gain || 0.5, start);
    env.gain.exponentialRampToValueAtTime(0.001, start + durMs / 1000);
    osc.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(start + durMs / 1000 + 0.02);
  }

  function click() {
    if (!ctx) return;
    var len = Math.floor(ctx.sampleRate * 0.06);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    var env = ctx.createGain();
    env.gain.value = 0.6;
    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start();
    tone(220, 90, 'sine', 0, 0.3);
  }

  function play(state, name) {
    if (!state.soundOn || state.shot) return;
    ensure(state);
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (name === 'card') click();
    else if (name === 'win') { tone(660, 120); tone(880, 160, 'triangle', 120); }
    else if (name === 'loss') { tone(330, 120); tone(262, 180, 'triangle', 120); }
    else if (name === 'combo') {
      tone(660, 110); tone(880, 110, 'triangle', 100); tone(1100, 180, 'triangle', 200);
    } else if (name === 'bid') tone(520, 110);
    else if (name === 'illegal') tone(140, 90, 'square', 0, 0.18);
    else if (name === 'matchWin') {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 220, 'triangle', i * 150); });
    } else if (name === 'matchLoss') {
      [392, 330, 262].forEach(function (f, i) { tone(f, 240, 'triangle', i * 170); });
    }
  }

  NL.audio = { ensure: ensure, play: play };
})();
