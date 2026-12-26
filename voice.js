(function () {
  const MC = (window.MC = window.MC || {});

  let activeRecognition = null;
  let speaking = false;

  function pickVoice(langCode) {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (langCode === 'kn') {
      return (
        voices.find(function (v) { return v.lang && v.lang.toLowerCase().startsWith('kn'); }) ||
        voices.find(function (v) { return v.lang && v.lang.toLowerCase().includes('in'); }) ||
        null
      );
    }
    return (
      voices.find(function (v) { return v.lang && v.lang.toLowerCase() === 'en-in'; }) ||
      voices.find(function (v) { return v.lang && v.lang.toLowerCase().startsWith('en'); }) ||
      null
    );
  }

  function speak(text) {
    if (!text) return false;
    if (!('speechSynthesis' in window)) {
      MC.showToast && MC.showToast(text);
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const lang = MC.getLang();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang === 'kn' ? 'kn-IN' : 'en-IN';
      const voice = pickVoice(lang);
      if (voice) utter.voice = voice;
      utter.rate = 0.94;
      utter.onstart = function () {
        speaking = true;
        MC.emit('voice-status', { speaking: true });
      };
      utter.onend = function () {
        speaking = false;
        MC.emit('voice-status', { speaking: false });
      };
      utter.onerror = function () {
        speaking = false;
        MC.emit('voice-status', { speaking: false });
      };
      window.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    speaking = false;
    MC.emit('voice-status', { speaking: false });
  }

  function isSpeaking() {
    return speaking;
  }

  function isRecognitionSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function matchCommandRoute(transcript) {
    const text = (transcript || '').toLowerCase();
    const map = [
      { route: 'vaccination', keywords: ['vaccin', 'immun', 'ಲಸಿಕೆ', 'ಚುಚ್ಚುಮದ್ದು'] },
      { route: 'appointments', keywords: ['appoint', 'book', 'checkup', 'doctor visit', 'ಭೇಟಿ', 'ತಪಾಸಣೆ'] },
      { route: 'queue', keywords: ['queue', 'token', 'wait', 'ಸರತಿ', 'ಟೋಕನ್'] },
      { route: 'pregnancy', keywords: ['pregnan', 'week', 'trimester', 'kick', 'ಗರ್ಭ', 'ವಾರ'] },
      { route: 'records', keywords: ['record', 'report', 'scan', 'lab', 'ದಾಖಲೆ', 'ವರದಿ'] },
      { route: 'education', keywords: ['guide', 'educat', 'food', 'diet', 'ಮಾರ್ಗದರ್ಶಿ', 'ಆಹಾರ'] },
      { route: 'emergency', keywords: ['emergen', 'sos', 'help', 'ambulance', 'ತುರ್ತು', 'ಸಹಾಯ', 'ಆಂಬ್ಯುಲೆನ್ಸ್'] },
      { route: 'settings', keywords: ['setting', 'language', 'ಸೆಟ್ಟಿಂಗ್', 'ಭಾಷೆ'] }
    ];
    for (let i = 0; i < map.length; i++) {
      for (let j = 0; j < map[i].keywords.length; j++) {
        if (text.indexOf(map[i].keywords[j]) !== -1) {
          return map[i].route;
        }
      }
    }
    return null;
  }

  function startListening(onResult, onError) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      onError && onError('unsupported');
      return false;
    }
    try {
      if (activeRecognition) {
        activeRecognition.abort();
      }
      const rec = new SR();
      activeRecognition = rec;
      rec.lang = MC.getLang() === 'kn' ? 'kn-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = function (ev) {
        const transcript = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
        onResult && onResult(transcript, matchCommandRoute(transcript));
      };
      rec.onerror = function (ev) {
        onError && onError(ev.error || 'error');
      };
      rec.onend = function () {
        activeRecognition = null;
        MC.emit('voice-listening', { listening: false });
      };
      MC.emit('voice-listening', { listening: true });
      rec.start();
      return true;
    } catch (e) {
      onError && onError('error');
      return false;
    }
  }

  MC.Voice = {
    speak: speak,
    stop: stopSpeaking,
    isSpeaking: isSpeaking,
    isRecognitionSupported: isRecognitionSupported,
    startListening: startListening,
    matchCommandRoute: matchCommandRoute
  };
})();
