// loginAuth.js - Particle animation + Authentication for WeatherSphere Login

// ===== PARTICLE NETWORK ANIMATION =====
(function() {
  var canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var particles = [];
  var count = 65;
  var mouse = { x: null, y: null };

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  canvas.addEventListener('mousemove', function(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  canvas.addEventListener('mouseleave', function() {
    mouse.x = null;
    mouse.y = null;
  });

  function Particle() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.vx = (Math.random() - 0.5) * 0.5;
    this.vy = (Math.random() - 0.5) * 0.5;
    this.r = Math.random() * 2.5 + 0.5;
    this.alpha = Math.random() * 0.5 + 0.15;
    this.pulse = Math.random() * Math.PI * 2;
  }

  for (var i = 0; i < count; i++) particles.push(new Particle());

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.pulse += 0.015;
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

      // Mouse attraction
      if (mouse.x !== null) {
        var mdx = mouse.x - p.x, mdy = mouse.y - p.y;
        var md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 200) {
          p.x += mdx * 0.002;
          p.y += mdy * 0.002;
        }
      }

      var curAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(79,195,247,' + curAlpha + ')';
      ctx.fill();

      // Connect nearby particles
      for (var j = i + 1; j < particles.length; j++) {
        var p2 = particles[j];
        var dx = p.x - p2.x, dy = p.y - p2.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = 'rgba(79,195,247,' + (0.1 * (1 - dist / 130)) + ')';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();


// ===== PASSWORD TOGGLE =====
(function() {
  var toggle = document.getElementById('password-toggle');
  var input  = document.getElementById('login-password');
  var icon   = document.getElementById('eye-icon');
  if (!toggle || !input || !icon) return;

  toggle.addEventListener('click', function() {
    var isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    icon.className = isPass ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
  });
})();


// ===== INPUT FOCUS GLOW =====
(function() {
  var inputs = document.querySelectorAll('.glass-input');
  inputs.forEach(function(inp) {
    inp.addEventListener('focus', function() {
      this.parentElement.classList.add('input-focused');
    });
    inp.addEventListener('blur', function() {
      this.parentElement.classList.remove('input-focused');
    });
  });
})();


// ===== AUTH LOGIC =====
(function() {
  var form     = document.getElementById('login-form');
  var errorBox = document.getElementById('login-error');
  var errorTxt = document.getElementById('login-error-text');
  var loader   = document.getElementById('login-loader');
  var btnText  = document.querySelector('.btn-text');
  var btnArrow = document.querySelector('.btn-arrow');

  // Demo-only client-side accounts for UI preview.
  // NOT real authentication — replace with a backend auth service before production use.
  var USERS = {
    'admin@weathersphere.com': { password: 'admin123', name: 'Admin' },
    'user@weathersphere.com':  { password: 'user1234', name: 'User' },
    'demo@demo.com':           { password: 'demo1234', name: 'Demo User' }
  };

  function showError(msg) {
    if (errorTxt) errorTxt.textContent = msg;
    if (errorBox) {
      errorBox.classList.remove('hidden');
      errorBox.classList.remove('shake');
      void errorBox.offsetWidth; // force reflow
      errorBox.classList.add('shake');
    }
  }

  function hideError() {
    if (errorBox) errorBox.classList.add('hidden');
  }

  function setLoading(on) {
    if (loader) loader.classList.toggle('hidden', !on);
    if (btnText) btnText.style.opacity = on ? '0' : '1';
    if (btnArrow) btnArrow.style.opacity = on ? '0' : '1';
    var btn = document.getElementById('login-btn');
    if (btn) btn.disabled = on;
  }

  if (form) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      hideError();

      var email = (document.getElementById('login-email').value || '').trim().toLowerCase();
      var pass  = document.getElementById('login-password').value || '';

      if (!email) { showError('Please enter your email address.'); return; }
      if (!pass)  { showError('Please enter your password.'); return; }
      if (pass.length < 6) { showError('Password must be at least 6 characters.'); return; }

      setLoading(true);

      // Simulate network delay
      setTimeout(function() {
        var user = USERS[email];
        if (user && user.password === pass) {
          // SUCCESS
          var remember = document.getElementById('remember-me');
          var storage  = (remember && remember.checked) ? localStorage : sessionStorage;
          storage.setItem('ws_logged_in', '1');
          storage.setItem('ws_user_name', user.name);
          storage.setItem('ws_user_email', email);

          // Animate success
          var btn = document.getElementById('login-btn');
          if (btn) {
            btn.style.background = 'linear-gradient(135deg, #22c55e, #16a34a)';
            btn.style.boxShadow = '0 8px 32px rgba(34,197,94,0.5)';
            btn.innerHTML = '<i class="fa-solid fa-check" style="color:#fff;font-size:1.1rem"></i> <span style="color:#fff">Welcome, ' + user.name + '!</span>';
          }

          // Redirect
          setTimeout(function() {
            window.location.href = 'index.html';
          }, 1000);
        } else {
          // FAIL
          setLoading(false);
          showError('Invalid email or password. Try demo@demo.com / demo1234');
          var passField = document.getElementById('login-password');
          if (passField) { passField.value = ''; passField.focus(); }
        }
      }, 1200);
    });
  }

  // ---- Social login buttons ----
  ['google-login', 'github-login', 'apple-login'].forEach(function(id) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', function() {
      sessionStorage.setItem('ws_logged_in', '1');
      sessionStorage.setItem('ws_user_name', 'Social User');
      sessionStorage.setItem('ws_user_email', 'social@weathersphere.com');

      btn.style.transform = 'scale(0.9)';
      btn.style.borderColor = 'var(--accent)';
      var card = document.querySelector('.login-card');
      setTimeout(function() {
        if (card) card.style.opacity = '0';
        if (card) card.style.transform = 'scale(0.95) translateY(-10px)';
        setTimeout(function() { window.location.href = 'index.html'; }, 400);
      }, 300);
    });
  });

  // ---- Auto-redirect if already logged in ----
  if (localStorage.getItem('ws_logged_in') === '1' || sessionStorage.getItem('ws_logged_in') === '1') {
    window.location.href = 'index.html';
  }
})();

console.log('[WeatherSphere] Login page loaded');
