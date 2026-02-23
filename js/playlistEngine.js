// playlistEngine.js — Weather-to-Mood Playlist Engine
window.PlaylistEngine = (function() {
  // Spotify embed playlist IDs per mood
  const PLAYLISTS = {
    sunny:   { mood: 'Sunny Vibes ',   emoji: '', color: '#FFD700', id: '37i9dQZF1DX1BzILRveYHb' },
    happy:   { mood: 'Happy Day ',     emoji: '', color: '#FF8C00', id: '37i9dQZF1DXdPec7aLTmlC' },
    chill:   { mood: 'Chill Mode ',    emoji: '', color: '#4fc3f7', id: '37i9dQZF1DX4WYpdgoIcn6' },
    rainy:   { mood: 'Rainy Day ',    emoji: '', color: '#4d9de0', id: '37i9dQZF1DX4aYNO8X5RpR' },
    stormy:  { mood: 'Dark Skies ',   emoji: '', color: '#7c5cbf', id: '37i9dQZF1DWXLeA8Omikj7' },
    snowy:   { mood: 'Winter Cozy ',  emoji: '', color: '#9eceff', id: '37i9dQZF1DX5Ejj0EkURtP' },
    night:   { mood: 'Night Drive ',   emoji: '', color: '#5e4fa2', id: '37i9dQZF1DX2pSTOxoPbx9' },
    foggy:   { mood: 'Lo-Fi Fog ',    emoji: '', color: '#9ab0c8', id: '37i9dQZF1DWWQRwui0ExPn' },
    energetic:{ mood: 'Energy Boost ', emoji: '', color: '#ff6b35', id: '37i9dQZF1DX76Wlfdnj7AP' },
    morning: { mood: 'Morning Fresh ', emoji: '', color: '#FF8C00', id: '37i9dQZF1DX0UrRvztWcTL' },
    evening: { mood: 'Evening Calm ', emoji: '', color: '#c45c1a', id: '37i9dQZF1DX5K5LscDjjs9' }
  };

  function getMood(conditionId, hour, temp) {
    // Time-based moods
    if (hour >= 6 && hour < 9) return 'morning';
    if (hour >= 21 || hour < 5) return 'night';
    if (hour >= 17 && hour < 20) return 'evening';

    // Condition-based moods
    if ([200,201,202,210,211,212,221,230,231,232].includes(conditionId)) return 'stormy';
    if ([500,501,502,503,504,520,521,522].includes(conditionId)) return 'rainy';
    if ([300,301,302,310,311,312].includes(conditionId)) return 'rainy';
    if ([600,601,602,611,612,613,615,616,620,621,622].includes(conditionId)) return 'snowy';
    if ([701,711,721,731,741,751].includes(conditionId)) return 'foggy';
    if (conditionId === 800 && temp > 28) return 'sunny';
    if (conditionId === 800 && temp <= 28) return 'happy';
    if ([801,802,803,804].includes(conditionId)) return 'chill';

    return 'chill';
  }

  function getTemperatureColor(temp) {
    // Color filter based on temperature (CSS hue-rotate)
    if (temp > 38) return 'hue-rotate(0deg) saturate(1.5)';       // hot red-orange
    if (temp > 30) return 'hue-rotate(15deg) saturate(1.2)';      // warm orange
    if (temp > 20) return 'hue-rotate(180deg) saturate(1)';       // neutral green-teal
    if (temp > 10) return 'hue-rotate(200deg) saturate(1)';       // cool blue
    return 'hue-rotate(220deg) saturate(1.3) brightness(0.9)';    // cold blue
  }

  function update(weather) {
    if (!weather) return;
    const hour = new Date().getHours();
    const moodKey = getMood(weather.conditionId, hour, weather.temp);
    const playlist = PLAYLISTS[moodKey] || PLAYLISTS.chill;

    // Update mood badge
    const badge = document.getElementById('mood-badge');
    if (badge) {
      badge.textContent = playlist.mood;
      badge.classList.add('active');
    }

    // Update mood emoji
    const emoji = document.getElementById('mood-emoji');
    if (emoji) emoji.textContent = playlist.emoji;

    // Update mood ring colors
    const rings = document.querySelectorAll('.mood-ring');
    rings.forEach(r => r.style.borderColor = playlist.color);

    // Update playlist body background
    const body = document.getElementById('playlist-body');
    if (body) {
      body.style.background = `radial-gradient(ellipse at center, ${playlist.color}15 0%, transparent 70%)`;
      body.style.filter = getTemperatureColor(weather.temp);
    }

    // Update mood visualizer animation speed
    const vis = document.getElementById('mood-visualizer');
    if (vis) {
      const isDriving = moodKey === 'energetic' || moodKey === 'stormy';
      vis.style.animationDuration = isDriving ? '0.8s' : '2s';
    }

    // Embed Spotify
    const embed = document.getElementById('spotify-embed');
    if (embed) {
      embed.innerHTML = `
        <iframe
          style="border-radius:12px"
          src="https://open.spotify.com/embed/playlist/${playlist.id}?utm_source=generator&theme=0"
          width="100%"
          height="152"
          frameBorder="0"
          allowfullscreen=""
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy">
        </iframe>
      `;
    }
  }

  function init() {
    AppState.on('weatherUpdated', weather => update(weather));
  }

  return { init, update, getMood };
})();
console.log('[WeatherSphere] PlaylistEngine loaded');
