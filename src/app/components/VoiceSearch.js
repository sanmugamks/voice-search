// VoiceSearch.jsx
import React, { useState, useRef } from "react";

export default function VoiceSearch({ onQueryText }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognitionRef = useRef(null);

// ...existing code...
const [preparing, setPreparing] = useState(false);

const startListening = () => {
  if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
    alert("Speech recognition not supported in this browser.");
    return;
  }
  setTranscript("");
  setPreparing(true); // Show preparing indicator
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";

  recognition.onstart = () => {
    setPreparing(false); // Hide preparing indicator
    setListening(true);
  };

  recognition.onresult = (event) => {
    finalTranscript = Array.from(event.results)
      .map(r => r[0].transcript)
      .join("");
    setTranscript(finalTranscript);
  };

  recognition.onend = () => {
    setListening(false);
    if (finalTranscript) {
      onQueryText(finalTranscript);
    }
  };

  recognition.onerror = (e) => {
    console.error("Speech recognition error", e);
    setListening(false);
    setPreparing(false);
  };

  recognition.start();
  recognitionRef.current = recognition;
};
// ...existing code...

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
    console.log('final transcript 222', transcript);
  };

  return (
    <div>
    <button
      onClick={() => (listening ? stopListening() : startListening())}
      aria-pressed={listening}
      disabled={preparing}
    >
      {preparing ? "Preparing..." : listening ? "Stop" : "🎙️ Click to Speak"}
    </button>
      <div style={{ marginTop: 8 }}>
        <strong>Transcript:</strong> {transcript || <i>Nothing yet</i>}
      </div>
    </div>
  );
}
