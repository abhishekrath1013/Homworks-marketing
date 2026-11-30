/* Liquid glass: backdrop-filter + SVG displacement map.
   Technique: https://www.ekino.fr/publications/liquid-glass-in-css-and-svg/

   For every [data-glass] element a displacement map is drawn at the element's own size and corner radii.
   In the map, red moves pixels sideways and green moves them up or down; mid grey (128) leaves them alone.
   The middle stays grey and only a band along the rim bends the picture behind it, like the curved edge of a lens.

   Only Chromium browsers apply an SVG filter inside backdrop-filter. Safari and Firefox keep the frosted
   look defined for .glass in the stylesheet.

   Optional per-element settings:  data-glass="bezel:34;bend:60;blur:2;fringe:.07"
     bezel  width of the bending rim in px        bend    how far the rim pushes pixels, in px
     blur   frosting behind the glass, in px      fringe  colour splitting at the rim (0 turns it off)   */
(function () {
  'use strict';
  var chromium = /(Chrome|Chromium)\/\d+/.test(navigator.userAgent) &&
    !!(window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'blur(1px)'));
  var calm = window.matchMedia && matchMedia('(prefers-reduced-transparency: reduce)').matches;
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-glass]'));
  if (!chromium || calm || !els.length) return;

  var NS = 'http://www.w3.org/2000/svg';
  var host = document.createElementNS(NS, 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('width', '0');
  host.setAttribute('height', '0');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(host);

  function settings(el) {
    var o = { bezel: 30, bend: 48, blur: 2, fringe: .07 };
    (el.getAttribute('data-glass') || '').split(';').forEach(function (pair) {
      var kv = pair.split(':');
      if (kv.length === 2) o[kv[0].trim()] = parseFloat(kv[1]);
    });
    return o;
  }

  /* corner radii in px, clockwise from top-left */
  function radii(el, w, h) {
    var cs = getComputedStyle(el);
    return ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'].map(function (k) {
      var v = cs[k], n = parseFloat(v) || 0;
      if (v.indexOf('%') > -1) n = n / 100 * Math.min(w, h);
      return Math.min(n, w / 2, h / 2);
    });
  }

  /* how hard the rim bends at a distance in from the edge: a circular bevel, gentle then steep */
  function bevel(inside, bezel) {
    var t = 1 - Math.min(1, Math.max(0, inside) / bezel);
    return 1 - Math.sqrt(1 - t * t);
  }

  function drawMap(w, h, r, bezel) {
    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d'), img = ctx.createImageData(w, h), d = img.data, i = 0;
    for (var y = 0; y < h; y++) {
      var py = y + .5 - h / 2;
      for (var x = 0; x < w; x++, i += 4) {
        var px = x + .5 - w / 2;
        var rad = py < 0 ? (px < 0 ? r[0] : r[1]) : (px < 0 ? r[3] : r[2]);
        /* signed distance to a rounded rectangle, and the outward direction of its nearest edge */
        var qx = Math.abs(px) - (w / 2 - rad), qy = Math.abs(py) - (h / 2 - rad), nx = 0, ny = 0, dist;
        if (qx > 0 && qy > 0) {
          var len = Math.sqrt(qx * qx + qy * qy);
          dist = len - rad; nx = qx / len; ny = qy / len;
        } else if (qx > qy) { dist = qx - rad; nx = 1; }
        else { dist = qy - rad; ny = 1; }
        var mx, my;
        if (rad === 0) {
          /* square corner: bend each axis by its own edge distance, which leaves no crease or notch */
          mx = bevel(w / 2 - Math.abs(px), bezel); my = bevel(h / 2 - Math.abs(py), bezel);
        } else {
          var m = bevel(-dist, bezel);
          mx = nx * m; my = ny * m;
        }
        /* sample from further inside, so nothing is ever read from outside the element */
        d[i] = Math.round(128 - (px < 0 ? -mx : mx) * 127);
        d[i + 1] = Math.round(128 - (py < 0 ? -my : my) * 127);
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function node(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function build(el, index) {
    var w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (w < 8 || h < 8) return;
    var o = settings(el), r = radii(el, w, h), key = [w, h, r.map(Math.round).join(',')].join('x');
    if (el.__glassKey === key) return;
    el.__glassKey = key;
    var short = Math.min(w, h), bezel = Math.min(o.bezel, short / 2), bend = Math.min(o.bend, short * .7);
    /* a corner tighter than the bezel would leave a diagonal crease, so the map rounds it at least a bezel wide */
    var lens = r.map(function (v) { return v < 1 ? 0 : Math.min(Math.max(v, bezel), w / 2, h / 2); });
    var id = 'liquid-glass-' + index;
    var old = document.getElementById(id);
    if (old) old.parentNode.removeChild(old);
    var f = node('filter', { id: id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, host);
    node('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: o.blur, edgeMode: 'duplicate', result: 'soft' }, f);
    var map = node('feImage', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }, f);
    var uri = drawMap(w, h, lens, bezel);
    map.setAttribute('href', uri);
    map.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', uri);
    /* scale is the full red/green range, so the rim moves by bend px when scale is twice bend */
    function shift(scale, result) {
      node('feDisplacementMap', { in: 'soft', in2: 'map', scale: scale, xChannelSelector: 'R', yChannelSelector: 'G', result: result }, f);
    }
    if (o.fringe > 0) {
      /* red, green and blue bend by slightly different amounts, which gives the thin colour fringe of real glass */
      [['r', 1 + o.fringe, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
        ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
        ['b', 1 - o.fringe, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']].forEach(function (c) {
        shift(bend * 2 * c[1], 'd' + c[0]);
        node('feColorMatrix', { in: 'd' + c[0], type: 'matrix', values: c[2], result: 'c' + c[0] }, f);
      });
      node('feBlend', { in: 'cr', in2: 'cg', mode: 'screen', result: 'rg' }, f);
      node('feBlend', { in: 'rg', in2: 'cb', mode: 'screen', result: 'bent' }, f);
    } else {
      shift(bend * 2, 'bent');
    }
    node('feColorMatrix', { in: 'bent', type: 'saturate', values: 1.35 }, f);
    el.style.backdropFilter = el.style.webkitBackdropFilter = 'url(#' + id + ')';
    el.classList.add('glass-live');
  }

  var queued = 0;
  function refresh() { queued = 0; els.forEach(build); }
  function queue() { if (!queued) queued = requestAnimationFrame(refresh); }
  if (window.ResizeObserver) {
    var watch = new ResizeObserver(queue);
    els.forEach(function (el) { watch.observe(el); });
  }
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  refresh();
})();
