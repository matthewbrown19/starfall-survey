export function flightAudio() {
  let context, master, engine, engineLevel, muted = false;
  function oscillator(pitch, end, when, length, volume, shape) {
    const tone = context.createOscillator(), level = context.createGain();
    tone.type = shape;
    tone.frequency.setValueAtTime(pitch, when);
    tone.frequency.exponentialRampToValueAtTime(end, when + length);
    level.gain.setValueAtTime(0.0001, when);
    level.gain.exponentialRampToValueAtTime(volume, when + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, when + length);
    tone.connect(level).connect(master);
    tone.start(when);
    tone.stop(when + length + 0.02);
    tone.onended = () => { tone.disconnect(); level.disconnect(); };
  }
  function unlock() {
    if (!context) {
      if (!window.AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.38;
      master.connect(context.destination);
      engine = context.createOscillator();
      engine.type = 'triangle';
      engine.frequency.value = 46;
      engineLevel = context.createGain();
      engineLevel.gain.value = 0;
      engine.connect(engineLevel).connect(master);
      engine.start();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  return {
    unlock,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.38, context.currentTime, 0.025);
    },
    rumble(throttle, speed) {
      if (!engine) return;
      engine.frequency.setTargetAtTime(42 + speed * 0.085, context.currentTime, 0.1);
      engineLevel.gain.setTargetAtTime(throttle * 0.17, context.currentTime, 0.07);
    },
    play(event) {
      if (!context || muted) return;
      const t = context.currentTime;
      if (event === 'scan') {
        oscillator(620, 1520, t, 0.14, 0.09, 'sine');
        oscillator(1515, 1030, t + 0.15, 0.55, 0.05, 'sine');
      } else if (event === 'discover' || event === 'end') {
        const chord = event === 'end' ? [392, 494, 587, 784] : [523, 659, 988];
        chord.forEach((hz, i) => oscillator(hz, hz * 1.002, t + i * 0.11, 0.52, 0.12, 'sine'));
      } else {
        oscillator(135, 31, t, 0.22, 0.3, 'triangle');
        oscillator(event === 'dock' ? 315 : 115, 57, t + 0.09, 0.13, 0.12, 'square');
      }
    }
  };
}
