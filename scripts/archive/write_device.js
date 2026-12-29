var fs=require('fs');
var code=`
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

    var result = { text: '', type: 'neutral', weatherText: temp + '\u00B0C, ' + (w.condition || ''), icon: '\uD83C\uDF21' };

    if (dev.type === 'ac') {
      if (newState && temp > 30) { result.text = '\u2705 AC recommended \u2014 it\\'s ' + temp + '\u00B0C!'; result.type = 'yes'; }
      else if (newState && temp < 18) { result.text = '\u26A0 It\\'s only ' + temp + '\u00B0C \u2014 AC may not be needed'; result.type = 'no'; }
      else if (!newState && temp > 35) { result.text = '\u26A0 It\\'s ' + temp + '\u00B0C \u2014 are you sure you want AC off?'; result.type = 'no'; }
    } else if (dev.type === 'heater') {
      if (newState && temp < 15) { result.text = '\u2705 Heater recommended \u2014 it\\'s ' + temp + '\u00B0C!'; result.type = 'yes'; }
      else if (newState && temp > 25) { result.text = '\u26A0 It\\'s ' + temp + '\u00B0C \u2014 heater may not be needed'; result.type = 'no'; }
    } else if (dev.type === 'fan') {
      if (newState && (humidity > 70 || temp > 28)) { result.text = '\u2705 Fan recommended \u2014 humidity ' + humidity + '%'; result.type = 'yes'; }
    } else if (dev.type === 'window') {
      if (newState && rainIds.indexOf(cid) !== -1) { result.text = '\u26A0 Rain detected \u2014 opening window not recommended!'; result.type = 'no'; }
      else if (!newState && rainIds.indexOf(cid) !== -1) { result.text = '\u2705 Rain detected \u2014 closing window recommended!'; result.type = 'yes'; }
    } else if (dev.type === 'purifier') {
      if (newState && AppState.aqi && AppState.aqi.value > 100) { result.text = '\u2705 Poor air quality \u2014 purifier recommended!'; result.type = 'yes'; }
    } else if (dev.type === 'humidifier') {
      if (newState && humidity < 30) { result.text = '\u2705 Low humidity (' + humidity + '%) \u2014 humidifier recommended!'; result.type = 'yes'; }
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
            if (window.VoiceEngine) VoiceEngine.speak('Permission denied for ' + dev.name, AppState.language);
            return;
          }
          dev.on = state;
          AppState.saveDevices();
          render();
          showToast(dev.name + ' turned ' + (state ? 'ON' : 'OFF'));
          if (window.VoiceEngine) VoiceEngine.speak((state ? 'Turned on ' : 'Turned off ') + dev.name, AppState.language);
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
        ta: '\u0B86\u0B9E\u0BCD \u0B85\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1 \u0B87\u0BB2\u0BCD\u0BB2\u0BC8 \u0B9A\u0BCC\u0BB2\u0BCD_\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD',
        hi: '\u0939\u093E\u0901 \u092F\u093E \u0928\u0939\u0940 \u092C\u094B\u0932\u0947\u0902',
        es: 'Diga S\u00CD o NO',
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
          d.suggested = true; suggestions.push('Close ' + d.name + ' \u2014 rain coming!');
        }
      });
    }
    if (temp > 35) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'ac' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' \u2014 temp ' + temp + '');
        }
      });
    }
    if (humidity > 70) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'fan' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' \u2014 humidity ' + humidity + '%');
        }
      });
    }
    if (temp < 10) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'heater' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' \u2014 cold weather');
        }
      });
    }
    if (AppState.aqi && AppState.aqi.value > 100) {
      AppState.devices.forEach(function(d) {
        if (d.type === 'purifier' && !d.on) {
          d.suggested = true; suggestions.push('Turn on ' + d.name + ' \u2014 poor air quality');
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

  function render() {
    var list = document.getElementById('device-list');
    if (!list) return;
    if (!AppState.devices || AppState.devices.length === 0) {
      list.innerHTML = '<div class="card-empty-sm">No devices yet \u2014 add one!</div>';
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
      html += '<input type="checkbox"' + (d.on ? ' checked' : '') + ' onchange="DeviceEngine.toggleDevice(\\'' + d.id + '\\')">';
      html += '<div class="toggle-track"></div>';
      html += '</label>';
      html += '<button class="device-remove" onclick="DeviceEngine.removeDevice(\\'' + d.id + '\\')" title="Remove">';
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
    resolveVoicePermission
  };
})();
console.log('[WeatherSphere] DeviceEngine loaded');
`;
fs.writeFileSync('js/deviceEngine.js', code.trim() + '\n', 'utf8');
console.log('deviceEngine.js OK');