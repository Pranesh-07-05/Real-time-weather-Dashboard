const fs=require('fs'),p=require('path');
const B='c:/Users/ELCOT/.gemini/antigravity/brain/19ba6eb5-f09c-4249-9b14-47ba739d15b5/wed';

// Tamil Unicode constants (as JS string literals - Node handles these correctly)
// \u0bb5\u0bbe\u0ba9\u0bbf\u0bb2\u0bc8 = vaanilai (weather)
// \u0b95\u0bc7\u0b9f\u0bcd\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd = kEtkiREn (listening)
// \u0baa\u0bc1\u0bb0\u0bbf\u0baf\u0bb5\u0bbf\u0bb2\u0bcd\u0bb2\u0bc8 = puriyavillai (not understood)
// \u0bae\u0ba9\u0bcd\u0ba9\u0bbf\u0b95\u0bcd\u0b95\u0bb5\u0bc1\u0bae\u0bcd = mannikkavum (sorry)
// \u0bae\u0bc0\u0ba3\u0bcd\u0b9f\u0bc1\u0bae\u0bcd \u0b9a\u0bcb\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd = meendum solluNgaL (say again)
// \u0b87\u0baf\u0b95\u0bcd\u0b95\u0bc1 = iyakku (start/run)
// \u0ba8\u0bbf\u0bb1\u0bc1\u0ba4\u0bcd\u0ba4\u0bc1 = niRuththu (stop)
// \u0b8e\u0ba9\u0bcd \u0b87\u0b9f\u0bae\u0bcd = en idam (my location)

const TA = {
  weather:    "\u0bb5\u0bbe\u0ba9\u0bbf\u0bb2\u0bc8",
  temp:       "\u0bb5\u0bc6\u0baa\u0bcd\u0baa\u0ba8\u0bbf\u0bb2\u0bc8",
  rain:       "\u0bae\u0bb4\u0bc8",
  forecast:   "\u0b95\u0ba3\u0bbf\u0baa\u0bcd\u0baa\u0bc1",
  searching:  "\u0bb5\u0bbe\u0ba9\u0bbf\u0bb2\u0bc8 \u0ba4\u0b95\u0bb5\u0bb2\u0bcd \u0ba4\u0bc7\u0b9f\u0bc1\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd...",
  myLoc:      "\u0b8e\u0ba9\u0bcd \u0b87\u0b9f\u0bae\u0bcd",
  foundLoc:   "\u0b89\u0b99\u0bcd\u0b95\u0bb3\u0bcd \u0b87\u0b9f\u0ba4\u0bcd\u0ba4\u0bc8\u0b95\u0bcd \u0b95\u0ba3\u0bcd\u0b9f\u0bb1\u0bbf\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd",
  turnOn:     "\u0b87\u0baf\u0b95\u0bcd\u0b95\u0baa\u0bcd\u0baa\u0b9f\u0bc1\u0b95\u0bbf\u0bb1\u0ba4\u0bc1",
  turnOff:    "\u0ba8\u0bbf\u0bb1\u0bc1\u0ba4\u0bcd\u0ba4\u0baa\u0bcd\u0baa\u0b9f\u0bc1\u0b95\u0bbf\u0bb1\u0ba4\u0bc1",
  langChange: "\u0bae\u0bcb\u0bb4\u0bbf \u0bae\u0bbe\u0bb1\u0bcd\u0bb1\u0bc1\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd",
  demo:       "\u0b9f\u0bc6\u0bae\u0bcb \u0ba4\u0b95\u0bb5\u0bb2\u0bcd \u0b8f\u0bb1\u0bcd\u0bb1\u0bc1\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd",
  noUnderstand: "\u0bae\u0ba9\u0bcd\u0ba9\u0bbf\u0b95\u0bcd\u0b95\u0bb5\u0bc1\u0bae\u0bcd, \u0baa\u0bc1\u0bb0\u0bbf\u0baf\u0bb5\u0bbf\u0bb2\u0bcd\u0bb2\u0bc8. \u0bae\u0bc0\u0ba3\u0bcd\u0b9f\u0bc1\u0bae\u0bcd \u0b9a\u0bcb\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
  noUnderstandToast: "\u0baa\u0bc1\u0bb0\u0bbf\u0baf\u0bb5\u0bbf\u0bb2\u0bcd\u0bb2\u0bc8. \u0bae\u0bc0\u0ba3\u0bcd\u0b9f\u0bc1\u0bae\u0bcd \u0b9a\u0bcb\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
  curWeatherNo: "\u0bae\u0bc1\u0ba4\u0bb2\u0bbf\u0bb2\u0bcd \u0bbe\u0bb0\u0bc1 \u0ba8\u0b95\u0bb0\u0ba4\u0bcd\u0ba4\u0bc8\u0ba4\u0bcd \u0ba4\u0bc7\u0b9f\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd",
  listen:     "\u0b95\u0bc7\u0b9f\u0bcd\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd. \u0b95\u0b9f\u0bcd\u0b9f\u0bb3\u0bc8 \u0b9a\u0bcb\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
  english:    "\u0b86\u0b99\u0bcd\u0b95\u0bbf\u0bb2\u0bae\u0bcd",
  tamil:      "\u0ba4\u0bae\u0bbf\u0bb4\u0bcd",
  hindi:      "\u0b87\u0ba8\u0bcd\u0ba4\u0bbf",
};

