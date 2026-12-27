import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2, Trash2, Languages, CheckCircle2 } from 'lucide-react';

const LANGUAGES = [
  {
    code: 'mr-IN',
    label: 'मराठी (Marathi)',
    buttonPrompt: 'तक्रार बोलण्यासाठी दाबा',
    listeningText: 'बोलणे सुरू आहे... थांबण्यासाठी दाबा',
    guideSpeech:
      'मायक्रोफोन बटण दाबा आणि तुमची तक्रार बोला. रस्ता, कचरा, पाणी गळती किंवा दिवा बंद असल्यास सांगा.',
  },
  {
    code: 'hi-IN',
    label: 'हिंदी (Hindi)',
    buttonPrompt: 'शिकायत बोलने के लिए दबाएं',
    listeningText: 'सुन रहे हैं... रोकने के लिए दबाएं',
    guideSpeech:
      'माइक्रोफोन बटन दबाएं और अपनी शिकायत बोलें। गड्ढा, कचरा, पानी या स्ट्रीट लाइट की समस्या बताएं।',
  },
  {
    code: 'en-IN',
    label: 'English (India)',
    buttonPrompt: 'Tap Mic & Speak Your Problem',
    listeningText: 'Listening & Recording... Tap to Stop',
    guideSpeech:
      'Tap the microphone button and speak your civic problem clearly, such as a pothole, garbage overflow, broken streetlight, or water leak.',
  },
];

function detectCategoryFromSpeech(text) {
  const t = (text || '').toLowerCase();
  if (/pothole|road|crater|asphalt|खड्डा|खड्डे|रस्ता|सड़क|गड्ढा|गड्ढे/.test(t)) {
    return 'Potholes';
  }
  if (/garbage|trash|waste|bin|dump|कचरा|घाण|कूड़ा|गंदगी/.test(t)) {
    return 'Garbage overflow';
  }
  if (/light|lamp|dark|bulb|pole|बत्ती|दिवा|लाइट|अंधेरा|खंभा/.test(t)) {
    return 'Broken streetlights';
  }
  if (/water|pipe|leak|tap|पाणी|नल|पाइप|गळती|पानी|लीक/.test(t)) {
    return 'Water leakage';
  }
  if (/drain|sewer|gutter|flood|नाली|गटार|नाला|जलभराव/.test(t)) {
    return 'Drainage problems';
  }
  return null;
}

export default function VoiceComplaintBox({ onVoiceResult }) {
  const [language, setLanguage] = useState('mr-IN');
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const transcriptRef = useRef('');

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const speakGuide = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(currentLang.guideSpeech);
    utter.lang = currentLang.code;
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const stopRecording = () => {
    setRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startRecording = async () => {
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      transcriptRef.current = '';
      setTranscript('');
      setInterim('');
      setSeconds(0);

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const preview = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return preview;
        });

        const finalText = transcriptRef.current.trim();
        const detectedCat = detectCategoryFromSpeech(finalText);
        if (onVoiceResult) {
          onVoiceResult({
            audioBlob: blob,
            audioPreviewUrl: preview,
            transcript: finalText,
            language,
            suggestedCategory: detectedCat,
          });
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);

      timerRef.current = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);

      // Start Speech-to-Text simultaneously if browser supports Web Speech API
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const recognition = new SpeechRec();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          let finalPart = '';
          let interimPart = '';
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal) {
              finalPart += res[0].transcript + ' ';
            } else {
              interimPart += res[0].transcript;
            }
          }
          const combined = finalPart.trim();
          if (combined) {
            transcriptRef.current = combined;
            setTranscript(combined);
          }
          setInterim(interimPart);
        };

        recognition.onerror = () => {
          // Audio recording still continues cleanly even if browser Speech API fails
        };

        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch {}
      }
    } catch (err) {
      setErrorMsg(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access in your browser.'
          : 'Could not access microphone. Please check your device settings.'
      );
    }
  };

  const clearVoiceNote = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl('');
    setTranscript('');
    setInterim('');
    setSeconds(0);
    transcriptRef.current = '';
    if (onVoiceResult) {
      onVoiceResult({
        audioBlob: null,
        audioPreviewUrl: '',
        transcript: '',
        language,
        suggestedCategory: null,
      });
    }
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <section className="bg-light-secondary-container/45 border-2 border-light-secondary rounded-md p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-sm text-light-primary flex items-center gap-2">
            <Mic className="w-5 h-5 text-light-secondary" />
            Voice Complaint / तक्रार बोला (Voice-to-Text)
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
            Don&apos;t want to type? Speak in Marathi, Hindi, or English — we convert your voice to text and attach your voice note automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={speakGuide}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-secondary bg-light-surface-container-lowest text-light-secondary font-label text-label-sm hover:bg-light-secondary-container"
        >
          <Volume2 className="w-4 h-4" /> Listen Guide / ऐका
        </button>
      </div>

      {/* Language Selector + Big Mic Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <label className="flex items-center gap-2 bg-light-surface-container-lowest border border-light-outline-variant rounded px-3 py-2">
          <Languages className="w-4 h-4 text-light-primary shrink-0" />
          <select
            value={language}
            disabled={recording}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Voice language"
            className="border-0 bg-transparent p-0 pr-6 text-body-md font-label text-light-on-surface focus:ring-0"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>

        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className="flex-1 inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-95 shadow-sm transition-all"
          >
            <Mic className="w-5 h-5" />
            <span>{currentLang.buttonPrompt}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="flex-1 inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded bg-light-error text-light-on-error font-label text-label-lg animate-pulse"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>
              {currentLang.listeningText} ({formatTimer(seconds)})
            </span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {errorMsg}
        </div>
      )}

      {!speechSupported && (
        <p className="font-body text-xs text-light-on-surface-variant">
          Note: Live speech-to-text transcription works best in Chrome or Edge. Your voice audio note will still be recorded and attached for municipal officers.
        </p>
      )}

      {(transcript || interim) && (
        <div className="p-3 rounded bg-light-surface-container-lowest border border-light-outline-variant">
          <span className="font-label text-label-sm text-light-secondary block mb-1">
            Converted Text Preview:
          </span>
          <p className="font-body text-body-md text-light-on-surface">
            {transcript}
            {interim && <span className="text-light-outline"> {interim}</span>}
          </p>
        </div>
      )}

      {audioUrl && !recording && (
        <div className="p-3 rounded bg-light-surface-container-lowest border border-light-secondary flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-light-priority-low font-label text-label-sm">
            <CheckCircle2 className="w-4 h-4" />
            <span>Voice Note Recorded ({formatTimer(seconds)})</span>
          </div>
          <audio controls src={audioUrl} className="h-9 max-w-full flex-1 min-w-[200px]" />
          <button
            type="button"
            onClick={clearVoiceNote}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-light-outline-variant text-light-error font-label text-label-sm hover:bg-light-error-container/40"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
      )}
    </section>
  );
}
