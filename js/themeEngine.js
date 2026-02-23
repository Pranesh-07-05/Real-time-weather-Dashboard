// themeEngine.js — Dynamic weather theme + background particle animations
window.ThemeEngine = (function() {
  const CONDITION_MAP = {
    200: 'stormy', 201: 'stormy', 202: 'stormy', 210: 'stormy', 211: 'stormy',
    212: 'stormy', 221: 'stormy', 230: 'stormy', 231: 'stormy', 232: 'stormy',
    300: 'drizzle', 301: 'drizzle', 302: 'drizzle', 310: 'drizzle', 311: 'drizzle',
    312: 'drizzle', 313: 'drizzle', 314: 'drizzle', 321: 'drizzle',
    500: 'rainy', 501: 'rainy', 502: 'rainy', 503: 'rainy', 504: 'rainy',
    511: 'snowy', 520: 'rainy', 521: 'rainy', 522: 'rainy', 531: 'rainy',
    600: 'snowy', 601: 'snowy', 602: 'snowy', 611: 'snowy', 612: 'snowy',
    613: 'snowy', 615: 'snowy', 616: 'snowy', 620: 'snowy', 621: 'snowy', 622: 'snowy',
    701: 'foggy', 711: 'foggy', 721: 'foggy', 731: 'foggy', 741: 'foggy',
    751: 'foggy', 761: 'foggy', 762: 'foggy', 771: 'cloudy', 781: 'stormy',
    800: 'clear',
    801: 'cloudy', 802: 'cloudy', 803: 'cloudy', 804: 'cloudy'
  };

  const EMOJI_MAP = {
    200: '', 201: '', 202: '', 210: '', 211: '', 212: '',
    221: '', 230: '', 231: '', 232: '',
    300: '', 301: '', 302: '', 310: '', 311: '',
    312: '', 313: '', 314: '', 321: '',
    500: '', 501: '', 502: '', 503: '', 504: '',
    511: '', 520: '', 521: '', 522: '', 531: '',
    600: '', 601: '', 602: '', 611: '', 612: '', 615: '',
    616: '', 620: '', 621: '', 622: '', 613: '',
    701: '', 711: '', 721: '', 731: '', 741: '',
    751: '', 761: '', 762: '', 771: '', 781: '',
    800: '',
    801: '', 802: '', 803: '', 804: ''
  };

  let canvas, ctx, particles = [], animFrame;

  function getTheme(conditionId, isNight) {
    if (isNight && conditionId === 800) return 'night';
    return CONDITION_MAP[conditionId] || 'clear';
  }

  function getEmoji(conditionId, isNight) {
    if (isNight && conditionId === 800) return '';
    return EMOJI_MAP[conditionId] || '';
  }

  function applyTheme(theme) {
    const body = document.body;
    // Remove existing theme classes
    body.className = body.className.replace(/theme-\S+/g, '').trim();
    body.classList.add('theme-' + theme);
    AppState.theme = theme;
    startParticles(theme);
  }

  // Particle systems per theme
  function startParticles(theme) {
    canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    cancelAnimationFrame(animFrame);
    particles = [];
    resizeCanvas();

    const configs = {
      snowy: { count: 80, speed: 0.8, spawn: spawnSnow, draw: drawSnow },
      rainy: { count: 120, speed: 6, spawn: spawnRain, draw: drawRain },
      drizzle: { count: 60, speed: 3, spawn: spawnRain, draw: drawRain },
      stormy: { count: 150, speed: 9, spawn: spawnRain, draw: drawRain },
      night: { count: 80, speed: 0.1, spawn: spawnStar, draw: drawStar },
      sunny: { count: 15, speed: 0.5, spawn: spawnSunParticle, draw: drawSunParticle },
      clear: { count: 20, speed: 0.3, spawn: spawnSunParticle, draw: drawSunParticle },
      cloudy: { count: 5, speed: 0.2, spawn: spawnCloud, draw: drawCloud },
      foggy: { count: 8, speed: 0.15, spawn: spawnCloud, draw: drawCloud },
    };
    const cfg = configs[theme] || configs.clear;
    for (let i = 0; i < cfg.count; i++) particles.push(cfg.spawn(true));
    function loop() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p, i) => {
        cfg.draw(p);
        updateParticle(p, cfg.speed, theme);
        if (isOffScreen(p) ) particles[i] = cfg.spawn(false);
      });
      animFrame = requestAnimationFrame(loop);
    }
    loop();
  }

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', () => { if (canvas) resizeCanvas(); });

  function spawnSnow(init) {
    return {
      x: Math.random() * (canvas ? canvas.width : window.innerWidth),
      y: init ? Math.random() * (canvas ? canvas.height : window.innerHeight) : -10,
      r: Math.random() * 4 + 1,
      drift: Math.random() * 0.5 - 0.25,
      alpha: Math.random() * 0.7 + 0.3,
      speed: Math.random() * 0.8 + 0.3
    };
  }
  function drawSnow(p) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(220,240,255,${p.alpha})`;
    ctx.fill();
  }
  function spawnRain(init) {
    return {
      x: Math.random() * (canvas ? canvas.width : window.innerWidth),
      y: init ? Math.random() * (canvas ? canvas.height : window.innerHeight) : -20,
      len: Math.random() * 15 + 8,
      alpha: Math.random() * 0.4 + 0.1,
      speed: Math.random() * 5 + 3
    };
  }
  function drawRain(p) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - 1, p.y + p.len);
    ctx.strokeStyle = `rgba(150,200,255,${p.alpha})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  function spawnStar(init) {
    return {
      x: Math.random() * (canvas ? canvas.width : window.innerWidth),
      y: Math.random() * (canvas ? canvas.height : window.innerHeight),
      r: Math.random() * 1.5 + 0.5,
      alpha: Math.random(),
      twinkleDir: Math.random() > 0.5 ? 1 : -1,
      twinkleSpeed: Math.random() * 0.015 + 0.005
    };
  }
  function drawStar(p) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
    ctx.fill();
  }
  function spawnSunParticle(init) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 200 + 50;
    return {
      x: (canvas ? canvas.width : window.innerWidth) * 0.15,
      y: (canvas ? canvas.height : window.innerHeight) * 0.25,
      vx: Math.cos(angle) * 0.5,
      vy: Math.sin(angle) * 0.5,
      r: Math.random() * 3 + 1,
      alpha: Math.random() * 0.5 + 0.1,
      life: 0, maxLife: Math.random() * 200 + 100
    };
  }
  function drawSunParticle(p) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,210,80,${p.alpha * (1 - p.life / p.maxLife)})`;
    ctx.fill();
  }
  function spawnCloud(init) {
    return {
      x: init ? Math.random() * (canvas ? canvas.width : window.innerWidth) : -(canvas ? canvas.width : window.innerWidth) * 0.2,
      y: (Math.random() * 0.5) * (canvas ? canvas.height : window.innerHeight),
      w: Math.random() * 200 + 100,
      h: Math.random() * 50 + 30,
      alpha: Math.random() * 0.1 + 0.03,
      speed: Math.random() * 0.2 + 0.05
    };
  }
  function drawCloud(p) {
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.w, p.h, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200,210,230,${p.alpha})`;
    ctx.fill();
  }

  function updateParticle(p, baseSpeed, theme) {
    if (theme === 'snowy') {
      p.x += p.drift; p.y += p.speed;
    } else if (['rainy','drizzle','stormy'].includes(theme)) {
      p.x -= 0.5; p.y += p.speed;
    } else if (theme === 'night') {
      p.alpha += p.twinkleSpeed * p.twinkleDir;
      if (p.alpha >= 1 || p.alpha <= 0) p.twinkleDir *= -1;
    } else if (['sunny','clear'].includes(theme)) {
      p.x += p.vx; p.y += p.vy; p.life++;
    } else {
      p.x += p.speed;
    }
  }

  function isOffScreen(p) {
    const w = canvas ? canvas.width : window.innerWidth;
    const h = canvas ? canvas.height : window.innerHeight;
    return (p.x > w + 50 || p.y > h + 50 || p.x < -50 ||
            (p.life !== undefined && p.life >= p.maxLife));
  }

  function update(conditionId, isNight) {
    const theme = getTheme(conditionId, isNight);
    applyTheme(theme);
    return theme;
  }

  return { update, applyTheme, getEmoji, getTheme };
})();
console.log('[WeatherSphere] ThemeEngine loaded');
