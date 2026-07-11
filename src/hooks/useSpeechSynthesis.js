/**
 * Simple wrapper around the browser's built-in SpeechSynthesis (TTS).
 * No hook state needed since we just fire-and-forget speech.
 */
export function speakText(text) {
  if (!window.speechSynthesis) {
    console.warn("speechSynthesis not supported in this browser");
    return;
  }

  // Stop anything currently being spoken before starting new speech.
  window.speechSynthesis.cancel();

  // Chrome has a known bug where calling speak() immediately after
  // cancel() silently drops the new utterance. A short delay avoids it.
  setTimeout(() => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;

    // TEMP diagnostics — tells us exactly what's happening. Remove once fixed.
    utterance.onstart = () => console.log("[speech] started:", text);
    utterance.onend = () => console.log("[speech] ended");
    utterance.onerror = (e) => console.error("[speech] ERROR:", e.error);

    console.log("[speech] calling speak(), synthesis state:", {
      speaking: window.speechSynthesis.speaking,
      pending: window.speechSynthesis.pending,
      paused: window.speechSynthesis.paused,
    });

    window.speechSynthesis.speak(utterance);
  }, 100);
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel();
}