const code = `// voiceEngine.js — Multi-language Voice Assistant
window.VoiceEngine = (function() {
  var recognition = null;
  var isListening = false;

  var LANG_MAP = {
    english:'en',spanish:'es',espanol:'es',french:'fr',francais:'fr',
    german:'de',deutsch:'de',portuguese:'pt',hindi:'hi',tamil:'ta',
    telugu:'te',bengali:'bn',arabic:'ar',chinese:'zh',mandarin:'zh',
    japanese:'ja',korean:'ko',russian:'ru',italian:'it',turkish:'tr'
  };

  var LANG_NAMES = {
    en:'English', es:'Espa\\u00f1ol', fr:'Fran\\u00e7ais', de:'Deutsch',
    pt:'Portugu\\u00eas', hi:'\\u0939\\u093f\\u0902\\u0926\\u0940',
    ta:'\\u0ba4\\u0bae\\u0bbf\\u0bb4\\u0bcd', te:'\\u0c24\\u0c46\\u0c32\\u0c41\\u0c17\\u0c41',
    bn:'\\u09ac\\u09be\\u0982\\u09b2\\u09be', ar:'\\u0627\\u0644\\u0639\\u0631\\u0628\\u064a\\u0629',
    zh:'\\u4e2d\\u6587', ja:'\\u65e5\\u672c\\u8a9e',
    ko:'\\ud55c\\uad6d\\uc5b4', ru:'\\u0420\\u0443\\u0441\\u0441\\u043a\\u0438\\u0439',
    it:'Italiano', tr:'T\\u00fcrk\\u00e7e'
  };

  var LOCALE_MAP = {
    en:'en-US',es:'es-ES',fr:'fr-FR',de:'de-DE',pt:'pt-BR',
    hi:'hi-IN',ta:'ta-IN',te:'te-IN',bn:'bn-IN',ar:'ar-SA',
    zh:'zh-CN',ja:'ja-JP',ko:'ko-KR',ru:'ru-RU',it:'it-IT',tr:'tr-TR'
  };

  // Tamil speech patterns (using actual Unicode stored in JSON)
  var TA_WORDS = ${JSON.stringify(TA)};

  function getLocale(c){ return LOCALE_MAP[c]||'en-US'; }

  function doWeather(city){
    if(window.WeatherEngine) WeatherEngine.fetchWeather(city);
    var inp=document.getElementById('city-search');
    if(inp) inp.value=city;
    showToast(TA_WORDS.weather+': '+city);
  }

  function processTamil(raw){
    var lo = raw.toLowerCase();
    // Current weather (no city)
    if(/\\u0bb5\\u0bbe\\u0ba9\\u0bbf\\u0bb2\\u0bc8\\s*(\\u0b8e\\u0ba9\\u0bcd\\u0ba9|\\u0b8e\\u0baa\\u0bcd\\u0baa\\u0b9f\\u0bbf|\\u0b9a\\u0bcb\\u0bb2\\u0bcd)/.test(raw)){
      if(window.AppState && AppState.weather){
        var w=AppState.weather;
        speak(w.city+' \\u0b87\\u0bb2\\u0bcd \\u0bb5\\u0bbe\\u0ba9\\u0bbf\\u0bb2\\u0bc8 '+w.temp+' \\u0b9f\\u0bbf\\u0b95\\u0bbf\\u0bb0\\u0bbf, '+w.condition+', \\u0b88\\u0bb0\\u0baa\\u0bcd\\u0baa\\u0ba4\\u0bae\\u0bcd '+w.humidity+'%','ta');
      } else { speak(TA_WORDS.curWeatherNo,'ta'); showToast(TA_WORDS.curWeatherNo,'warn'); }
      return true;
    }
    // Weather + city
    var wPat=/\\u0bb5\\u0bbe\\u0ba9\\u0bbf\\u0bb2\\u0bc8|\\u0bb5\\u0bc6\\u0baa\\u0bcd\\u0baa\\u0ba8\\u0bbf\\u0bb2\\u0bc8|\\u0bae\\u0bb4\\u0bc8|\\u0b95\\u0ba3\\u0bbf\\u0baa\\u0bcd\\u0baa\\u0bc1/;
    if(wPat.test(raw)){
      var city=raw.replace(wPat,'').trim()||raw;
      speak(TA_WORDS.searching,'ta'); doWeather(city); return true;
    }
    // My location
    if(/\\u0b8e\\u0ba9\\u0bcd\\s*\\u0b87\\u0b9f\\u0bae\\u0bcd/.test(raw)){
      speak(TA_WORDS.foundLoc,'ta');
      if(window.app&&window.app.detectLocation) window.app.detectLocation(); return true;
    }
    // Turn on: [device] + iyakku/on
    var onM=raw.match(/(.+?)\\s*(?:\\u0b87\\u0baf\\u0b95\\u0bcd\\u0b95\\u0bc1|\\u0b86\\u0ba9\\u0bcd\\s*\\u0b9a\\u0bc6\\u0baf\\u0bcd|on\\s*\\u0b9a\\u0bc6\\u0baf\\u0bcd|\\u0ba4\\u0bbf\\u0bb1)/;
    if(onM&&window.DeviceEngine){ speak(onM[1].trim()+' '+TA_WORDS.turnOn,'ta'); DeviceEngine.requestPermissionAndToggle(onM[1].trim(),true); return true; }
    // Turn off: [device] + niRuththu/off
    var offM=raw.match(/(.+?)\\s*(?:\\u0ba8\\u0bbf\\u0bb1\\u0bc1\\u0ba4\\u0bcd\\u0ba4\\u0bc1|\\u0b86\\u0b83\\u0baa\\u0bcd\\s*\\u0b9a\\u0bc6\\u0baf\\u0bcd|off\\s*\\u0b9a\\u0bc6\\u0baf\\u0bcd|\\u0bae\\u0bc2\\u0b9f\\u0bc1)/;
    if(offM&&window.DeviceEngine){ speak(offM[1].trim()+' '+TA_WORDS.turnOff,'ta'); DeviceEngine.requestPermissionAndToggle(offM[1].trim(),false); return true; }
    // Language switch
    var langPat=/\\u0b86\\u0b99\\u0bcd\\u0b95\\u0bbf\\u0bb2\\u0bae\\u0bcd|\\u0ba4\\u0bae\\u0bbf\\u0bb4\\u0bcd|\\u0b87\\u0ba8\\u0bcd\\u0ba4\\u0bbf/;
    var lM=raw.match(langPat);
    if(lM&&window.LanguageEngine){
      var lmap={}; lmap[TA_WORDS.english]='en'; lmap[TA_WORDS.tamil]='ta'; lmap[TA_WORDS.hindi]='hi';
      var code=lmap[lM[0]];
      if(code){ speak(TA_WORDS.langChange,'ta'); setTimeout(function(){LanguageEngine.setLanguage(code);},800); return true; }
    }
    // Demo
    if(/\\u0b9f\\u0bc6\\u0bae\\u0bcb|\\u0bae\\u0bbe\\u0ba4\\u0bbf\\u0bb0\\u0bbf/.test(raw)){
      speak(TA_WORDS.demo,'ta'); if(window.WeatherEngine) WeatherEngine.loadDemo(); return true;
    }
    // English city fallback
    var eng=raw.match(/([A-Za-z][A-Za-z ]{1,})/);
    if(eng){ speak(eng[1].trim()+' '+TA_WORDS.searching,'ta'); doWeather(eng[1].trim()); return true; }
    return false;
  }

  function init(){
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){ var b=document.getElementById('voice-btn'); if(b){b.disabled=true;} return; }
    recognition=new SR();
    recognition.lang=getLocale(window.AppState?AppState.language:'en');
    recognition.continuous=false; recognition.interimResults=false; recognition.maxAlternatives=5;
    recognition.onresult=function(e){
      var raw=e.results[0][0].transcript.trim();
      console.log('[Voice] Heard:',raw);
      showTranscript(raw);
      processIntent(raw,raw.toLowerCase());
    };
    recognition.onerror=function(e){ console.warn('[Voice]',e.error); if(e.error!=='no-speech') showToast('Voice error: '+e.error,'error'); stopListening(); };
    recognition.onend=function(){ stopListening(); };
    var fab=document.getElementById('voice-btn');
    if(fab) fab.addEventListener('click',function(){ isListening?stopListening():startListening(); });
    var nav=document.getElementById('voice-nav-btn');
    if(nav) nav.addEventListener('click',function(){ isListening?stopListening():startListening(); });
    updateVoiceLangDisplay(window.AppState?AppState.language:'en');
  }

  function startListening(){
    if(!recognition){showToast('Voice not supported','error');return;}
    var lang=window.AppState?AppState.language:'en';
    recognition.lang=getLocale(lang);
    isListening=true;
    try{recognition.start();}catch(e){console.warn(e);}
    updateUI(true);
    showToast('\\uD83C\\uDF99\\uFE0F Listening in '+(LANG_NAMES[lang]||lang),'info');
    speak(getListeningPhrase(lang),lang);
  }

  function getListeningPhrase(lang){
    var ph={
      en:'Listening. Say a command.',
      es:'Escuchando',fr:"J'\\u00e9coute",de:'Ich h\\u00f6re zu',pt:'Ouvindo',
      hi:'\\u0938\\u0941\\u0928 \\u0930\\u0939\\u093e \\u0939\\u0942\\u0901',
      ta:TA_WORDS.listen,
      te:'\\u0c35\\u0c3f\\u0c02\\u0c1f\\u0c41\\u0c28\\u0c4d\\u0c28\\u0c3e\\u0c28\\u0c41',
      bn:'\\u09b6\\u09c1\\u09a8\\u099b\\u09bf',ar:'\\u0623\\u0633\\u062a\\u0645\\u0639',
      zh:'\\u6b63\\u5728\\u542c',ja:'\\u8074\\u3044\\u3066\\u3044\\u307e\\u3059',
      ko:'\\ub4e3\\uace0 \\uc788\\uc2b5\\ub2c8\\ub2e4',ru:'\\u0421\\u043b\\u0443\\u0448\\u0430\\u044e',
      it:'Sto ascoltando',tr:'Dinliyorum'
    };
    return ph[lang]||'Listening';
  }

  function stopListening(){ isListening=false; if(recognition){try{recognition.abort();}catch(e){}} updateUI(false); }

  function updateVoiceLangDisplay(lang){
    var el=document.getElementById('voice-lang-current');
    if(el) el.textContent=LANG_NAMES[lang]||'English';
  }

  function updateUI(on){
    var fab=document.getElementById('fab-mic-icon');
    var btn=document.getElementById('voice-btn');
    var ind=document.getElementById('nav-voice-indicator');
    var bdg=document.getElementById('voice-status-badge');
    var nav=document.getElementById('voice-nav-btn');
    if(fab) fab.className=on?'fa-solid fa-stop':'fa-solid fa-microphone';
    if(btn) btn.classList.toggle('listening',on);
    if(nav) nav.classList.toggle('listening',on);
    if(ind) ind.classList.toggle('hidden',!on);
    if(bdg){bdg.textContent=on?'Listening':'Off'; bdg.classList.toggle('listening',on);}
  }

  function showTranscript(txt){
    var el=document.getElementById('voice-transcript');
    var te=document.getElementById('voice-transcript-text');
    if(el&&te){te.textContent=txt;el.classList.remove('hidden');setTimeout(function(){el.classList.add('hidden');},6000);}
  }

  function processIntent(raw,lower){
    var lang=window.AppState?AppState.language:'en';

    if(lang==='ta'){ if(processTamil(raw)) return; speak(TA_WORDS.noUnderstand,'ta'); showToast(TA_WORDS.noUnderstandToast,'warn'); return; }

    if(lang==='hi'){
      var hm=raw.match(/(?:\\u092e\\u094c\\u0938\\u092e|\\u0924\\u093e\\u092a\\u092e\\u093e\\u0928|\\u092c\\u093e\\u0930\\u093f\\u0936)\\s+(.+)/);
      if(hm){speak('\\u092e\\u094c\\u0938\\u092e \\u0916\\u094b\\u091c \\u0930\\u0939\\u093e \\u0939\\u0942\\u0901','hi'); doWeather(hm[1].trim()); return;}
    }

    var wm=lower.match(/(?:weather|forecast|temperatura|clima|m\\u00e9t\\u00e9o|wetter|погода|天气|天氣|موسم)\\s*(?:in|for|at|of|en)?\\s*(.+)/i);
    if(wm&&wm[1]&&wm[1].length>1){speak('Getting weather for '+wm[1].trim(),lang); doWeather(wm[1].trim()); return;}

    if(/my location|current location|where am i|locate me/i.test(lower)){
      speak('Getting your location',lang);
      if(window.app&&window.app.detectLocation) window.app.detectLocation(); return;
    }

    var lm=lower.match(/(?:switch to|change to|use|speak)\\s+([a-z\\u00c0-\\u024f]+)/i);
    if(lm&&LANG_MAP[lm[1].toLowerCase()]){
      var lc=LANG_MAP[lm[1].toLowerCase()];
      speak('Switching to '+lm[1],lang);
      setTimeout(function(){if(window.LanguageEngine)LanguageEngine.setLanguage(lc);},800); return;
    }

    var onM2=lower.match(/(?:turn on|switch on|enable)\\s+(.+)/i);
    if(onM2&&window.DeviceEngine){DeviceEngine.requestPermissionAndToggle(onM2[1].trim(),true); return;}
    var offM2=lower.match(/(?:turn off|switch off|disable)\\s+(.+)/i);
    if(offM2&&window.DeviceEngine){DeviceEngine.requestPermissionAndToggle(offM2[1].trim(),false); return;}

    if(/demo|sample|test/i.test(lower)){speak('Loading demo',lang);if(window.WeatherEngine)WeatherEngine.loadDemo();return;}

    showToast('Did not understand: "'+raw+'"','warn');
    speak("Sorry, I didn't understand that",lang);
  }

  function speak(text,lang){
    if(!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var utt=new SpeechSynthesisUtterance(text);
    utt.lang=getLocale(lang||'en'); utt.rate=1.0; utt.pitch=1;
    var go=function(){
      var voices=window.speechSynthesis.getVoices();
      var pref=null;
      if(lang==='ta'){
        pref=voices.find(function(v){return v.lang==='ta-IN';})||
             voices.find(function(v){return v.lang.startsWith('ta');})||
             voices.find(function(v){return v.lang==='en-IN';});
      } else if(lang==='hi'){
        pref=voices.find(function(v){return v.lang==='hi-IN';})||
             voices.find(function(v){return v.lang.startsWith('hi');});
      } else {
        var loc=getLocale(lang||'en');
        pref=voices.find(function(v){return v.lang===loc;})||
             voices.find(function(v){return v.lang.startsWith((lang||'en')+'-');});
      }
      if(pref) utt.voice=pref;
      window.speechSynthesis.speak(utt);
    };
    if(window.speechSynthesis.getVoices().length>0){go();}
    else{window.speechSynthesis.onvoiceschanged=go;}
  }

  function onLanguageChange(lang){
    updateVoiceLangDisplay(lang);
    if(recognition) recognition.lang=getLocale(lang);
    console.log('[Voice] lang->',lang,getLocale(lang));
  }

  return {init:init,startListening:startListening,stopListening:stopListening,speak:speak,processIntent:processIntent,onLanguageChange:onLanguageChange};
})();
console.log('[WeatherSphere] VoiceEngine loaded');
`;
fs.writeFileSync(p.join(B,'js','voiceEngine.js'),code,'utf8');
console.log('OK: voiceEngine.js bytes='+Buffer.byteLength(code,'utf8'));

// Fix languageEngine LANG_NAMES
var lePath=p.join(B,'js','languageEngine.js');
var le=fs.readFileSync(lePath,'utf8');
le=le.replace(/hi:'[^']*',\s*ta:'[^']*',\s*te:'[^']*',\s*bn:'[^']*/,
  "hi:'\u0939\u093f\u0902\u0926\u0940', ta:'\u0ba4\u0bae\u0bbf\u0bb4\u0bcd', te:'\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41', bn:'\u09ac\u09be\u0982\u09b2\u09be'");
fs.writeFileSync(lePath,le,'utf8');
console.log('OK: languageEngine.js');
