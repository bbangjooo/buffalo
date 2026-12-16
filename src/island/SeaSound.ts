// A slow, filtered noise swell. No media downloads or autoplay.
export function startSea() {
  const context = new AudioContext();
  const buffer = context.createBuffer(1, context.sampleRate * 8, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
  const surf = context.createBufferSource();
  surf.buffer = buffer;
  surf.loop = true;
  const filter = context.createBiquadFilter();
  filter.frequency.value = 740;
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(.115, context.currentTime + .8);
  const tide = context.createOscillator();
  tide.frequency.value = .137;
  const depth = context.createGain();
  depth.gain.value = 470;
  tide.connect(depth).connect(filter.frequency);
  surf.connect(filter).connect(gain).connect(context.destination);
  tide.start();
  surf.start();
  return context;
}
