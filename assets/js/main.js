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

  /* ---------- what we design: cards open in turn; hover or tap opens one, a second tap follows its link ---------- */
  var box = $('#cards'), cats = $$('.cat', box), shown = 2, loop = 0, DUR = 6000, calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, inView = false;
  box.style.setProperty('--dur', DUR + 'ms');
  function openCat(i) { shown = (i + cats.length) % cats.length; cats.forEach(function (c, k) { c.classList.toggle('on', k === shown); }); }
  function play() { clearInterval(loop); box.classList.remove('paused'); if (!calm && inView) loop = setInterval(function () { openCat(shown + 1); }, DUR); }
  function hold() { clearInterval(loop); box.classList.add('paused'); }
  function restart() { var bar = $('.prog i', cats[shown]); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; play(); }
  cats.forEach(function (c, i) {
    c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && shown !== i) openCat(i); });
    c.addEventListener('focus', function () { openCat(i); hold(); });
    var wasOpen = true;
    c.addEventListener('pointerdown', function () { wasOpen = shown === i; });
    c.addEventListener('click', function (e) { if (!wasOpen) { e.preventDefault(); openCat(i); wasOpen = true; } });
  });
  box.addEventListener('mouseenter', hold);
  box.addEventListener('mouseleave', restart);
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) restart(); else clearInterval(loop); }, { threshold: .25 }).observe(box);

  /* ---------- kitchen layouts rail ---------- */
  var rail = $('#rail'), kt = $('#ktrack'), kcards = $$('.kcard', kt), kp = $('#kprev'), kn = $('#knext'), ki = 0;
  function maxShift() { return Math.max(0, kcards[kcards.length - 1].offsetLeft + kcards[kcards.length - 1].offsetWidth - kcards[0].offsetLeft - rail.clientWidth); }
  function slide(i) {
    var step = kcards[1].offsetLeft - kcards[0].offsetLeft, last = Math.ceil((maxShift() - 1) / step);
    ki = Math.max(0, Math.min(last, i));
    kt.style.transform = 'translateX(' + (-Math.min(ki * step, maxShift())) + 'px)';
    kp.disabled = ki === 0; kn.disabled = ki >= last; rail.classList.toggle('end', ki >= last);
  }
  kp.addEventListener('click', function () { slide(ki - 1); });
  kn.addEventListener('click', function () { slide(ki + 1); });
  kcards.forEach(function (c, i) { c.addEventListener('focus', function () { if (i < ki || c.offsetLeft - kcards[0].offsetLeft + c.offsetWidth > ki * (kcards[1].offsetLeft - kcards[0].offsetLeft) + rail.clientWidth) slide(i); rail.scrollLeft = 0; }); });
  var kx = null;
  rail.addEventListener('touchstart', function (e) { kx = e.touches[0].clientX; }, { passive: true });
  rail.addEventListener('touchend', function (e) { if (kx === null) return; var dx = e.changedTouches[0].clientX - kx; kx = null; if (Math.abs(dx) > 45) slide(ki + (dx < 0 ? 1 : -1)); }, { passive: true });
  window.addEventListener('resize', function () { slide(ki); });
  slide(0);

  /* ---------- videos: addresses come from config.js ---------- */
  var VIDEOS = CFG.videos || {};
  function player(src) { var v = document.createElement('video'); v.src = src; v.controls = true; v.autoplay = true; v.playsInline = true; return v; }
  $('#facPlay').addEventListener('click', function () {
    if (!VIDEOS.factory) { $('#facNote').hidden = false; return; }
    var photo = $('#facPhoto'), v = player(VIDEOS.factory);
    photo.appendChild(v); $('#facPlay').hidden = true; v.focus();
  });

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
      d.city ? 'City: ' + d.city : '', d.need ? 'Planning: ' + d.need : ''].filter(Boolean).join('\n');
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
