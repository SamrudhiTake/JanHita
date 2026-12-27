import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Mic,
  Square,
  Volume2,
  MapPin,
  Camera,
  Send,
  RotateCcw,
  Loader2,
  CheckCircle2,
  Languages,
} from 'lucide-react';
import { CategoryIcon } from './Badges';
import ShareWhatsAppButton from './ShareWhatsAppButton';
import { COMPLAINT_CATEGORIES, AMRAVATI_CENTER } from '../lib/constants';
import { apiFetch, uploadAudio, uploadPhoto } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const COPY = {
  'mr-IN': {
    langLabel: 'भाषा निवडा:',
    title: 'सिव्हिकपल्स आवाज सहाय्यक (Chatbot)',
    subtitle: 'प्रश्नांची सोपी उत्तरे द्या किंवा माइकवर बोला — आम्ही तक्रार नोंदवू.',
    q1: 'नमस्कार! तुम्हाला कोणती समस्या नोंदवायची आहे? खालीलपैकी एक निवडा किंवा माइकवर बोला.',
    q2: 'ठीक आहे! समस्येबद्दल थोडक्यात बोला (माइक दाबा) किंवा टाइप करा.',
    q3: 'ही समस्या कुठे आहे? "माझे GPS लोकेशन घ्या" दाबा किंवा पत्ता बोला.',
    q4: 'फोटो असल्यास जोडा (ऐच्छिक), किंवा थेट "तक्रार सबमिट करा" दाबा.',
    gpsBtn: 'माझे आत्ताचे GPS लोकेशन घ्या',
    micBtn: 'आवाजात बोला',
    micHint: 'तुमची समस्या बोला',
    stopBtn: 'थांबवा',
    submitBtn: 'तक्रार सबमिट करा',
    photoBtn: 'फोटो काढा / जोडा (ऐच्छिक)',
    textPlaceholder2: 'किंवा समस्येबद्दल लिहा...',
    textPlaceholder3: 'किंवा पत्ता / ठिकाण लिहा...',
    donePrefix: 'तुमची तक्रार यशस्वीरित्या नोंदवली आहे! क्रमांक:',
    categories: {
      Potholes: 'रस्ता / खड्डे',
      'Garbage overflow': 'कचरा समस्या',
      'Broken streetlights': 'बंद पथदिवे',
      'Water leakage': 'पाणी गळती',
      'Drainage problems': 'गटार / नाली',
      'Other issues': 'इतर समस्या',
    },
  },
  'hi-IN': {
    langLabel: 'भाषा चुनें:',
    title: 'सिविकपल्स वॉइस सहायक (Chatbot)',
    subtitle: 'आसान सवालों के जवाब दें या माइक पर बोलें — हम शिकायत दर्ज करेंगे।',
    q1: 'नमस्ते! आप किस समस्या की शिकायत करना चाहते हैं? नीचे चुनें या माइक पर बोलें।',
    q2: 'ठीक है! समस्या के बारे में बोलें (माइक दबाएं) या लिखें।',
    q3: 'यह समस्या कहाँ है? "मेरा GPS लोकेशन लें" दबाएं या पता बोलें।',
    q4: 'यदि फोटो है तो जोड़ें (वैकल्पिक), या सीधे "शिकायत सबमिट करें" दबाएं।',
    gpsBtn: 'मेरा वर्तमान GPS लोकेशन लें',
    micBtn: 'आवाज़ में बोलें',
    micHint: 'अपनी समस्या बोलें',
    stopBtn: 'रोकें',
    submitBtn: 'शिकायत सबमिट करें',
    photoBtn: 'फोटो लें / अपलोड करें (वैकल्पिक)',
    textPlaceholder2: 'या समस्या के बारे में लिखें...',
    textPlaceholder3: 'या क्षेत्र / पता लिखें...',
    donePrefix: 'आपकी शिकायत दर्ज हो गई है! संदर्भ संख्या:',
    categories: {
      Potholes: 'सड़क / गड्ढे',
      'Garbage overflow': 'कचरा समस्या',
      'Broken streetlights': 'खराब स्ट्रीट लाइट',
      'Water leakage': 'पानी रिसाव',
      'Drainage problems': 'नाली / जलभराव',
      'Other issues': 'अन्य समस्या',
    },
  },
  'en-IN': {
    langLabel: 'Select Language:',
    title: 'CivicPulse Guided Voice Assistant',
    subtitle: 'Answer 4 simple questions by tapping or speaking — no typing required.',
    q1: 'Hello! What civic problem would you like to report? Tap a picture below or speak.',
    q2: 'Got it! Please tap the Mic and tell us what happened in your own words.',
    q3: 'Where is this issue located? Tap "Use My Current GPS Location" or speak the landmark.',
    q4: 'Add a photo if you have one (optional), then tap Submit Complaint.',
    gpsBtn: 'Use My Current GPS Location',
    micBtn: 'Tap to Speak',
    micHint: 'Speak your problem',
    stopBtn: 'Stop Recording',
    submitBtn: 'Submit Complaint',
    photoBtn: 'Take / Upload Photo (Optional)',
    textPlaceholder2: 'Or type issue details...',
    textPlaceholder3: 'Or type area / landmark...',
    donePrefix: 'Your complaint has been submitted! Reference ID:',
    categories: {
      Potholes: 'Potholes & Road Damage',
      'Garbage overflow': 'Garbage Overflow',
      'Broken streetlights': 'Broken Streetlights',
      'Water leakage': 'Water Leakage',
      'Drainage problems': 'Drainage Problems',
      'Other issues': 'Other Civic Hazards',
    },
  },
};

