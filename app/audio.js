// A felt-covered base hitting wood. Each impact combines short noise and damped board resonances.
let sound = read("forked.audio", true),
  ctx;
function unlock() {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
}
document.addEventListener("pointerdown", unlock);
document.addEventListener("keydown", unlock);
function tick(move = {}) {
  if (!sound || !ctx) return;
  function contact(delay, strength, pitch) {
    let sr = ctx.sampleRate,
      buf = ctx.createBuffer(1, Math.ceil(sr * 0.145), sr),
      samples = buf.getChannelData(0),
      filter = 0;
    let modes = [
      [316, 0.31, 33],
      [533, 0.26, 47],
      [794, 0.17, 62],
      [1355, 0.16, 96],
      [2033, 0.13, 146],
      [2970, 0.1, 201],
    ];
    for (let i = 0; i < samples.length; i++) {
      let t = i / sr;
      filter = 0.51 * filter + 0.49 * (Math.random() * 2 - 1);
      let v = filter * (0.75 * Math.exp(-310 * t) + 0.13 * Math.exp(-70 * t));
      for (let [hz, amp, decay] of modes)
        v +=
          amp * Math.sin(2 * Math.PI * hz * pitch * t) * Math.exp(-decay * t);
      samples[i] = v * strength * Math.min(t * 5000, 1);
    }
    let s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(ctx.destination);
    s.start(ctx.currentTime + delay);
  }
  if (move.captured) contact(0, 0.46, 1.37);
  contact(move.captured ? 0.059 : 0, 0.59, 0.94 + Math.random() * 0.1);
  if (move.san?.startsWith("O-O")) contact(0.095, 0.4, 1.19);
}
