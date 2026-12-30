/** A soft harp-and-bells sea lullaby with slow, quiet waves, synthesised live, so there is nothing to download. */
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

// 3/4 time. Each bar: [bass note, chord tones, melody as [beat, midi] pairs]
const BARS: [number, number[], [number, number][]][] = [
  [50, [57, 62, 66], [[0, 78], [2, 81]]],
  [54, [57, 61, 66], [[0, 85], [2, 81]]],
  [55, [59, 62, 66], [[0, 83], [1, 81], [2, 78]]],
  [57, [61, 64, 69], [[0, 76]]],
  [47, [59, 62, 66], [[0, 78], [2, 83]]],
  [54, [57, 61, 66], [[0, 81], [2, 78]]],
  [55, [59, 62, 66], [[0, 74], [1, 78], [2, 81]]],
  [57, [61, 64, 67], [[0, 79], [2, 76]]],
  [55, [59, 62, 66], [[0, 83], [2, 86]]],
  [57, [61, 64, 69], [[0, 85], [1, 83], [2, 81]]],
  [54, [57, 61, 66], [[0, 81], [2, 85]]],
  [47, [59, 62, 66], [[0, 83]]],
  [52, [59, 62, 67], [[0, 79], [1, 78], [2, 76]]],
  [57, [61, 64, 67], [[0, 73], [2, 76]]],
  [50, [57, 62, 66], [[0, 74]]],
  [50, [57, 62, 69], []],
];
const BEAT = 0.8;

export class OceanAudio {
  private ctx?: AudioContext;
  private music?: GainNode;
  private fx?: GainNode;
  private send?: GainNode;
  private el?: HTMLAudioElement;
  private timer = 0;
  private bar = 0;
  private next = 0;
  on = false;

  constructor(private file: string, private volume: number) {
    document.addEventListener('visibilitychange', () => {
      if (!this.on) return;
      if (document.hidden) { this.el?.pause(); this.ctx?.suspend(); }
      else { this.ctx?.resume(); this.el?.play().catch(() => {}); }
    });
  }

  private noise?: Float32Array<ArrayBuffer>[];
  /** Works out the reverb and the waves ahead of time, so the first tap answers at once. */
  prepare() {
    if (this.noise) return;
    const len = 124800, fade = () => Float32Array.from({ length: len }, (_, i) => { const k = 1 - i / len; return (Math.random() * 2 - 1) * k * k * k; });
    this.noise = [fade(), fade(), Float32Array.from({ length: 240000 }, () => Math.random() * 2 - 1)];
  }

  /** Must be called from a tap. */
  private init() {
    if (this.ctx) return;
    const ctx = (this.ctx = new AudioContext());
    const out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(out);
    this.fx = ctx.createGain(); this.fx.gain.value = 0.55; this.fx.connect(out);
    // airy reverb from decaying noise
    this.prepare(); const [left, right, waves] = this.noise!;
    const buf = ctx.createBuffer(2, left.length, ctx.sampleRate); buf.copyToChannel(left, 0); buf.copyToChannel(right, 1);
    const rev = ctx.createConvolver(); rev.buffer = buf;
    this.send = ctx.createGain(); this.send.gain.value = 0.28;
    this.send.connect(rev); rev.connect(this.music);
    // far-away waves: very quiet filtered noise that swells about every eleven seconds
    const sea = ctx.createBufferSource(), low = ctx.createBiquadFilter(), hush = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    const n = ctx.createBuffer(1, waves.length, ctx.sampleRate); n.copyToChannel(waves, 0);
    sea.buffer = n; sea.loop = true; low.type = 'lowpass'; low.frequency.value = 480; hush.gain.value = 0.018; lfo.frequency.value = 0.09; depth.gain.value = 0.012;
    lfo.connect(depth); depth.connect(hush.gain); sea.connect(low); low.connect(hush); hush.connect(this.music);
    if (!this.file) { sea.start(); lfo.start(); }
  }

  private bell(m: number, t: number, gain: number, dest: AudioNode, len = 1.8) {
    const ctx = this.ctx!;
    for (const [mult, g, l] of [[1, 1, 1], [2, 0.22, 0.6], [4, 0.09, 0.25]]) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.value = hz(m) * mult;
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(gain * g, t + 0.008);
      a.gain.exponentialRampToValueAtTime(0.0001, t + len * l);
      o.connect(a); a.connect(dest); o.start(t); o.stop(t + len * l + 0.05);
    }
  }

  private pad(notes: number[], t: number, len: number) {
    const ctx = this.ctx!;
    for (const n of notes) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = hz(n - 12);
      a.gain.setValueAtTime(0, t);
      a.gain.linearRampToValueAtTime(0.022, t + len * 0.4);
      a.gain.linearRampToValueAtTime(0, t + len * 1.25);
      o.connect(a); a.connect(this.music!); a.connect(this.send!); o.start(t); o.stop(t + len * 1.3);
    }
  }

  private schedule = () => {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.1;
    while (this.next < ctx.currentTime + 1.5) {
      const [bass, chord, mel] = BARS[this.bar % BARS.length], t = this.next;
      const play = (m: number, at: number, g: number, l?: number) => { this.bell(m, at, g, this.music!, l); this.bell(m, at, g, this.send!, l); };
      this.pad([bass + 12, ...chord], t, BEAT * 3);
      play(bass, t, 0.09, 2.2);
      chord.forEach((n, i) => play(n, t + BEAT * (i + 0.5) * 0.95, 0.035, 1.4));
      mel.forEach(([b, n]) => play(n, t + b * BEAT + Math.random() * 0.012, 0.1));
      this.bar++; this.next += BEAT * 3;
    }
  };

  start() {
    this.init();
    this.on = true;
    if (this.file) {
      if (!this.el) { this.el = new Audio(this.file); this.el.loop = true; this.el.volume = this.volume; }
      this.ctx!.resume();
      this.el.play().catch(() => {});
      return;
    }
    const ctx = this.ctx!;
    ctx.resume().then(() => {
      if (!this.on) return;
      this.music!.gain.cancelScheduledValues(ctx.currentTime);
      this.music!.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.9);
      clearInterval(this.timer);
      this.schedule();
      this.timer = window.setInterval(this.schedule, 400);
    });
  }

  stop() {
    this.on = false;
    clearInterval(this.timer);
    this.el?.pause();
    if (this.ctx) this.music!.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
  }

  /** Rising sparkle for the opening and the RSVP thank-you. */
  chime(notes = [74, 78, 81, 86, 90, 93, 98], gap = 0.075, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.03 + delay;
    notes.forEach((n, i) => this.bell(n, t + i * gap, 0.09, this.fx!, 1.5));
  }
}
