import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Minimal Web Audio API stand-in: every node records the calls the synth makes on it
function createParam() {
  return {
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn()
  };
}

class MockAudioContext {
  static instances: MockAudioContext[] = [];

  state = "suspended";
  currentTime = 0;
  sampleRate = 44100;
  destination = { name: "destination" };
  resume = vi.fn(() => {
    this.state = "running";
  });
  oscillators: any[] = [];
  gains: any[] = [];
  bufferSources: any[] = [];

  constructor() {
    MockAudioContext.instances.push(this);
  }

  createOscillator() {
    const osc = {
      type: "sine",
      frequency: createParam(),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn()
    };
    this.oscillators.push(osc);
    return osc;
  }

  createGain() {
    const gain = { gain: createParam(), connect: vi.fn() };
    this.gains.push(gain);
    return gain;
  }

  createBiquadFilter() {
    return { type: "lowpass", frequency: createParam(), Q: createParam(), connect: vi.fn() };
  }

  createBuffer(_channels: number, length: number, _rate: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }

  createBufferSource() {
    const source = { buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
    this.bufferSources.push(source);
    return source;
  }
}

async function loadSynth() {
  vi.resetModules();
  MockAudioContext.instances = [];
  const module = await import("./audio");
  return module.audioSynth;
}

beforeEach(() => {
  (globalThis as any).window = { AudioContext: MockAudioContext };
});

afterEach(() => {
  delete (globalThis as any).window;
  vi.useRealTimers();
});

describe("audioSynth", () => {
  it("creates and resumes a single AudioContext lazily", async () => {
    const synth = await loadSynth();
    expect(MockAudioContext.instances).toHaveLength(0);

    synth.playHeartbeat();
    synth.playSizzle();

    expect(MockAudioContext.instances).toHaveLength(1);
    expect(MockAudioContext.instances[0].resume).toHaveBeenCalled();
  });

  it("starts the drone oscillators only once", async () => {
    const synth = await loadSynth();
    synth.startAmbientDrone();
    const ctx = MockAudioContext.instances[0];
    const startedAfterFirstCall = ctx.oscillators.length;

    synth.startAmbientDrone();

    // two drones + one LFO, and the repeated call is a no-op
    expect(startedAfterFirstCall).toBe(3);
    expect(ctx.oscillators).toHaveLength(3);
    ctx.oscillators.forEach((osc) => expect(osc.start).toHaveBeenCalled());
  });

  it("fades out and stops the drone oscillators", async () => {
    vi.useFakeTimers();
    const synth = await loadSynth();
    synth.startAmbientDrone();
    const ctx = MockAudioContext.instances[0];

    synth.stopAmbientDrone();
    vi.advanceTimersByTime(1200);

    const droneGain = ctx.gains[0];
    expect(droneGain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(0, 1);
    expect(ctx.oscillators[0].stop).toHaveBeenCalled();
    expect(ctx.oscillators[1].stop).toHaveBeenCalled();
  });

  it("ignores a stop request when the drone is not running", async () => {
    const synth = await loadSynth();
    synth.stopAmbientDrone();
    expect(MockAudioContext.instances).toHaveLength(0);
  });

  it("plays a double heartbeat pulse", async () => {
    const synth = await loadSynth();
    synth.playHeartbeat();
    expect(MockAudioContext.instances[0].oscillators).toHaveLength(2);
  });

  it("mixes noise and a tone for the sizzle", async () => {
    const synth = await loadSynth();
    synth.playSizzle();
    const ctx = MockAudioContext.instances[0];
    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.oscillators).toHaveLength(1);
    expect(ctx.bufferSources[0].start).toHaveBeenCalled();
  });

  it("mixes bitcrushed noise and a sweeping tone for the glitch", async () => {
    const synth = await loadSynth();
    synth.playGlitchSound();
    const ctx = MockAudioContext.instances[0];
    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.oscillators[0].stop).toHaveBeenCalledWith(0.8);
  });

  it("swallows errors when the Web Audio API is unavailable", async () => {
    const synth = await loadSynth();
    (globalThis as any).window = {};

    expect(() => synth.startAmbientDrone()).not.toThrow();
    expect(() => synth.playHeartbeat()).not.toThrow();
    expect(() => synth.playSizzle()).not.toThrow();
    expect(() => synth.playGlitchSound()).not.toThrow();
  });
});
