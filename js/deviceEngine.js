// deviceEngine.js — Smart Device Engine with Weather-Aware Voice Permission
window.DeviceEngine = (function() {

  var DEVICE_ICONS = {
    ac: '', fan: '', window: '', heater: '',
    light: '', purifier: '', humidifier: ''
  };
  var TYPE_LABELS = {
    ac: 'Air Conditioner', fan: 'Fan', window: 'Window',
    heater: 'Heater', light: 'Smart Light',
    purifier: 'Air Purifier', humidifier: 'Humidifier'
  };

  var _pendingPermission = null;
  var _voicePermissionCallback = null;

  // Weather-based recommendation logic
  function getWeatherRecommendation(dev, newState) {
    if (!AppState.weather) return null;
    var w = AppState.weather;
    var temp = w.temp;
    var humidity = w.humidity;
    var cid = w.conditionId;
    var rainIds = [200,201,202,300,301,302,500,501,502,503,504,520,521,522];

    var result = { text: '', type: 'neutral', weatherText: temp + '°C, ' + (w.condition || ''), icon: '🌡' };

    if (dev.type === 'ac') {
      if (newState && temp > 30) { result.text = '✅ AC recommended — it\'s ' + temp + '°C!'; result.type = 'yes'; }
      else if (newState && temp < 18) { result.text = '⚠ It\'s only ' + temp + '°C — AC may not be needed'; result.type = 'no'; }
      else if (!newState && temp > 35) { result.text = '⚠ It\'s ' + temp + '°C — are you sure you want AC off?'; result.type = 'no'; }
    } else if (dev.type === 'heater') {
      if (newState && temp < 15) { result.text = '✅ Heater recommended — it\'s ' + temp + '°C!'; result.type = 'yes'; }
      else if (newState && temp > 25) { result.text = '⚠ It\'s ' + temp + '°C — heater may not be needed'; result.type = 'no'; }
    } else if (dev.type === 'fan') {
      if (newState && (humidity > 70 || temp > 28)) { result.text = '✅ Fan recommended — humidity ' + humidity + '%'; result.type = 'yes'; }
    } else if (dev.type === 'window') {
      if (newState && rainIds.indexOf(cid) !== -1) { result.text = '⚠ Rain detected — opening window not recommended!'; result.type = 'no'; }
      else if (!newState && rainIds.indexOf(cid) !== -1) { result.text = '✅ Rain detected — closing window recommended!'; result.type = 'yes'; }
    } else if (dev.type === 'purifier') {
      if (newState && AppState.aqi && AppState.aqi.value > 100) { result.text = '✅ Poor air quality — purifier recommended!'; result.type = 'yes'; }
    } else if (dev.type === 'humidifier') {
      if (newState && humidity < 30) { result.text = '✅ Low humidity (' + humidity + '%) — humidifier recommended!'; result.type = 'yes'; }
    }
    return result;
  }

  function addDevice(name, type) {
    var device = {
      id: 'dev_' + Date.now(),
      name: name || 'My Device',
      type: type || 'light',
      on: false,
      suggested: false
    };
    AppState.devices.push(device);
    // Turn OFF suggestions when conditions no longer warrant
    if (temp <= 30) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'ac' && d.on) {
          d.suggested = true; suggestions.push('Turn off ' + d.name + ' \u2014 temp only ' + temp + '\u00b0C');
        }
      });
    }
    if (humidity <= 70 && temp <= 28) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'fan' && d.on) {
          d.suggested = true; suggestions.push('Turn off ' + d.name + ' \u2014 comfortable now');
        }
      });
    }
    if (temp >= 10) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'heater' && d.on) {
          d.suggested = true; suggestions.push('Turn off ' + d.name + ' \u2014 warm enough');
        }
      });
    }

    AppState.saveDevices();
    render();
    showToast(device.name + ' added!', 'success');
    return device;
  }

  function toggleDevice(id) {
    var dev = null;
    for (var i = 0; i < AppState.devices.length; i++) {
      if (AppState.devices[i].id === id) { dev = AppState.devices[i]; break; }
    }
    if (!dev) return;
    var newState = !dev.on;
    requestPermission(dev, newState, false, function(allowed) {
      if (!allowed) return;
      dev.on = newState;
      AppState.saveDevices();
      render();
      showToast(dev.name + ' turned ' + (dev.on ? 'ON' : 'OFF'));
    });
  }

  function removeDevice(id) {
    AppState.devices = AppState.devices.filter(function(d) { return d.id !== id; });
    AppState.saveDevices();
    render();
    showToast('Device removed');
  }

  function toggleDeviceByName(name, state, voiceTriggered) {
    var lower = name.toLowerCase();
    for (var i = 0; i < AppState.devices.length; i++) {
      if (AppState.devices[i].name.toLowerCase().indexOf(lower) !== -1) {
        var dev = AppState.devices[i];
        requestPermission(dev, state, !!voiceTriggered, function(allowed) {
          if (!allowed) {
            showToast('Permission denied for ' + dev.name, 'error');
            if (window.VoiceEngine) { var _tl = AppState.language; if (_tl === 'ta') VoiceEngine.speak(dev.name + ' அனுமதி மறுக்கப்பட்டது', _tl); else VoiceEngine.speak('Permission denied for ' + dev.name, _tl); }
            return;
          }
          dev.on = state;
          AppState.saveDevices();
          render();
          showToast(dev.name + ' turned ' + (state ? 'ON' : 'OFF'));
          if (window.VoiceEngine) { var _tl2 = AppState.language; if (_tl2 === 'ta') VoiceEngine.speak(dev.name + ' ' + (state ? 'இயக்கப்பட்டது' : 'நிறுத்தப்பட்டது'), _tl2); else VoiceEngine.speak((state ? 'Turned on ' : 'Turned off ') + dev.name, _tl2); }
        });
        return true;
      }
    }
    return false;
  }

  function requestPermissionAndToggle(name, state, voiceTriggered) {
    var found = toggleDeviceByName(name, state, voiceTriggered);
    if (!found) showToast('Device "' + name + '" not found', 'error');
  }

  function requestPermission(dev, newState, voiceTriggered, callback) {
    var modal = document.getElementById('device-permission-modal');
    if (!modal) { callback(true); return; }

    var iconEl = document.getElementById('perm-device-icon');
    var questionEl = document.getElementById('perm-question');
    var subEl = document.getElementById('perm-sub');
    var titleEl = document.getElementById('perm-title');
    var allowBtn = document.getElementById('perm-allow-btn');
    var denyBtn = document.getElementById('perm-deny-btn');
    var weatherCtx = document.getElementById('perm-weather-context');
    var weatherIcon = document.getElementById('perm-weather-icon');
    var weatherInfo = document.getElementById('perm-weather-info');
    var recomEl = document.getElementById('perm-recommendation');
    var voiceHint = document.getElementById('perm-voice-hint');
    var voiceHintText = document.getElementById('perm-voice-hint-text');

    if (iconEl) iconEl.textContent = DEVICE_ICONS[dev.type] || '';
    if (titleEl) titleEl.textContent = (newState ? 'Turn On' : 'Turn Off') + ' Device';
    if (questionEl) questionEl.textContent = (newState ? 'Turn on ' : 'Turn off ') + dev.name + '?';

    // Weather context
    var recom = getWeatherRecommendation(dev, newState);
    if (recom && weatherCtx) {
      weatherCtx.classList.remove('hidden');
      if (weatherIcon) weatherIcon.textContent = recom.icon;
      if (weatherInfo) weatherInfo.textContent = recom.weatherText;
      if (recomEl) {
        recomEl.textContent = recom.text || '';
        recomEl.className = 'perm-recommendation recommend-' + recom.type;
        if (!recom.text) recomEl.classList.add('hidden'); else recomEl.classList.remove('hidden');
      }
      if (subEl) subEl.textContent = 'Weather-based recommendation above.';
    } else {
      if (weatherCtx) weatherCtx.classList.add('hidden');
      if (subEl) subEl.textContent = 'This will change the device state.';
    }

    // Voice hint
    if (voiceTriggered && voiceHint) {
      voiceHint.classList.remove('hidden');
      var lang = window.AppState ? AppState.language : 'en';
      var hints = {
        en: 'Say YES or NO',
        ta: 'ஆஞ் அல்லது இல்லை சௌல்_லுங்கள்',
        hi: 'हाँ या नही बोलें',
        es: 'Diga SÍ o NO',
        fr: 'Dites OUI ou NON'
      };
      if (voiceHintText) voiceHintText.textContent = hints[lang] || hints.en;
    } else if (voiceHint) {
      voiceHint.classList.add('hidden');
    }

    modal.classList.remove('hidden');

    if (_pendingPermission) {
      allowBtn.removeEventListener('click', _pendingPermission.allow);
      denyBtn.removeEventListener('click', _pendingPermission.deny);
    }

    function onAllow() { modal.classList.add('hidden'); cleanup(); callback(true); }
    function onDeny() { modal.classList.add('hidden'); cleanup(); callback(false); }
    function onOverlay(e) { if (e.target === modal) { modal.classList.add('hidden'); cleanup(); callback(false); } }
    function cleanup() {
      allowBtn.removeEventListener('click', onAllow);
      denyBtn.removeEventListener('click', onDeny);
      modal.removeEventListener('click', onOverlay);
      _pendingPermission = null;
      _voicePermissionCallback = null;
    }

    _pendingPermission = { allow: onAllow, deny: onDeny };
    allowBtn.addEventListener('click', onAllow);
    denyBtn.addEventListener('click', onDeny);
    modal.addEventListener('click', onOverlay);

    // If voice triggered, store callbacks so voice engine can resolve
    if (voiceTriggered) {
      _voicePermissionCallback = { allow: onAllow, deny: onDeny };
      // Tell voice engine to listen for yes/no
      if (window.VoiceEngine && VoiceEngine.listenForPermission) {
        setTimeout(function() {
          VoiceEngine.listenForPermission(function(allowed) {
            if (allowed) onAllow(); else onDeny();
          });
        }, 1500);
      }
    }
  }

  function resolveVoicePermission(allowed) {
    if (_voicePermissionCallback) {
      if (allowed) _voicePermissionCallback.allow();
      else _voicePermissionCallback.deny();
    }
  }

  function autoSuggest(weather) {
    if (!weather) return;
    var temp = weather.temp;
    var humidity = weather.humidity;
    var cid = weather.conditionId;
    var suggestions = [];
    var rainIds = [200,201,202,300,301,302,500,501,502,503,504,520,521,522];

    AppState.devices.forEach(function(d) { d.suggested = false; });

    if (rainIds.indexOf(cid) !== -1) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'window' && d.on) {
          d.suggested = true; suggestions.push('Close ' + d.name + ' — rain coming!');
        }
      });
    }
    if (temp > 30) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'ac' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' — temp ' + temp + '');
        }
      });
    }
    if (humidity > 70) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'fan' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' — humidity ' + humidity + '%');
        }
      });
    }
    if (temp < 10) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'heater' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' — cold weather');
        }
      });
    }
    if (AppState.aqi && AppState.aqi.value > 100) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'purifier' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' — poor air quality');
        }
      });
    }

    AppState.saveDevices();
    render();

    var bar = document.getElementById('suggestion-bar');
    var txt = document.getElementById('suggestion-text');
    if (suggestions.length > 0 && bar && txt) {
      bar.classList.remove('hidden');
      txt.textContent = suggestions[0];
    } else if (bar) {
      bar.classList.add('hidden');
    }
  }


  // Proactively suggest device actions by voice based on weather
  function voiceAutoSuggest(weather) {
    if (!weather || !AppState.devices || AppState.devices.length === 0) return;
    if (!window.VoiceEngine || !VoiceEngine.speakAndWait || !VoiceEngine.listenForPermission) return;

    var lang = window.AppState ? AppState.language : 'en';
    var temp = weather.temp;
    var humidity = weather.humidity;
    var cid = weather.conditionId;
    var rainIds = [200,201,202,300,301,302,500,501,502,503,504,520,521,522];
    var suggestions = [];

    // Build suggestion list — TURN ON when conditions warrant
    AppState.devices.forEach(function(d) {
      // AC: turn ON if temp > 30
      if (d.type === 'ac' && !d.on && temp > 30) {
        suggestions.push({ dev: d, action: true, reason: 'hot', reasonDetail: temp + '\u00b0C' });
      }
      // AC: turn OFF if already on and temp <= 30
      if (d.type === 'ac' && d.on && temp <= 30) {
        suggestions.push({ dev: d, action: false, reason: 'cool', reasonDetail: temp + '\u00b0C' });
      }
      // Fan: turn ON if humidity > 70
      if (d.type === 'fan' && !d.on && humidity > 70) {
        suggestions.push({ dev: d, action: true, reason: 'humid', reasonDetail: humidity + '%' });
      }
      // Fan: turn OFF if already on and humidity <= 70 and temp <= 28
      if (d.type === 'fan' && d.on && humidity <= 70 && temp <= 28) {
        suggestions.push({ dev: d, action: false, reason: 'comfortable', reasonDetail: humidity + '%, ' + temp + '\u00b0C' });
      }
      // Heater: turn ON if temp < 10
      if (d.type === 'heater' && !d.on && temp < 10) {
        suggestions.push({ dev: d, action: true, reason: 'cold', reasonDetail: temp + '\u00b0C' });
      }
      // Heater: turn OFF if already on and temp >= 10
      if (d.type === 'heater' && d.on && temp >= 10) {
        suggestions.push({ dev: d, action: false, reason: 'warm', reasonDetail: temp + '\u00b0C' });
      }
      // Window: close if rain
      if (d.type === 'window' && d.on && rainIds.indexOf(cid) !== -1) {
        suggestions.push({ dev: d, action: false, reason: 'rain', reasonDetail: 'rain' });
      }
      // Purifier: turn ON if AQI > 100
      if (d.type === 'purifier' && !d.on && AppState.aqi && AppState.aqi.value > 100) {
        suggestions.push({ dev: d, action: true, reason: 'pollution', reasonDetail: 'AQI ' + AppState.aqi.value });
      }
      // Purifier: turn OFF if AQI <= 100
      if (d.type === 'purifier' && d.on && (!AppState.aqi || AppState.aqi.value <= 100)) {
        suggestions.push({ dev: d, action: false, reason: 'clean_air', reasonDetail: 'AQI good' });
      }
      // Humidifier: turn ON if humidity < 30
      if (d.type === 'humidifier' && !d.on && humidity < 30) {
        suggestions.push({ dev: d, action: true, reason: 'dry', reasonDetail: humidity + '%' });
      }
    });

    if (suggestions.length === 0) return;

    // Multilingual prompt builder — supports all 16 languages
    var PROMPTS = {
      en: { turnOn: 'turn on', turnOff: 'turn off', shallI: 'Shall I', temp: "It's", skip: 'Okay, skipping', on: ' turned on', off: ' turned off' },
      ta: { turnOn: '\u0b87\u0baf\u0b95\u0bcd\u0b95\u0bb5\u0bbe', turnOff: '\u0ba8\u0bbf\u0bb1\u0bc1\u0ba4\u0bcd\u0ba4\u0bb5\u0bbe', shallI: '', temp: '\u0bb5\u0bc6\u0baa\u0bcd\u0baa\u0ba8\u0bbf\u0bb2\u0bc8', skip: '\u0b9a\u0bb0\u0bbf, \u0ba4\u0bb5\u0bbf\u0bb0\u0bcd\u0b95\u0bcd\u0b95\u0bbf\u0bb1\u0bc7\u0ba9\u0bcd', on: ' \u0b87\u0baf\u0b95\u0bcd\u0b95\u0baa\u0bcd\u0baa\u0b9f\u0bcd\u0b9f\u0ba4\u0bc1', off: ' \u0ba8\u0bbf\u0bb1\u0bc1\u0ba4\u0bcd\u0ba4\u0baa\u0bcd\u0baa\u0b9f\u0bcd\u0b9f\u0ba4\u0bc1' },
      hi: { turnOn: '\u091a\u093e\u0932\u0942 \u0915\u0930\u0942\u0901', turnOff: '\u092c\u0902\u0926 \u0915\u0930\u0942\u0901', shallI: '', temp: '\u0924\u093e\u092a\u092e\u093e\u0928', skip: '\u0920\u0940\u0915 \u0939\u0948, \u091b\u094b\u0921\u093c \u0930\u0939\u093e \u0939\u0942\u0901', on: ' \u091a\u093e\u0932\u0942 \u0915\u093f\u092f\u093e', off: ' \u092c\u0902\u0926 \u0915\u093f\u092f\u093e' },
      es: { turnOn: 'encender', turnOff: 'apagar', shallI: '\u00bfDebo', temp: 'Hace', skip: 'De acuerdo, omitiendo', on: ' encendido', off: ' apagado' },
      fr: { turnOn: 'allumer', turnOff: '\u00e9teindre', shallI: 'Dois-je', temp: 'Il fait', skip: "D'accord, j'ignore", on: ' allum\u00e9', off: ' \u00e9teint' },
      de: { turnOn: 'einschalten', turnOff: 'ausschalten', shallI: 'Soll ich', temp: 'Es sind', skip: 'Okay, \u00fcberspringe', on: ' eingeschaltet', off: ' ausgeschaltet' },
      pt: { turnOn: 'ligar', turnOff: 'desligar', shallI: 'Devo', temp: 'Est\u00e3o', skip: 'Ok, pulando', on: ' ligado', off: ' desligado' },
      it: { turnOn: 'accendere', turnOff: 'spegnere', shallI: 'Devo', temp: 'Ci sono', skip: 'Ok, salto', on: ' acceso', off: ' spento' },
      tr: { turnOn: 'a\u00e7mak', turnOff: 'kapatmak', shallI: '', temp: 'S\u0131cakl\u0131k', skip: 'Tamam, ge\u00e7iyorum', on: ' a\u00e7\u0131ld\u0131', off: ' kapat\u0131ld\u0131' },
      ru: { turnOn: '\u0432\u043a\u043b\u044e\u0447\u0438\u0442\u044c', turnOff: '\u0432\u044b\u043a\u043b\u044e\u0447\u0438\u0442\u044c', shallI: '', temp: '\u0422\u0435\u043c\u043f\u0435\u0440\u0430\u0442\u0443\u0440\u0430', skip: '\u0425\u043e\u0440\u043e\u0448\u043e, \u043f\u0440\u043e\u043f\u0443\u0441\u043a\u0430\u044e', on: ' \u0432\u043a\u043b\u044e\u0447\u0435\u043d\u043e', off: ' \u0432\u044b\u043a\u043b\u044e\u0447\u0435\u043d\u043e' },
      ar: { turnOn: '\u062a\u0634\u063a\u064a\u0644', turnOff: '\u0625\u064a\u0642\u0627\u0641', shallI: '\u0647\u0644', temp: '\u062f\u0631\u062c\u0629 \u0627\u0644\u062d\u0631\u0627\u0631\u0629', skip: '\u062d\u0633\u0646\u0627, \u062a\u062e\u0637\u064a', on: ' \u062a\u0645 \u0627\u0644\u062a\u0634\u063a\u064a\u0644', off: ' \u062a\u0645 \u0627\u0644\u0625\u064a\u0642\u0627\u0641' },
      zh: { turnOn: '\u5f00\u542f', turnOff: '\u5173\u95ed', shallI: '\u8981\u6211', temp: '\u6e29\u5ea6', skip: '\u597d\u7684\uff0c\u8df3\u8fc7', on: ' \u5df2\u5f00\u542f', off: ' \u5df2\u5173\u95ed' },
      ja: { turnOn: '\u30aa\u30f3\u306b\u3059\u308b', turnOff: '\u30aa\u30d5\u306b\u3059\u308b', shallI: '', temp: '\u6c17\u6e29', skip: '\u30b9\u30ad\u30c3\u30d7\u3057\u307e\u3059', on: ' \u30aa\u30f3', off: ' \u30aa\u30d5' },
      ko: { turnOn: '\ucf1c\uae30', turnOff: '\ub044\uae30', shallI: '', temp: '\uc628\ub3c4', skip: '\ub124, \uac74\ub108\ub6f0\uac8c\uc694', on: ' \ucf1c\uc9d0', off: ' \uaebc\uc9d0' },
      te: { turnOn: '\u0c06\u0c28\u0c4d \u0c1a\u0c47\u0c2f\u0c3e\u0c32\u0c3e', turnOff: '\u0c06\u0c2b\u0c4d \u0c1a\u0c47\u0c2f\u0c3e\u0c32\u0c3e', shallI: '', temp: '\u0c09\u0c37\u0c4d\u0c23\u0c4b\u0c17\u0c4d\u0c30\u0c24', skip: '\u0c38\u0c30\u0c47, \u0c26\u0c3e\u0c1f\u0c41\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41', on: ' \u0c06\u0c28\u0c4d \u0c05\u0c2f\u0c3f\u0c02\u0c26\u0c3f', off: ' \u0c06\u0c2b\u0c4d \u0c05\u0c2f\u0c3f\u0c02\u0c26\u0c3f' },
      bn: { turnOn: '\u099a\u09be\u09b2\u09c1 \u0995\u09b0\u09c1\u09a8', turnOff: '\u09ac\u09a8\u09cd\u09a7 \u0995\u09b0\u09c1\u09a8', shallI: '', temp: '\u09a4\u09be\u09aa\u09ae\u09be\u09a4\u09cd\u09b0\u09be', skip: '\u09a0\u09bf\u0995 \u0986\u099b\u09c7, \u098f\u09dc\u09bf\u09df\u09c7 \u09af\u09be\u099a\u09cd\u099b\u09bf', on: ' \u099a\u09be\u09b2\u09c1 \u09b9\u09df\u09c7\u099b\u09c7', off: ' \u09ac\u09a8\u09cd\u09a7 \u09b9\u09df\u09c7\u099b\u09c7' }
    };

    function buildPrompt(s) {
      var p = PROMPTS[lang] || PROMPTS.en;
      var name = s.dev.name;
      var onOff = s.action ? p.turnOn : p.turnOff;

      if (lang === 'ta') {
        return p.temp + ' ' + temp + '\u00b0C. ' + name + ' ' + onOff + '?';
      }
      if (lang === 'hi') {
        return p.temp + ' ' + temp + '\u00b0C \u0939\u0948\u0964 ' + name + ' ' + onOff + '?';
      }
      // For EN and all other languages
      return p.temp + ' ' + temp + '\u00b0C. ' + p.shallI + ' ' + onOff + ' ' + name + '?';
    }

    // Process suggestions sequentially
    var idx = 0;
    function next() {
      if (idx >= suggestions.length) return;
      var s = suggestions[idx];
      idx++;
      var prompt = buildPrompt(s);
      console.log('[Device] Voice suggest:', prompt);

      VoiceEngine.speakAndWait(prompt, lang, function() {
        VoiceEngine.listenForPermission(function(allowed) {
          if (allowed) {
            // User said yes — directly toggle the device
            s.dev.on = s.action;
            AppState.saveDevices();
            render();
            var p = PROMPTS[lang] || PROMPTS.en;
            var doneMsg = s.dev.name + (s.action ? p.on : p.off);
            showToast(doneMsg, 'success');
            VoiceEngine.speakAndWait(doneMsg, lang, function() {
              setTimeout(next, 1000);
            });
          } else {
            var p = PROMPTS[lang] || PROMPTS.en;
            VoiceEngine.speakAndWait(p.skip, lang, function() {
              setTimeout(next, 1000);
            });
          }
        });
      });
    }
    next();
  }

  function render() {
    var list = document.getElementById('device-list');
    if (!list) return;
    if (!AppState.devices || AppState.devices.length === 0) {
      list.innerHTML = '<div class="card-empty-sm">No devices yet — add one!</div>';
      return;
    }
    var html = '';
    AppState.devices.forEach(function(d) {
      var icon = DEVICE_ICONS[d.type] || '';
      var label = TYPE_LABELS[d.type] || d.type;
      html += '<div class="device-item' + (d.suggested ? ' suggested' : '') + '">';
      html += '<div class="device-icon">' + icon + '</div>';
      html += '<div class="device-info">';
      html += '<div class="device-name">' + d.name + '</div>';
      html += '<div class="device-type">' + label + (d.suggested ? ' ' : '') + '</div>';
      html += '</div>';
      html += '<label class="toggle-switch">';
      html += '<input type="checkbox"' + (d.on ? ' checked' : '') + ' onchange="DeviceEngine.toggleDevice(\'' + d.id + '\')">';
      html += '<div class="toggle-track"></div>';
      html += '</label>';
      html += '<button class="device-remove" onclick="DeviceEngine.removeDevice(\'' + d.id + '\')" title="Remove">';
      html += '<i class="fa-solid fa-trash-can"></i></button>';
      html += '</div>';
    });
    list.innerHTML = html;
  }

  function init() {
    render();
    var saveBtn = document.getElementById('save-device-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function() {
        var name = (document.getElementById('device-name-input') || {}).value || '';
        name = name.trim();
        var type = (document.getElementById('device-type-input') || {}).value || 'light';
        if (!name) { showToast('Enter a device name', 'error'); return; }
        addDevice(name, type);
        document.getElementById('device-name-input').value = '';
        closeModal('device-modal');
      });
    }
    AppState.on('weatherUpdated', function(w) { autoSuggest(w); });
    AppState.on('aqiUpdated', function() { if (AppState.weather) autoSuggest(AppState.weather); });
  }

  return {
    init, addDevice, toggleDevice, removeDevice,
    toggleDeviceByName, requestPermissionAndToggle, autoSuggest, render,
    resolveVoicePermission, voiceAutoSuggest
  };
})();
console.log('[WeatherSphere] DeviceEngine loaded');
