/* ============================================================
   KARGI — arayüz
   ============================================================ */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ilerleme çizgisi ---------- */

  const progressBar = document.getElementById('progressBar');
  const scrollHint = document.querySelector('.scroll-hint');

  window.addEventListener('scroll', function () {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    if (scrollHint) scrollHint.classList.toggle('is-hidden', window.scrollY > 60);
    updateRail();
  }, { passive: true });

  /* ---------- yumuşak açılma ---------- */

  const targets = document.querySelectorAll(
    '.sec-head, .prose, .lead-group, .solve, .platform > *, .recorder'
  );

  if ('IntersectionObserver' in window && !reduceMotion) {
    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });

    targets.forEach(function (el) {
      el.classList.add('reveal');
      obs.observe(el);
    });
  }

  /* ---------- bölüm rayı ---------- */

  const railLinks = Array.prototype.slice.call(document.querySelectorAll('[data-rail]'));
  const railSections = ['fikir', 'cozum', 'platform', 'kayit']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function updateRail() {
    if (!railLinks.length) return;
    const line = window.scrollY + window.innerHeight * 0.35;
    let active = null;
    railSections.forEach(function (section) {
      if (section.offsetTop <= line) active = section.id;
    });
    railLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-rail') === active);
    });
  }

  updateRail();

  /* ============================================================
     ATIŞ ŞEMASI
     t = (√(v0² + 2gh) − v0) / g
     kayma = (vx − vh) · t
     ============================================================ */

  const svg = document.getElementById('shot');

  if (svg) {
    const G = 9.80665;
    const V0 = 140;            // m/s, namlu çıkış hızı (aşağı)
    const MUZZLE_DROP = 0.5;   // m, namlu ağzı gövdenin 0,5 m altında
    const GROUND_Y = 380;
    const NADIR_X = 300;
    const PX_PER_M = 20;

    const el = {
      drone: document.getElementById('droneGroup'),
      path: document.getElementById('bulletPath'),
      nadir: document.getElementById('nadirLine'),
      impact: document.getElementById('impactGroup'),
      target: document.getElementById('targetGroup'),
      leadLine: document.getElementById('leadLine'),
      tickA: document.getElementById('leadTickA'),
      tickB: document.getElementById('leadTickB'),
      leadLabel: document.getElementById('leadLabel'),
      velLine: document.querySelector('#velArrow line'),
      velLabel: document.getElementById('velLabel'),
      oSpeed: document.getElementById('oSpeed'),
      oAlt: document.getElementById('oAlt'),
      oTarget: document.getElementById('oTarget'),
      oTime: document.getElementById('oTime'),
      oDrift: document.getElementById('oDrift'),
      oLead: document.getElementById('oLead')
    };

    const fSpeed = document.getElementById('fSpeed');
    const fAlt = document.getElementById('fAlt');
    const fTarget = document.getElementById('fTarget');

    function num(n, digits) {
      return n.toFixed(digits).replace('.', ',');
    }

    function signed(n, digits) {
      return (n < 0 ? '−' : '+') + num(Math.abs(n), digits);
    }

    function update() {
      const kmh = Number(fSpeed.value);
      const alt = Number(fAlt.value);
      const targetKmh = Number(fTarget.value);

      const vx = kmh / 3.6;
      const vh = targetKmh / 3.6;

      const hEff = Math.max(alt - MUZZLE_DROP, 1);
      const t = (Math.sqrt(V0 * V0 + 2 * G * hEff) - V0) / G;
      const drift = vx * t;
      const lead = (vx - vh) * t;
      const tooFast = vh >= vx;

      // yerleşim
      const droneY = 270 - ((alt - 10) / 40) * 170;
      const muzzleY = droneY + 73;
      const dropPx = GROUND_Y - muzzleY;
      const ringX = NADIR_X + lead * PX_PER_M;

      el.drone.setAttribute('transform', 'translate(' + NADIR_X + ' ' + droneY + ')');

      // mermi yolu
      let d = 'M' + NADIR_X + ' ' + muzzleY;
      for (let i = 1; i <= 30; i++) {
        const s = i / 30;
        const tt = t * s;
        const drop = (V0 * tt + 0.5 * G * tt * tt) / alt;
        const x = NADIR_X + vx * tt * PX_PER_M;
        const y = muzzleY + drop * dropPx;
        d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      el.path.setAttribute('d', d);

      // namlu ekseni
      el.nadir.setAttribute('y1', muzzleY);
      el.nadir.setAttribute('y2', GROUND_Y);

      // çarpma noktası ve hedef
      el.impact.setAttribute('transform', 'translate(' + ringX + ' ' + GROUND_Y + ')');
      el.target.setAttribute('transform', 'translate(' + ringX + ' ' + (GROUND_Y - 30) + ')');

      // kayma ölçüsü
      el.leadLine.setAttribute('x1', NADIR_X);
      el.leadLine.setAttribute('x2', ringX);
      el.tickA.setAttribute('x1', NADIR_X);
      el.tickA.setAttribute('x2', NADIR_X);
      el.tickB.setAttribute('x1', ringX);
      el.tickB.setAttribute('x2', ringX);
      el.leadLabel.setAttribute('x', (NADIR_X + ringX) / 2);
      el.leadLabel.textContent = 'kayma ' + signed(lead, 1) + ' m';

      // hız oku
      const len = Math.max(60, vx * 7);
      el.velLine.setAttribute('x1', NADIR_X + 30);
      el.velLine.setAttribute('x2', NADIR_X + 30 + len);
      el.velLine.setAttribute('y1', droneY - 64);
      el.velLine.setAttribute('y2', droneY - 64);
      el.velLabel.setAttribute('x', NADIR_X + 34);
      el.velLabel.setAttribute('y', droneY - 76);
      el.velLabel.textContent = 'drone ' + kmh + ' km/h';

      // renkler
      Array.prototype.forEach.call(el.impact.children, function (c) {
        c.setAttribute('stroke', tooFast ? '#C4635A' : '#7FB39A');
      });
      Array.prototype.forEach.call(el.target.children, function (c) {
        if (c.tagName === 'path') c.setAttribute('stroke', tooFast ? '#C4635A' : '#C9AE7E');
      });

      // değerler
      el.oSpeed.textContent = kmh + ' km/h';
      el.oAlt.textContent = alt + ' m';
      el.oTarget.textContent = targetKmh + ' km/h';
      el.oTime.textContent = num(t, 2) + ' s';
      el.oDrift.textContent = num(drift, 1) + ' m';
      el.oLead.textContent = (lead < 0 ? '−' : '') + num(Math.abs(lead), 1) + ' m';

      // kaydırıcı dolgusu
      [fSpeed, fAlt, fTarget].forEach(function (input) {
        const pct = ((Number(input.value) - Number(input.min)) /
          (Number(input.max) - Number(input.min))) * 100;
        input.style.setProperty('--fill', pct + '%');
      });
    }

    [fSpeed, fAlt, fTarget].forEach(function (input) {
      input.addEventListener('input', update);
    });

    update();
  }

  /* ---------- görev kaydı ---------- */

  const video = document.getElementById('mission');
  const playBtn = document.getElementById('playBtn');

  if (video && playBtn) {
    playBtn.addEventListener('click', function () {
      if (video.paused) {
        const p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
      }
    });

    video.addEventListener('play', function () {
      playBtn.classList.add('is-hidden');
      playBtn.setAttribute('aria-label', 'Görev kaydını duraklat');
    });

    video.addEventListener('pause', function () {
      playBtn.classList.remove('is-hidden');
      playBtn.setAttribute('aria-label', 'Görev kaydını oynat');
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const p = video.play();
            if (p && p.catch) p.catch(function () {});
          } else if (!video.paused) {
            video.pause();
          }
        });
      }, { threshold: 0.3 }).observe(video);
    }
  }
})();
