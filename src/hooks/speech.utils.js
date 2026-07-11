/**
 * Simple wrapper around the browser's built-in SpeechSynthesis (TTS).
 * No hook state needed since we just fire-and-forget speech.
 */
export function speakText(text) {
  if (!window.speechSynthesis) return;

  // Stop anything currently being spoken before starting new speech.
  window.speechSynthesis.cancel();

  // Chrome has a known bug where calling speak() immediately after cancel()
  // silently drops the new utterance, because cancel() hasn't actually
  // finished resetting the speech engine yet even though it returns
  // synchronously. A short delay avoids the race.
  setTimeout(() => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }, 50);
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel();
}