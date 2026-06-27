import { useCallback, useRef, useState, useEffect } from 'react';

// ── Shared singleton AudioContext & noise buffer ──────────────────────────────

let audioCtx = null;
let noiseBuffer = null;
let masterGainNode = null; // Global master for mute

const MUTE_KEY = 'typer_muted';

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Create a global master gain node
    masterGainNode = audioCtx.createGain();
    masterGainNode.connect(audioCtx.destination);

    // Restore mute state from localStorage
    try {
      const saved = localStorage.getItem(MUTE_KEY);
      if (saved === 'true') {
        masterGainNode.gain.value = 0;
      }
    } catch {
      // ignore
    }
  }
  // Resume if suspended (browsers require user-gesture activation)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMasterOutput() {
  getAudioContext(); // ensure initialised
  return masterGainNode;
}

function getNoiseBuffer() {
  if (noiseBuffer) return noiseBuffer;

  const ctx = getAudioContext();
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 0.1; // 100ms of white noise
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  noiseBuffer = buffer;
  return noiseBuffer;
}

// ── useSoundControl ───────────────────────────────────────────────────────────
// Global mute toggle; persists in localStorage.

export function useSoundControl() {
  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MUTE_KEY, String(next));
      } catch {
        // ignore
      }
      const master = getMasterOutput();
      if (master) {
        master.gain.setValueAtTime(next ? 0 : 1, audioCtx.currentTime);
      }
      return next;
    });
  }, []);

  // Sync on mount (in case the context was created elsewhere)
  useEffect(() => {
    const master = getMasterOutput();
    if (master) {
      master.gain.setValueAtTime(isMuted ? 0 : 1, audioCtx.currentTime);
    }
  }, [isMuted]);

  return { isMuted, toggleMute };
}

// ── useTypingSound ────────────────────────────────────────────────────────────
// Returns { playClick, playError, playWordComplete } to match the App.jsx API.

export function useTypingSound() {
  const playClick = useCallback(() => {
    const ctx = getAudioContext();
    const out = getMasterOutput();
    const now = ctx.currentTime;

    // ── Normal click: filtered noise burst ─────────────────────────────
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer();

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1200;
    bandpass.Q.value = 0.7;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(out);

    noise.start(now);
    noise.stop(now + 0.04);

    // ── Thock: sine oscillator for bottom-out feel ─────────────────────
    const thock = ctx.createOscillator();
    const thockGain = ctx.createGain();

    thock.type = 'sine';
    thock.frequency.setValueAtTime(300, now);
    thock.frequency.exponentialRampToValueAtTime(80, now + 0.03);

    thockGain.gain.setValueAtTime(0.5, now);
    thockGain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

    thock.connect(thockGain);
    thockGain.connect(out);

    thock.start(now);
    thock.stop(now + 0.04);
  }, []);

  const playError = useCallback(() => {
    const ctx = getAudioContext();
    const out = getMasterOutput();
    const now = ctx.currentTime;

    // ── Error sound: descending sawtooth buzz ──────────────────────────
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + 0.15);
  }, []);

  const playWordComplete = useCallback(() => {
    const ctx = getAudioContext();
    const out = getMasterOutput();
    const now = ctx.currentTime;

    // ── Word complete "ding" ──────────────────────────────────────────
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + 0.08);
  }, []);

  return { playClick, playError, playWordComplete };
}

// ── useBGM ────────────────────────────────────────────────────────────────────
// Enhanced gameplay BGM with rumble + rhythmic pulse + tension pad.

export function useBGM() {
  const nodesRef = useRef(null);

  const startBGM = useCallback(() => {
    // Prevent stacking — if already running, do nothing
    if (nodesRef.current) return;

    const ctx = getAudioContext();
    const out = getMasterOutput();
    const now = ctx.currentTime;

    // ── Layer 1: Deep drone (original) ────────────────────────────────
    const droneFreqs = [65, 98, 130];
    const oscillators = [];

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 200;
    lowpass.Q.value = 0.5;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(1, now + 2);

    lowpass.connect(masterGain);
    masterGain.connect(out);

    droneFreqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 10;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(lowpass);
      osc.start(now);
      oscillators.push(osc);
    });

    // ── Layer 2: Rhythmic pulse (subtle tick-tock) ────────────────────
    const pulseGain = ctx.createGain();
    pulseGain.gain.value = 0.015;
    pulseGain.connect(masterGain);

    const pulseOsc = ctx.createOscillator();
    pulseOsc.type = 'square';
    pulseOsc.frequency.value = 2; // 2 Hz = tick-tock
    pulseOsc.connect(pulseGain);
    pulseOsc.start(now);
    oscillators.push(pulseOsc);

    // ── Layer 3: High tension pad ─────────────────────────────────────
    const padFreqs = [220, 330];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 300;
    padFilter.Q.value = 1;
    padFilter.connect(masterGain);

    padFreqs.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 15;
      gain.gain.value = 0.012;
      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      oscillators.push(osc);
    });

    nodesRef.current = { oscillators, masterGain };
  }, []);

  const stopBGM = useCallback(() => {
    if (!nodesRef.current) return;

    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const { oscillators, masterGain } = nodesRef.current;

    // Fade out over 1 second then stop
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0, now + 1);

    oscillators.forEach((osc) => {
      osc.stop(now + 1.1);
    });

    // Clean up reference after fade-out completes
    setTimeout(() => {
      nodesRef.current = null;
    }, 1200);
  }, []);

  return { startBGM, stopBGM };
}

// ── useHomeBGM ────────────────────────────────────────────────────────────────
// Warm ambient home screen music — pentatonic arpeggio with gentle pad.

export function useHomeBGM() {
  const nodesRef = useRef(null);

  const startHomeBGM = useCallback(() => {
    if (nodesRef.current) return;

    const ctx = getAudioContext();
    const out = getMasterOutput();
    const now = ctx.currentTime;
    const oscillators = [];

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(1, now + 2.5);
    masterGain.connect(out);

    // ── Warm pad: major-ish chord held softly ─────────────────────────
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 350;
    padFilter.Q.value = 0.8;
    padFilter.connect(masterGain);

    const padNotes = [130.81, 164.81, 196, 261.63]; // C3, E3, G3, C4
    padNotes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 8;
      gain.gain.value = 0.025;
      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      oscillators.push(osc);
    });

    // ── Gentle shimmer: high sine with LFO-ish amplitude ──────────────
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.008;
    shimmerGain.connect(masterGain);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = 523.25; // C5
    shimmer.connect(shimmerGain);
    shimmer.start(now);
    oscillators.push(shimmer);

    // ── Sub bass hum ──────────────────────────────────────────────────
    const subGain = ctx.createGain();
    subGain.gain.value = 0.03;
    subGain.connect(masterGain);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = 65.41; // C2
    sub.connect(subGain);
    sub.start(now);
    oscillators.push(sub);

    nodesRef.current = { oscillators, masterGain };
  }, []);

  const stopHomeBGM = useCallback(() => {
    if (!nodesRef.current) return;

    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const { oscillators, masterGain } = nodesRef.current;

    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0, now + 1.5);

    oscillators.forEach((osc) => {
      osc.stop(now + 1.6);
    });

    setTimeout(() => {
      nodesRef.current = null;
    }, 1800);
  }, []);

  return { startHomeBGM, stopHomeBGM };
}
