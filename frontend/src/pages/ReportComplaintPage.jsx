import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Camera,
  MapPin,
  LocateFixed,
  AlertTriangle,
  ThumbsUp,
  Send,
  Upload,
  CheckCircle2,
  Loader2,
  Navigation,
  Bot,
  FileText,
} from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import NagpurMap from '../components/NagpurMap';
import VoiceComplaintBox from '../components/VoiceComplaintBox';
import ComplaintChatbot from '../components/ComplaintChatbot';
import { PriorityBadge } from '../components/Badges';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  COMPLAINT_CATEGORIES,
  AMRAVATI_CENTER,
  AMRAVATI_WARDS,
  AMRAVATI_LOCATIONS,
} from '../lib/constants';
import { apiFetch, uploadPhoto, uploadAudio } from '../lib/api';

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

function getBrowserPosition(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export default function ReportComplaintPage() {
  const [searchParams] = useSearchParams();
  const initialCat = COMPLAINT_CATEGORIES.some((c) => c.value === searchParams.get('cat'))
    ? searchParams.get('cat')
    : 'Potholes';
  const initialMode = searchParams.get('mode') === 'voice' ? 'chatbot' : 'form';

  const { user, profile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [reportMode, setReportMode] = useState(initialMode); // 'form' | 'chatbot'
  const [category, setCategory] = useState(initialCat);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ward, setWard] = useState(
    AMRAVATI_WARDS.includes(profile?.ward) ? profile.ward : AMRAVATI_WARDS[0]
  );
  const [address, setAddress] = useState('');
  const [reportedSeverity, setReportedSeverity] = useState(24);
  const [coords, setCoords] = useState({ lat: AMRAVATI_CENTER[0], lng: AMRAVATI_CENTER[1] });
  const [mapZoom, setMapZoom] = useState(14);
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('idle');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [voiceBlob, setVoiceBlob] = useState(null);
  const [voiceLanguage, setVoiceLanguage] = useState('mr-IN');

  const [duplicates, setDuplicates] = useState([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [upvotingDupId, setUpvotingDupId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const applyCoordinates = useCallback(async (lat, lng, { autoAddress = false, accuracy = null } = {}) => {
    const cleanLat = Number(lat.toFixed(6));
    const cleanLng = Number(lng.toFixed(6));
    setCoords({ lat: cleanLat, lng: cleanLng });
    setGpsAccuracy(accuracy);
    if (autoAddress) {
      const resolvedAddr = await reverseGeocode(cleanLat, cleanLng);
      if (resolvedAddr) {
        setAddress(resolvedAddr);
      }
    }
  }, []);

  const handleUseGPS = useCallback(
    async ({ silent = false } = {}) => {
      if (!navigator.geolocation) {
        setGpsStatus('error');
        if (!silent) addToast('Geolocation is not supported by your browser.', 'error');
        return;
      }

      setLocating(true);
      try {
        let pos;
        try {
          pos = await getBrowserPosition({
            enableHighAccuracy: true,
            timeout: 7000,
            maximumAge: 60000,
          });
        } catch (err) {
          if (err.code === 1) throw err;
          pos = await getBrowserPosition({
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000,
          });
        }

        setGpsStatus('granted');
        setMapZoom(16);
        await applyCoordinates(pos.coords.latitude, pos.coords.longitude, {
          autoAddress: true,
          accuracy: Math.round(pos.coords.accuracy || 50),
        });
        if (!silent) {
          addToast('Current GPS location captured and address filled.', 'success');
        }
      } catch (err) {
        if (err?.code === 1) {
          setGpsStatus('denied');
          if (!silent) {
            addToast(
              'Location access was blocked. Allow location in your browser address bar, or click directly on the Amravati map.',
              'error'
            );
          }
        } else {
          setGpsStatus('error');
          if (!silent) {
            addToast(
              'Could not acquire GPS signal. Select an Amravati landmark or click on the map to pin your location.',
              'error'
            );
          }
        }
      } finally {
        setLocating(false);
      }
    },
    [addToast, applyCoordinates]
  );

  useEffect(() => {
    let active = true;
    if (!navigator.geolocation) return;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (!active) return;
          if (res.state === 'granted') {
            handleUseGPS({ silent: true });
          } else if (res.state === 'denied') {
            setGpsStatus('denied');
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [handleUseGPS]);

  const checkNearbyDuplicates = useCallback(async (lat, lng, cat) => {
    setCheckingDuplicates(true);
    try {
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        category: cat,
        radius: '100',
      });
      const data = await apiFetch(`/api/complaints/duplicates?${params.toString()}`);
      setDuplicates(data.duplicates || []);
    } catch {
      setDuplicates([]);
    } finally {
      setCheckingDuplicates(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkNearbyDuplicates(coords.lat, coords.lng, category);
    }, 350);
    return () => clearTimeout(timer);
  }, [coords.lat, coords.lng, category, checkNearbyDuplicates]);

  const handleVoiceResult = ({ audioBlob, transcript, language, suggestedCategory }) => {
    setVoiceBlob(audioBlob);
    if (language) setVoiceLanguage(language);
    if (suggestedCategory) {
      setCategory(suggestedCategory);
      addToast(`Category auto-selected from voice: ${suggestedCategory}`, 'info');
    }
    if (transcript) {
      setDescription((prev) => (prev ? `${prev}\n${transcript}` : transcript));
      setTitle((prev) => prev || transcript.slice(0, 75));
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Only JPG, PNG, or WEBP photographs are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Photograph size must be under 5 MB.');
      return;
    }
    setErrorMsg('');
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleUpvoteDuplicate = async (dupId) => {
    if (!user?.id) return;
    setUpvotingDupId(dupId);
    try {
      await apiFetch(`/api/complaints/${dupId}/vote`, { method: 'POST' });
      addToast('Upvoted existing nearby complaint! Redirecting to tracking view.', 'success');
      navigate(`/complaints/${dupId}`);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setUpvotingDupId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user?.id) {
      setErrorMsg('You must be signed in to submit a complaint.');
      return;
    }
    if (!voiceBlob && title.trim().length < 5) {
      setErrorMsg('Please enter a descriptive title (or record a voice note).');
      return;
    }
    if (!voiceBlob && description.trim().length < 10) {
      setErrorMsg('Please provide issue details (or record a voice note).');
      return;
    }
    if (address.trim().length < 4) {
      setErrorMsg('Please enter a nearby landmark or street address (or tap Allow & Use Current Location).');
      return;
    }

    setSubmitting(true);
    try {
      let uploadedPhotoUrl = null;
      if (photoFile) {
        uploadedPhotoUrl = await uploadPhoto(photoFile);
      }
      let uploadedVoiceUrl = null;
      if (voiceBlob) {
        uploadedVoiceUrl = await uploadAudio(voiceBlob, 'citizen-voice-note.webm');
      }

      const data = await apiFetch('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          ward,
          address: address.trim(),
          latitude: coords.lat,
          longitude: coords.lng,
          photoUrl: uploadedPhotoUrl,
          voiceNoteUrl: uploadedVoiceUrl,
          voiceLanguage: uploadedVoiceUrl ? voiceLanguage : null,
          reportedSeverity,
        }),
      });

      addToast(`Complaint ${data.complaint.reference_id} submitted successfully!`, 'success');
      navigate(`/complaints/${data.complaint.id}`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CitizenLayout>
      <div className="max-w-4xl mx-auto flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">Report a Civic Issue</h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Use the Guided Voice Assistant Chatbot (no typing needed) or fill out the form with voice-to-text.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant self-start">
            <button
              type="button"
              onClick={() => setReportMode('chatbot')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-md transition-colors ${
                reportMode === 'chatbot'
                  ? 'bg-light-secondary text-light-on-secondary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <Bot className="w-4 h-4" /> Voice Chatbot
            </button>
            <button
              type="button"
              onClick={() => setReportMode('form')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-md transition-colors ${
                reportMode === 'form'
                  ? 'bg-light-primary text-light-on-primary shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <FileText className="w-4 h-4" /> Standard Form
            </button>
          </div>
        </div>

        {reportMode === 'chatbot' ? (
          <ComplaintChatbot autoSpeakOnMount={true} />
        ) : (
          <>
            {/* Voice-to-Text + Audio Voice Note Box */}
            <VoiceComplaintBox onVoiceResult={handleVoiceResult} />

            {/* Duplicate Detection Banner */}
            {duplicates.length > 0 && (
              <div className="bg-light-priority-high-container border border-light-priority-high rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-start gap-2.5 text-light-on-priority-high-container">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-title text-title-md">
                      Possible Duplicate Issue Found Nearby (~100m)
                    </h2>
                    <p className="font-body text-body-sm mt-0.5">
                      An unresolved <span className="font-label">{category}</span> report already exists near your selected pin. Upvote it to boost its priority instead of creating a duplicate!
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 mt-1">
                  {duplicates.map((dup) => (
                    <div
                      key={dup.id}
                      className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-mono-md text-light-primary">{dup.reference_id}</span>
                          <PriorityBadge score={dup.priority_score} tier={dup.priority_tier} />
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            ~{Math.round(dup.distance_meters)}m away
                          </span>
                        </div>
                        <Link
                          to={`/complaints/${dup.id}`}
                          className="font-label text-label-lg text-light-on-surface hover:text-light-primary block mt-0.5"
                        >
                          {dup.title}
                        </Link>
                        <p className="font-body text-body-sm text-light-on-surface-variant">{dup.address}</p>
                      </div>
                      <button
                        type="button"
                        disabled={upvotingDupId === dup.id}
                        onClick={() => handleUpvoteDuplicate(dup.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 disabled:opacity-60"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span>Upvote Existing ({dup.upvote_count})</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-lg"
            >
              {errorMsg && (
                <div className="p-3 rounded bg-light-error-container text-light-on-error-container font-body text-body-sm">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Issue Category *</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded border-light-outline-variant text-body-md"
                  >
                    {COMPLAINT_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label} ({c.department})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Amravati Ward *</span>
                  <select
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="rounded border-light-outline-variant text-body-md"
                  >
                    {AMRAVATI_WARDS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Complaint Title {voiceBlob ? '(Auto-filled if blank)' : '*'}
                </span>
                <input
                  type="text"
                  required={!voiceBlob}
                  minLength={voiceBlob ? 0 : 5}
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep pothole near Rajapeth Square, Amravati"
                  className="rounded border-light-outline-variant text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">
                  Detailed Description {voiceBlob ? '(Voice transcript or optional)' : '*'}
                </span>
                <textarea
                  required={!voiceBlob}
                  minLength={voiceBlob ? 0 : 10}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Speak using the Voice box above or type details here..."
                  className="rounded border-light-outline-variant text-body-md"
                />
              </label>

              <div className="p-gutter-md rounded bg-light-surface border border-light-outline-variant">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Citizen Estimated Severity (Subject to AMC Verification)
                  </span>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">{reportedSeverity} / 40</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={2}
                  value={reportedSeverity}
                  onChange={(e) => setReportedSeverity(Number(e.target.value))}
                  className="w-full accent-light-primary"
                />
                <div className="flex justify-between text-xs text-light-on-surface-variant mt-1">
                  <span>Minor Nuisance</span>
                  <span>Moderate Disruption</span>
                  <span>Severe Public Hazard</span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-light-on-surface">Issue Photograph (JPG/PNG/WEBP, max 5MB)</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-center">
                  <label className="border-2 border-dashed border-light-outline-variant rounded-md p-gutter-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-light-secondary bg-light-surface text-center">
                    <Upload className="w-6 h-6 text-light-primary" />
                    <span className="font-label text-label-md text-light-on-surface">
                      {photoFile ? photoFile.name : 'Click to upload photo'}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Clear photo speeds up Amravati Municipal verification
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                  </label>

                  {photoPreview ? (
                    <div className="relative rounded-md overflow-hidden border border-light-outline-variant h-40">
                      <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-light-primary/85 text-light-on-primary text-xs font-label inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Photo Ready
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low h-40 flex flex-col items-center justify-center text-light-on-surface-variant gap-1">
                      <Camera className="w-6 h-6 text-light-outline" />
                      <span className="font-body text-body-sm">No photograph selected</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-label text-label-md text-light-on-surface block">
                      Pin Exact Location on Amravati Map *
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Allow GPS access for your current location, or click/drag the marker on the map.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleUseGPS({ silent: false })}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 disabled:opacity-60"
                    >
                      {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                      <span>{locating ? 'Detecting GPS...' : 'Allow & Use Current Location'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMapZoom(14);
                        applyCoordinates(AMRAVATI_CENTER[0], AMRAVATI_CENTER[1], { autoAddress: true });
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-light-surface-container-low"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Center Amravati
                    </button>
                  </div>
                </div>

                {gpsStatus === 'denied' && (
                  <div className="p-3 rounded bg-light-priority-medium-container text-light-on-priority-medium-container font-body text-body-sm">
                    Browser location permission is currently blocked. Click the lock/location icon in your browser&apos;s address bar to allow location access, or pick an Amravati area below / click the map.
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface-variant mr-1">Amravati Areas:</span>
                  {AMRAVATI_LOCATIONS.map((loc) => (
                    <button
                      key={loc.name}
                      type="button"
                      onClick={() => {
                        setWard(loc.ward);
                        setMapZoom(15);
                        applyCoordinates(loc.lat, loc.lng, { autoAddress: false });
                        if (!address) setAddress(`${loc.name}, Amravati`);
                      }}
                      className="px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface text-label-sm font-label text-light-on-surface hover:border-light-secondary hover:text-light-primary"
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>

                <NagpurMap
                  pickerMode={true}
                  selectedPosition={coords}
                  gpsAccuracy={gpsAccuracy}
                  zoom={mapZoom}
                  onPickPosition={(lat, lng) => applyCoordinates(lat, lng, { autoAddress: true })}
                  heightClass="h-[340px]"
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm items-center">
                  <label className="md:col-span-2 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface">Street Address / Landmark *</span>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. Rajapeth Main Rd, Near Irwin Chowk, Amravati"
                      className="rounded border-light-outline-variant text-body-md"
                    />
                  </label>
                  <div className="p-2.5 rounded bg-light-surface border border-light-outline-variant flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                      <MapPin className="w-3.5 h-3.5 text-light-secondary" />
                      {gpsAccuracy ? `GPS (±${gpsAccuracy}m)` : 'Pin GPS'}
                    </span>
                    <span className="font-mono text-xs text-light-primary">
                      {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                    </span>
                  </div>
                </div>

                {checkingDuplicates && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Checking for duplicate reports within 100 meters...
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                <Link
                  to="/citizen"
                  className="px-gutter-lg py-2.5 rounded border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{submitting ? 'Submitting...' : 'Submit Complaint'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </CitizenLayout>
  );
}