const LANGUAGE_OPTIONS = [
  { code: 'mr-IN', label: 'मराठी', sub: 'Marathi' },
  { code: 'hi-IN', label: 'हिंदी', sub: 'Hindi' },
  { code: 'en-IN', label: 'English', sub: 'English' },
];

async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const a = data.address || {};
    const parts = [
      a.road || a.pedestrian || a.neighbourhood,
      a.suburb || a.city_district || a.town || a.village,
      a.city || a.state_district || 'Amravati',
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : data.display_name || null;
  } catch {
    return null;
  }
}

function detectCategoryFromSpeech(text) {
  const t = (text || '').toLowerCase();
  if (/pothole|road|crater|asphalt|खड्डा|खड्डे|रस्ता|सड़क|गड्ढा|गड्ढे/.test(t)) {
    return COMPLAINT_CATEGORIES[0];
  }
  if (/garbage|trash|waste|bin|dump|कचरा|घाण|कूड़ा|गंदगी/.test(t)) {
    return COMPLAINT_CATEGORIES[1];
  }
  if (/light|lamp|dark|bulb|pole|बत्ती|दिवा|लाइट|अंधेरा|खंभा/.test(t)) {
    return COMPLAINT_CATEGORIES[2];
  }
  if (/water|pipe|leak|tap|पाणी|नल|पाइप|गळती|पानी|लीक/.test(t)) {
    return COMPLAINT_CATEGORIES[3];
  }
  if (/drain|sewer|gutter|flood|नाली|गटार|नाला|जलभराव/.test(t)) {
    return COMPLAINT_CATEGORIES[4];
  }
  return COMPLAINT_CATEGORIES[5];
}

