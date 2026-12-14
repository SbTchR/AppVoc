import { bindReviewMark } from './known-words.js';

const dialog = document.getElementById('success-dialog');
const next = document.getElementById('next-word');
let audio;
let advance;

function chime() {
  try {
    audio ??= new AudioContext();
    audio.resume().catch(() => {});
    for (const [delay, pitch] of [[0, 587.33], [0.085, 880]]) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + delay;
      tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.21);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.22);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    }
  } catch {}
}

function continueReview() {
  dialog.close();
  const callback = advance;
  advance = null;
  callback?.();
}

next.onclick = continueReview;
dialog.oncancel = continueReview;

export function signalSuccess() {
  chime();
  navigator.vibrate?.(18);
}

export function celebrate(word, answer, callback) {
  advance = callback;
  bindReviewMark(word, document.getElementById('known-after-answer'));
  next.querySelector('strong').textContent = answer;
  dialog.showModal();
  next.focus();
  signalSuccess();
}
