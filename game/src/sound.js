// All sound is synthesised with WebAudio: no audio files, no network, nothing
// to load. The context starts on the first user gesture (browsers demand that),
// and M toggles it. Each effect is a short oscillator or noise burst.

export function createSound() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.25;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, freq) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    gobble() {
      // Two quick descending clucks.
      tone(520, 340, 0.09, 'square', 0.5);
      tone(460, 300, 0.1, 'square', 0.5, 0.11);
    },
    jump() { tone(280, 640, 0.16, 'sine', 0.5); },
    whoosh() { noise(0.18, 0.35, 1400); },
    hit() {
      tone(160, 60, 0.22, 'sawtooth', 0.6);
      noise(0.12, 0.3, 300);
    },
    corn() { tone(880, 1320, 0.09, 'sine', 0.45); },
    feather() {
      tone(660, 660, 0.08, 'sine', 0.4);
      tone(880, 880, 0.08, 'sine', 0.4, 0.09);
      tone(1320, 1320, 0.12, 'sine', 0.4, 0.18);
    },
    caught() {
      tone(392, 392, 0.16, 'triangle', 0.5);
      tone(311, 311, 0.16, 'triangle', 0.5, 0.17);
      tone(233, 175, 0.4, 'triangle', 0.5, 0.34);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, freq, 0.16, 'triangle', 0.45, i * 0.11));
    },
  };
}