export default function ComplaintChatbot({ autoSpeakOnMount = false }) {
  const { user, profile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [lang, setLang] = useState('mr-IN');
  const [step, setStep] = useState(1); // 1=category, 2=voice/desc, 3=location, 4=photo+submit, 5=done
  const [messages, setMessages] = useState([{ sender: 'bot', text: COPY['mr-IN'].q1 }]);

  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [textInput, setTextInput] = useState('');
  const [voiceBlob, setVoiceBlob] = useState(null);
  const [voicePreview, setVoicePreview] = useState('');
  const [coords, setCoords] = useState({ lat: AMRAVATI_CENTER[0], lng: AMRAVATI_CENTER[1] });
  const [address, setAddress] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [recording, setRecording] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState(null);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recRef = useRef(null);
  const transcriptRef = useRef('');
  const chatEndRef = useRef(null);

  const t = COPY[lang] || COPY['en-IN'];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, step]);

  useEffect(() => {
    if (autoSpeakOnMount) {
      speakText(COPY[lang].q1);
    }
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const speakText = (txt, langOverride) => {
    if (!window.speechSynthesis || !txt) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = langOverride || lang;
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const pushMessage = (sender, text, langOverride) => {
    setMessages((prev) => [...prev, { sender, text }]);
    if (sender === 'bot') speakText(text, langOverride);
  };

  const handleLanguageChange = (newLang) => {
    setLang(newLang);
    const nextCopy = COPY[newLang] || COPY['en-IN'];
    const qMap = { 1: nextCopy.q1, 2: nextCopy.q2, 3: nextCopy.q3, 4: nextCopy.q4 };
    if (qMap[step]) {
      pushMessage('bot', qMap[step], newLang);
    }
  };

  const handleSelectCategory = (catObj) => {
    setCategory(catObj.value);
    const localizedLabel = t.categories?.[catObj.value] || catObj.label;
    pushMessage('user', localizedLabel);
    setStep(2);
    pushMessage('bot', t.q2);
  };

  const stopVoiceCapture = () => {
    setRecording(false);
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {}
      recRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  const startVoiceCapture = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      addToast('Microphone is not supported in this browser.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      transcriptRef.current = '';

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setVoiceBlob(blob);
        setVoicePreview(url);

        const spoken = transcriptRef.current.trim();
        if (step === 1) {
          const detected = detectCategoryFromSpeech(spoken);
          setCategory(detected.value);
          if (spoken) setDescription(spoken);
          pushMessage('user', spoken ? `🎤 "${spoken}"` : `🎤 ${detected.label}`);
          setStep(2);
          pushMessage('bot', t.q2);
        } else if (step === 2) {
          const finalDesc = spoken || 'Voice note recorded by citizen.';
          setDescription(finalDesc);
          pushMessage('user', spoken ? `🎤 "${spoken}"` : '🎤 Voice note recorded');
          setStep(3);
          pushMessage('bot', t.q3);
        } else if (step === 3) {
          const addr = spoken || 'Amravati (Spoken location attached)';
          setAddress(addr);
          pushMessage('user', `📍 "${addr}"`);
          setStep(4);
          pushMessage('bot', t.q4);
        }
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.lang = lang;
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let txt = '';
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) txt += event.results[i][0].transcript + ' ';
          }
          if (txt.trim()) transcriptRef.current = txt.trim();
        };
        try {
          rec.start();
          recRef.current = rec;
        } catch {}
      }
    } catch {
      addToast('Please allow microphone permission in your browser.', 'error');
    }
  };

  const handleSendText = (e) => {
    e.preventDefault();
    const val = textInput.trim();
    if (!val) return;
    setTextInput('');

    if (step === 2) {
      setDescription(val);
      pushMessage('user', val);
      setStep(3);
      pushMessage('bot', t.q3);
    } else if (step === 3) {
      setAddress(val);
      pushMessage('user', val);
      setStep(4);
      pushMessage('bot', t.q4);
    }
  };

  const handleCaptureGPS = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation not supported.', 'error');
      return;
    }
    setLocating(true);
    const onPos = async (pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      setCoords({ lat, lng });
      const resolved = (await reverseGeocode(lat, lng)) || `Amravati (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      setAddress(resolved);
      setLocating(false);
      pushMessage('user', `📍 ${resolved}`);
      setStep(4);
      pushMessage('bot', t.q4);
    };
    navigator.geolocation.getCurrentPosition(
      onPos,
      () => {
        navigator.geolocation.getCurrentPosition(
          onPos,
          () => {
            setLocating(false);
            addToast('Location blocked. Speak or type your area name instead.', 'error');
          },
          { enableHighAccuracy: false, timeout: 10000 }
        );
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleSubmit = async () => {
    if (!user?.id) {
      addToast('Please sign in first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let photoUrl = null;
      if (photoFile) {
        photoUrl = await uploadPhoto(photoFile);
      }
      let voiceNoteUrl = null;
      if (voiceBlob) {
        voiceNoteUrl = await uploadAudio(voiceBlob, 'chatbot-voice.webm');
      }

      const finalTitle =
        description && description.length >= 8 && !description.startsWith('Voice note')
          ? description.slice(0, 75)
          : `${category} issue in Amravati`;

      const data = await apiFetch('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({
          title: finalTitle,
          description: description || `Reported ${category} via CivicPulse Voice Assistant.`,
          category: category || 'Other issues',
          ward: profile?.ward || 'Ward 01 (Rajapeth)',
          address: address || 'Amravati Municipal Area',
          latitude: coords.lat,
          longitude: coords.lng,
          photoUrl,
          voiceNoteUrl,
          voiceLanguage: lang,
          reportedSeverity: 24,
        }),
      });

      setCreatedComplaint(data.complaint);
      setStep(5);
      pushMessage('bot', `${t.donePrefix} ${data.complaint.reference_id}`);
      addToast(`Complaint ${data.complaint.reference_id} registered!`, 'success');
    } catch (err) {
      addToast(err.message || 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetChat = () => {
    setStep(1);
    setCategory('');
    setDescription('');
    setVoiceBlob(null);
    setVoicePreview('');
    setAddress('');
    setPhotoFile(null);
    setPhotoPreview('');
    setCreatedComplaint(null);
    setMessages([{ sender: 'bot', text: t.q1 }]);
  };

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-light-primary text-light-on-primary p-gutter-md flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-light-secondary text-light-on-secondary inline-flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-title text-title-md leading-tight">{t.title}</h2>
            <p className="font-body text-xs text-light-inverse-primary">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 bg-light-primary-container rounded px-2.5 py-1">
            <Languages className="w-3.5 h-3.5" />
            <select
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              aria-label="Assistant language"
              className="bg-transparent border-0 p-0 pr-5 text-xs font-label text-light-on-primary focus:ring-0"
            >
              <option value="mr-IN" className="text-light-on-surface">मराठी</option>
              <option value="hi-IN" className="text-light-on-surface">हिंदी</option>
              <option value="en-IN" className="text-light-on-surface">English</option>
            </select>
          </div>
          <button
            type="button"
            onClick={resetChat}
            title="Start over"
            className="p-1.5 rounded bg-light-primary-container hover:opacity-90"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Prominent Language Selector Bar (Marathi / Hindi / English) */}
      <div className="px-gutter-md py-2.5 bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
          <Languages className="w-4 h-4 text-light-secondary" />
          <span>{t.langLabel}</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                disabled={recording}
                onClick={() => handleLanguageChange(opt.code)}
                className={`px-3 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                  active
                    ? 'bg-light-secondary text-light-on-secondary border-light-secondary shadow-sm'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-light-secondary'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="p-gutter-md bg-light-surface max-h-[340px] overflow-y-auto flex flex-col gap-3">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-md px-3.5 py-2.5 text-body-md flex items-start gap-2 ${
                m.sender === 'user'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
              }`}
            >
              <span className="flex-1">{m.text}</span>
              {m.sender === 'bot' && (
                <button
                  type="button"
                  onClick={() => speakText(m.text)}
                  title="Listen"
                  aria-label="Listen to question"
                  className="p-1 rounded text-light-secondary hover:bg-light-secondary-container shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Interactive Reply Controls */}
      <div className="p-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3">
        {step === 1 && (
          <div className="flex flex-col gap-3">
            {!recording ? (
              <button
                type="button"
                onClick={startVoiceCapture}
                className="w-full py-3.5 px-4 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg inline-flex items-center justify-center gap-2.5 hover:opacity-95 shadow-sm"
              >
                <Mic className="w-5 h-5" />
                <span>{t.micBtn} ({t.micHint})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceCapture}
                className="w-full py-3.5 px-4 rounded bg-light-error text-light-on-error font-label text-label-lg inline-flex items-center justify-center gap-2.5 animate-pulse"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t.stopBtn}</span>
              </button>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMPLAINT_CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => handleSelectCategory(c)}
                  className="p-3 rounded border border-light-outline-variant bg-light-surface hover:border-light-secondary hover:bg-light-secondary-container/30 flex flex-col items-center text-center gap-1.5 transition-colors"
                >
                  <span className={`w-9 h-9 rounded inline-flex items-center justify-center ${c.iconBg}`}>
                    <CategoryIcon category={c.value} className="w-5 h-5" />
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface">
                    {t.categories?.[c.value] || c.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {(step === 2 || step === 3) && (
          <div className="flex flex-col gap-2.5">
            {step === 3 && (
              <button
                type="button"
                onClick={handleCaptureGPS}
                disabled={locating}
                className="w-full py-3 px-4 rounded bg-light-primary text-light-on-primary font-label text-label-lg inline-flex items-center justify-center gap-2 hover:bg-light-primary-container disabled:opacity-60"
              >
                {locating ? <Loader2 className="w-5 h-5 animate-spin" /> : <MapPin className="w-5 h-5" />}
                <span>{locating ? 'Detecting GPS...' : t.gpsBtn}</span>
              </button>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              {!recording ? (
                <button
                  type="button"
                  onClick={startVoiceCapture}
                  className="py-3 px-4 rounded bg-light-secondary text-light-on-secondary font-label text-label-md inline-flex items-center justify-center gap-2 hover:opacity-90"
                >
                  <Mic className="w-5 h-5" />
                  <span>{t.micBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopVoiceCapture}
                  className="py-3 px-4 rounded bg-light-error text-light-on-error font-label text-label-md inline-flex items-center justify-center gap-2 animate-pulse"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>{t.stopBtn}</span>
                </button>
              )}

              <form onSubmit={handleSendText} className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={step === 2 ? t.textPlaceholder2 : t.textPlaceholder3}
                  className="flex-1 rounded border-light-outline-variant text-body-md"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-3">
            {voicePreview && (
              <div className="p-2.5 rounded bg-light-surface border border-light-outline-variant flex items-center gap-2">
                <span className="font-label text-label-sm text-light-secondary">Voice Note:</span>
                <audio controls src={voicePreview} className="h-8 flex-1" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded border border-light-outline-variant bg-light-surface cursor-pointer hover:border-light-secondary font-label text-label-md">
                <Camera className="w-4 h-4 text-light-primary" />
                <span>{photoFile ? photoFile.name : t.photoBtn}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setPhotoFile(f);
                      setPhotoPreview(URL.createObjectURL(f));
                    }
                  }}
                  className="hidden"
                />
              </label>

              {photoPreview && (
                <img src={photoPreview} alt="Preview" className="w-16 h-12 object-cover rounded border" />
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-priority-low text-light-on-priority-low font-label text-label-lg hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>{submitting ? 'Submitting...' : t.submitBtn}</span>
              </button>
            </div>
          </div>
        )}

        {step === 5 && createdComplaint && (
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded bg-light-priority-low-container text-light-on-priority-low-container">
            <div>
              <p className="font-label text-label-md">Reference ID: {createdComplaint.reference_id}</p>
              <p className="font-body text-body-sm">Share on WhatsApp so neighbors can upvote it!</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ShareWhatsAppButton complaint={createdComplaint} compact={true} />
              <button
                type="button"
                onClick={() => navigate(`/complaints/${createdComplaint.id}`)}
                className="px-4 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Track Complaint →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
