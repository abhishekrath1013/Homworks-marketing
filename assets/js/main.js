(function () {
  'use strict';
  var CFG = window.LANDING || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

  /* ---------- menu (phones) ---------- */
  var burger = $('#burger'), links = $('#navLinks');
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('show');
    burger.setAttribute('aria-expanded', open);
  });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) { links.classList.remove('show'); burger.setAttribute('aria-expanded', 'false'); } });

  /* buttons that lead back to the form also put the cursor in it */
  $$('[data-focus-form]').forEach(function (a) { a.addEventListener('click', function () { setTimeout(function () { $('#leadForm .f-name').focus({ preventScroll: true }); }, 700); }); });

  /* ---------- what we design: room cards open in turn, and the showcase below follows the open card ---------- */
  var box = $('#cards'), cats = $$('.cat', box), shown = 2, loop = 0, DUR = 6000, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROOMS = window.ROOMS || [], showcase = $('#showcase'), painted = 2, swapT = 0;
  var rail = $('#rail'), kt = $('#ktrack'), kp = $('#kprev'), kn = $('#knext'), kcards = $$('.kcard', kt), ki = 0;
  box.style.setProperty('--dur', DUR + 'ms');

  /* kitchen photos and the like slide in a rail */
  function maxShift() { var end = kcards[kcards.length - 1]; return Math.max(0, end.offsetLeft + end.offsetWidth - kcards[0].offsetLeft - rail.clientWidth); }
  function slide(i) {
    var step = kcards[1].offsetLeft - kcards[0].offsetLeft, last = Math.ceil((maxShift() - 1) / step);
    ki = Math.max(0, Math.min(last, i));
    kt.style.transform = 'translateX(' + (-Math.min(ki * step, maxShift())) + 'px)';
    kp.disabled = ki === 0; kn.disabled = ki >= last; rail.classList.toggle('end', ki >= last);
  }

  function lines(list, plain) { return list ? list.map(esc).join('<br> ') : esc(plain); }
  function paint(i, noPhotos) {
    var r = ROOMS[i];
    if (!r) return;
    painted = i;
    $('#kitH').innerHTML = lines(r.titleLines, r.title);
    $('#kitText').innerHTML = lines(r.textLines, r.text);
    $('#kitPills').innerHTML = r.tags.map(function (t, n) { return '<a href="' + esc((r.tagLinks || [])[n] || window.DESIGN_STYLES) + '">' + esc(t) + '</a>'; }).join('');
    var link = $('#kitLink'); link.href = r.link[1]; $('span', link).textContent = r.link[0];
    kt.innerHTML = r.cards.map(function (c) {
      return '<a class="kcard" href="' + esc(c[0]) + '"><figure><img' + (noPhotos ? '' : ' src="' + esc(c[1]) + '"') + ' alt="' + esc(c[2]) + '"></figure><div><h3>' + esc(c[2]) + '</h3><p>' + esc(c[3]) + '</p></div></a>';
    }).join('');
    kcards = $$('.kcard', kt);
    kt.style.transition = 'none'; slide(0); void kt.offsetWidth; kt.style.transition = '';
  }
  /* on phones the rooms differ in height: reserve the tallest, so the page below never jumps when the room changes */
  var settledAt = 0;
  function settle() {
    if (window.innerWidth === settledAt) return;
    settledAt = window.innerWidth;
    showcase.style.minHeight = '';
    if (window.innerWidth > 900 || !ROOMS.length) return;
    var parts = [$('#kitH'), $('#kitText'), $('#kitPills'), $('#kitLink'), kt];
    var keep = parts.map(function (e) { return [e, e.innerHTML, e.getAttribute('href')]; });
    var was = painted, tallest = 0;
    ROOMS.forEach(function (r, i) { paint(i, true); tallest = Math.max(tallest, showcase.offsetHeight); });
    keep.forEach(function (k) { k[0].innerHTML = k[1]; if (k[2]) k[0].setAttribute('href', k[2]); });
    painted = was; kcards = $$('.kcard', kt); slide(0);
    showcase.style.minHeight = tallest + 'px';
  }
  function follow(i) {
    clearTimeout(swapT);
    if (i === painted) { showcase.classList.remove('swap'); return; }
    showcase.classList.add('swap');                                  /* fade out, change, fade in */
    swapT = setTimeout(function () { paint(i); showcase.classList.remove('swap'); }, calm ? 0 : 280);
  }
  function openCat(i) {
    shown = (i + cats.length) % cats.length;
    cats.forEach(function (c, k) { c.classList.toggle('on', k === shown); c.setAttribute('aria-pressed', k === shown); });
    follow(shown);
  }

  /* the timer runs while the cards or the showcase are on screen, and waits while someone is using either */
  var seen = { cards: false, show: false }, held = false, leaveT = 0, idleT = 0;
  var zones = [box, $('.kit-copy', showcase), $('.kit-right', showcase)];
  var hoverQ = window.matchMedia('(hover: hover)');
  function visible() { return seen.cards || seen.show; }
  function stop() { clearInterval(loop); loop = 0; box.classList.add('paused'); }
  function start() {
    clearInterval(loop); box.classList.remove('paused');
    var bar = $('.prog i', cats[shown]); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    if (!calm) loop = setInterval(function () { openCat(shown + 1); }, DUR);
  }
  function hold() { clearTimeout(leaveT); held = true; stop(); }
  function busy() { return zones.some(function (z) { return (hoverQ.matches && z.matches(':hover')) || (z.contains(document.activeElement) && document.activeElement.matches(':focus-visible')); }); }
  function release(wait, force) {
    clearTimeout(leaveT);
    leaveT = setTimeout(function () { if (held && (force || !busy())) { held = false; if (visible()) start(); } }, wait);
  }
  zones.forEach(function (z) {
    z.addEventListener('mouseenter', function () { if (hoverQ.matches) hold(); });
    z.addEventListener('mouseleave', function () { if (hoverQ.matches) release(160); });
    z.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) hold(); });
    z.addEventListener('focusout', function () { release(160); });
    z.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;                    /* a tap holds it, then it carries on after a quiet spell */
      hold(); clearTimeout(idleT); idleT = setTimeout(function () { release(0, true); }, 12000);
    }, { passive: true });
  });
  if (window.IntersectionObserver) {
    var watcher = new IntersectionObserver(function (entries) {
      var before = visible();
      entries.forEach(function (en) { seen[en.target === box ? 'cards' : 'show'] = en.isIntersecting; });
      if (held) return;
      if (visible() && !before) start(); else if (!visible()) stop();
    }, { threshold: .15 });
    watcher.observe(box); watcher.observe(showcase);
  }

  cats.forEach(function (c, i) {
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && shown !== i) openCat(i); });
    c.addEventListener('focus', function () { openCat(i); });
    c.addEventListener('click', function () { openCat(i); });
  });

  kp.addEventListener('click', function () { slide(ki - 1); });
  kn.addEventListener('click', function () { slide(ki + 1); });
  kt.addEventListener('focusin', function (e) {
    var c = e.target.closest('.kcard'), i = kcards.indexOf(c);
    if (i < 0) return;
    var left = c.offsetLeft - kcards[0].offsetLeft, from = ki * (kcards[1].offsetLeft - kcards[0].offsetLeft);
    if (i < ki || left + c.offsetWidth > from + rail.clientWidth) slide(i);
    rail.scrollLeft = 0;
  });
  var kx = null;
  rail.addEventListener('touchstart', function (e) { kx = e.touches[0].clientX; }, { passive: true });
  rail.addEventListener('touchend', function (e) { if (kx === null) return; var dx = e.changedTouches[0].clientX - kx; kx = null; if (Math.abs(dx) > 45) slide(ki + (dx < 0 ? 1 : -1)); }, { passive: true });
  window.addEventListener('resize', function () { settle(); slide(ki); });
  slide(0);
  settle();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { settledAt = 0; settle(); });
  /* fetch the other rooms' photos in the background, so a change never shows empty frames */
  window.addEventListener('load', function () {
    setTimeout(function () { ROOMS.forEach(function (r, i) { if (i !== 2) r.cards.slice(0, 3).forEach(function (c) { new Image().src = c[1]; }); }); }, 1500);
  });

  /* ---------- videos: addresses come from config.js ---------- */
  var VIDEOS = CFG.videos || {};
  function player(src) {                                   /* src may be one address, or several to try in turn */
    var v = document.createElement('video'); v.controls = true; v.autoplay = true; v.playsInline = true;
    [].concat(src).forEach(function (u) { var s = document.createElement('source'); s.src = u; v.appendChild(s); });
    return v;
  }
  /* ---------- factory film: takes the photo's place and plays silently while it is on screen ---------- */
  (function () {
    var frame = $('#facPhoto'), photo = $('img', frame), button = $('#facSound');
    var files = [].concat(VIDEOS.factory || []);             /* one address, or several to try in turn */
    if (!files.length || !files[0]) return;                  /* no film: the photo stays */
    var v = document.createElement('video'), watching = false;
    var quiet = !calm && !(navigator.connection && navigator.connection.saveData);   /* no self-starting film for less-motion or data-saver visitors */
    v.className = 'fac-video'; v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-label', 'Film: inside the Homworks factory');
    v.poster = photo.getAttribute('src');
    files.forEach(function (src) { var s = document.createElement('source'); s.src = src; s.type = 'video/mp4'; v.appendChild(s); });
    v.lastChild.addEventListener('error', function () {      /* none of the addresses works: put the photo back */
      frame.replaceChild(photo, v); frame.classList.remove('has-video', 'watching'); button.hidden = true;
    });
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    frame.replaceChild(v, photo); frame.classList.add('has-video'); button.hidden = false;
    if (!quiet) $('span', button).textContent = 'Play the film';
    new IntersectionObserver(function (seen) {
      var on = seen[seen.length - 1].isIntersecting;
      if (!on) { if (!inFullScreen()) v.pause(); }
      else if (!watching && quiet) play();
    }, { threshold: .25 }).observe(frame);
    function inFullScreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
    button.addEventListener('click', function () {          /* from the start, with sound and the usual controls */
      watching = true; button.hidden = true; frame.classList.add('watching');
      v.loop = false; v.muted = false; v.controls = true;
      if (v.readyState) v.currentTime = 0;
      play(); v.focus({ preventScroll: true });
    });
  })();

  /* ---------- footer social links ---------- */
  $$('[data-social]').forEach(function (a) {
    var url = (CFG.social || {})[a.getAttribute('data-social')];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
  });

  /* ---------- enquiry form ---------- */
  var form = $('#leadForm'), status = $('#leadStatus'), submit = $('button[type=submit]', form);

  function invalid(f) {
    var v = f.value.trim();
    if (!v) return true;
    if (f.name === 'email') return !/^\S+@\S+\.\S+$/.test(v);
    if (f.name === 'phone') return v.replace(/\D/g, '').length < 10;
    return false;
  }

  function show(message, action) {
    status.innerHTML = '<p>' + esc(message) + '</p>' + (action || '') + '<button type="button" class="ghost">Back to the form</button>';
    status.hidden = false;
    $('.ghost', status).addEventListener('click', function () { status.hidden = true; });
  }

  function whatsappLink(d) {
    var text = ['Hi Homworks, I would like a free consultation.', 'Name: ' + d.name, 'Phone: ' + d.phone, 'Email: ' + d.email,
      d.city ? 'City: ' + d.city : '', d.need ? 'Planning: ' + d.need : '',
      d.dealership === 'Yes' ? 'Interested in dealership: Yes' : ''].filter(Boolean).join('\n');
    return 'https://wa.me/' + String(CFG.whatsapp || '').replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
  }

  function waButton(url) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">Open WhatsApp</a>'; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var required = $$('[required]', form), bad = required.filter(invalid);
    required.forEach(function (f) { f.setAttribute('aria-invalid', bad.indexOf(f) > -1); });
    if (bad.length) { bad[0].focus(); return; }

    var data = {};
    ['name', 'phone', 'email', 'city', 'need'].forEach(function (k) { data[k] = form.elements[k].value.trim(); });
    data.dealership = form.elements.dealership.checked ? 'Yes' : 'No';
    if (form.elements.company.value) return;               /* hidden field: only bots fill it */

    var wa = whatsappLink(data);
    if (!CFG.leadEndpoint) {
      /* nothing is stored on a server yet, so never claim the request was received */
      window.open(wa, '_blank', 'noopener');
      show('One more step: press Send in WhatsApp to share your details with Homworks.', waButton(wa));
      return;
    }

    var body = new URLSearchParams(data);
    body.set('page', location.href);
    new URLSearchParams(location.search).forEach(function (v, k) { if (/^(utm_|gclid|fbclid)/.test(k)) body.set(k, v); });
    submit.disabled = true;
    fetch(CFG.leadEndpoint, { method: 'POST', body: body, headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        show('Thank you. Your consultation request is in. A Homworks designer will call you within 24 hours.');
        document.dispatchEvent(new CustomEvent('lead:sent', { detail: data }));   /* hook for ad conversion tags */
      })
      .catch(function () { show('Sorry, that did not go through. Please send your details on WhatsApp instead.', waButton(wa)); })
      .then(function () { submit.disabled = false; });
  });
  form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });

  /* ---------- "see all features" ---------- */
  function expander(btn, box, closed) {
    btn.addEventListener('click', function () {
      var open = box.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      $('span', btn).textContent = open ? 'Show less' : closed;
      if (!open) btn.closest('section').scrollIntoView({ block: 'start' });
    });
  }
  expander($('#gMore'), $('#gClip'), 'See all features');
  expander($('#wMore'), $('#wlist'), 'See all features');

  /* ---------- interior guide: hover / tap a question for the detail card ---------- */
  var GD = window.GUIDE || [];
  var section = $('#guide'), grid = $('#gGrid'), clip = $('#gClip'), wrap = $('#gWrap'), pop = $('#gPop'), back = $('#gBack');
  var cur = -1, timer = 0, cells = [];
  function touchLayout() { return window.innerWidth <= 900 || (window.matchMedia('(pointer:coarse)').matches && window.innerWidth <= 1100); }
  function no(i) { return ('0' + (i + 1)).slice(-2); }
  GD.forEach(function (g, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'g2c'; b.setAttribute('aria-haspopup', 'dialog');
    var thumb = i === 5 ? g[7].replace('.webp', 't.webp') : g[7];
    b.innerHTML = '<span class="g2c-ph"><img src="' + thumb + '" alt="" loading="lazy" style="object-position:' + g[0] + '"></span><span class="g2c-tx"><b>' + esc(g[1]) + '</b><span>' + esc(g[2]) + '</span></span><i class="g2c-no">' + no(i) + '</i>';
    grid.appendChild(b); cells.push(b);
    b.addEventListener('mouseenter', function () { if (!touchLayout() && !faded(b)) { clearTimeout(timer); timer = setTimeout(function () { showCard(i); }, 90); } });
    b.addEventListener('focus', function () {
      if (faded(b)) $('#gMore').click();                    /* keyboard users reaching a hidden row open the list */
      if (!touchLayout()) showCard(i);
    });
    b.addEventListener('click', function () { if (touchLayout() && cur === i) hideCard(); else showCard(i); });
  });
  /* rows under the fade do not react until the list is opened */
  function faded(b) { return !clip.classList.contains('open') && b.getBoundingClientRect().top - clip.getBoundingClientRect().top > clip.offsetHeight * .72; }

  function showCard(i) {
    var g = GD[i], cell = cells[i];
    cur = i; cells.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    pop.innerHTML = '<button type="button" class="pop-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="pop-i" style="background:url(' + g[7] + ') ' + g[0] + '/cover"><img src="' + g[7].replace('.webp', '-hd.webp') + '" alt="" style="object-position:' + g[0] + '"><div class="cap">' + esc(g[8]) + '</div></div>' +
      '<div class="pop-t"><p class="pop-n">' + no(i) + '</p><h3>' + esc(g[1]) + '</h3><p>' + esc(g[2]) + '</p>' +
      '<h4>In daily life:</h4><p>' + esc(g[3]) + '</p><h4>The risk:</h4><p>' + esc(g[4]) + '</p><h4>The Homworks standard:</h4><p>' + esc(g[5]) + '</p><h4>What to ask:</h4><p>“' + esc(g[6]) + '”</p>' + (g[9] ? '<p>' + esc(g[9]) + '</p>' : '') + '</div>';
    var tip = !touchLayout();
    pop.classList.toggle('tip', tip); section.classList.toggle('tipping', tip);
    pop.style.width = ''; pop.style.removeProperty('--p');
    pop.hidden = false; pop.setAttribute('role', tip ? 'tooltip' : 'dialog'); pop.setAttribute('aria-label', g[1]);
    $('.pop-x', pop).addEventListener('click', hideCard);
    if (!tip) { pop.style.left = pop.style.top = ''; pop.scrollTop = 0; back.hidden = false; return; }
    back.hidden = true;
    var nav = $('#nav'), navBottom = Math.max(0, nav.getBoundingClientRect().bottom), room = window.innerHeight - navBottom - 16;
    /* long cards: scale down first, then widen the text column until the card fits the screen */
    if (pop.offsetHeight > room) pop.style.setProperty('--p', Math.max(.6, pop.offsetWidth / 897 * room / pop.offsetHeight) + 'px');
    for (var k = 0; k < 10 && pop.offsetHeight > room && pop.offsetWidth + 40 <= wrap.offsetWidth; k++) pop.style.width = (pop.offsetWidth + 40) + 'px';
    var inset = cell.offsetWidth * 75 / 744, pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = i < 8 ? cell.offsetLeft + inset : cell.offsetLeft + cell.offsetWidth - inset - pw;
    left = Math.max(0, Math.min(left, wrap.offsetWidth - pw));
    var wrapTop = wrap.getBoundingClientRect().top;
    var top = cell.offsetTop + cell.offsetHeight * 122 / 185;
    top = Math.min(top, window.innerHeight - 8 - ph - wrapTop);
    top = Math.max(top, navBottom + 8 - wrapTop);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
  }
  function hideCard() { clearTimeout(timer); pop.hidden = true; back.hidden = true; section.classList.remove('tipping'); cells.forEach(function (c) { c.classList.remove('on'); }); cur = -1; }
  wrap.addEventListener('mouseleave', function () { if (!touchLayout()) { clearTimeout(timer); timer = setTimeout(hideCard, 260); } });
  wrap.addEventListener('mouseenter', function () { clearTimeout(timer); });
  back.addEventListener('click', hideCard);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hideCard(); links.classList.remove('show'); } });
  document.addEventListener('click', function (e) { if (cur > -1 && !e.target.closest('#gWrap')) hideCard(); });

  /* ---------- testimonials ---------- */
  var win = $('#twin'), track = $('#ttrack'), cards = $$('.tc', track), prev = $('#tprev'), next = $('#tnext'), at = 0;
  function stopVideo() { var v = $('video', track); if (v) v.pause(); }
  function go(i) {
    at = Math.max(0, Math.min(cards.length - 1, i));
    stopVideo();
    track.style.transform = 'translateX(' + (-(cards[at].offsetLeft - cards[0].offsetLeft)) + 'px)';
    cards.forEach(function (c, k) {
      c.classList.toggle('on', k === at);
      if (k === at) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
      $$('button', c).forEach(function (b) { b.tabIndex = k === at ? 0 : -1; });
    });
    prev.disabled = at === 0; next.disabled = at === cards.length - 1;
  }
  prev.addEventListener('click', function () { go(at - 1); });
  next.addEventListener('click', function () { go(at + 1); });
  var x0 = null;
  win.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  win.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45) go(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  window.addEventListener('resize', function () { go(at); hideCard(); });
  go(0);

  /* testimonial video */
  $$('.ph.play', track).forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!VIDEOS.story) return;
      var v = player(VIDEOS.story); v.loop = true;
      var holder = document.createElement('div'); holder.className = 'ph'; holder.appendChild(v);
      btn.parentNode.replaceChild(holder, btn);
    });
  });
})();
