import { useRef, useCallback } from 'react';

export const useWebAudio = () => {
  const audioCtxRef = useRef(null);
  const activeSourcesRef = useRef([]);
  const ringIntervalRef = useRef(null);
  const busyIntervalRef = useRef(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const stopAll = useCallback(() => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    if (busyIntervalRef.current) {
      clearInterval(busyIntervalRef.current);
      busyIntervalRef.current = null;
    }

    activeSourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch (e) {
      }
    });
    activeSourcesRef.current = [];
  }, []);

  const playDialTone = useCallback(() => {
    const ctx = initAudio();
    stopAll();

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
    gainNode.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.frequency.setValueAtTime(350, ctx.currentTime);
    osc1.connect(gainNode);

    const osc2 = ctx.createOscillator();
    osc2.frequency.setValueAtTime(440, ctx.currentTime);
    osc2.connect(gainNode);

    osc1.start();
    osc2.start();

    activeSourcesRef.current.push(osc1, osc2);
  }, [stopAll]);

  const playRingbackTone = useCallback(() => {
    const ctx = initAudio();
    stopAll();

    const playPulse = () => {
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime + 1.4);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
      gainNode.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(425, ctx.currentTime);
      osc.connect(gainNode);
      osc.start();

      activeSourcesRef.current.push(osc);

      setTimeout(() => {
        try {
          osc.stop();
          activeSourcesRef.current = activeSourcesRef.current.filter(x => x !== osc);
        } catch (e) {}
      }, 1600);
    };

    playPulse();
    ringIntervalRef.current = setInterval(playPulse, 4500);
  }, [stopAll]);

  const playBusyTone = useCallback(() => {
    const ctx = initAudio();
    stopAll();

    const playPulse = () => {
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.05);
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime + 0.45);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      gainNode.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(425, ctx.currentTime);
      osc.connect(gainNode);
      osc.start();

      activeSourcesRef.current.push(osc);

      setTimeout(() => {
        try {
          osc.stop();
          activeSourcesRef.current = activeSourcesRef.current.filter(x => x !== osc);
        } catch (e) {}
      }, 600);
    };

    playPulse();
    busyIntervalRef.current = setInterval(playPulse, 1000);
  }, [stopAll]);

  const playDtmf = useCallback((key) => {
    const ctx = initAudio();

    const dtmfFreqs = {
      '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
      '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
      '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
      '*': [941, 1209], '0': [941, 1336], '#': [941, 1477]
    };

    const freqs = dtmfFreqs[key.toString()];
    if (!freqs) return;

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.1, ctx.currentTime + 0.02);
    gainNode.gain.setValueAtTime(0.1, ctx.currentTime + 0.12);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    gainNode.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.frequency.setValueAtTime(freqs[0], ctx.currentTime);
    osc1.connect(gainNode);

    const osc2 = ctx.createOscillator();
    osc2.frequency.setValueAtTime(freqs[1], ctx.currentTime);
    osc2.connect(gainNode);

    osc1.start();
    osc2.start();

    setTimeout(() => {
      try {
        osc1.stop();
        osc2.stop();
      } catch (e) {}
    }, 160);
  }, []);

  const playHangupTone = useCallback(() => {
    const ctx = initAudio();
    stopAll();

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    gainNode.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.connect(gainNode);

    osc.start();
    setTimeout(() => {
      try { osc.stop(); } catch (e) {}
    }, 150);
  }, [stopAll]);

  return {
    playDialTone,
    playRingbackTone,
    playBusyTone,
    playDtmf,
    playHangupTone,
    stopAll
  };
};
