/* BOOKCLUB · Lector v3 con el diseño 2027.
   Capa sobre json-reader-engine.js: no cambia el texto de los resúmenes ni la forma de guardar el avance.
   Los estilos están en assets/lector27.css; el color, la portada y el dibujo de cada libro, en assets/bc27.js.
   - Cada página se viste con bloques de color (apertura, idea central, lectura, puntos, dato, reflexión, práctica, siguiente).
   - Voz por frases: se toca una frase y arranca ahí; barra, ±15 s, velocidades. Hoy habla la voz del dispositivo;
     cuando haya audios grabados se cambia solo hablar().
   - Al seleccionar texto: Guardar idea · Nota · Compartir (localStorage «bookclub-ideas»). */
(function () {
  'use strict';
  if (window.__bookclubLectorV3) return;
  window.__bookclubLectorV3 = true;
  if (!document.querySelector('.pagina') || typeof window.irA !== 'function') return;

  var META = window.BOOKCLUB_LECTOR_META || {};
  var RD = window.BOOKCLUB_LECTOR_READER || {};
  var LIBRO = 'libros/' + ((location.pathname || '').split('/').pop() || '');
  var TITULO = META.titulo || document.title, AUTOR = META.autor || '';
  var IDEAS_KEY = 'bookclub-ideas', COMP_KEY = 'bookclub-compromiso', VEL_KEY = 'bookclub-audio-vel';
  var VELS = [1, 1.25, 1.5, 2, 0.8];
  var HAY_VOZ = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  var BC27 = window.BC27, SLUG = BC27.slug(LIBRO), COLOR = BC27.color(SLUG);
  var DESKTOP = window.matchMedia('(min-width: 960px)');
  var TACTIL = window.matchMedia('(pointer: coarse)');
  var REDUCIDO = window.matchMedia('(prefers-reduced-motion: reduce)');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function hoyISO() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function limpio(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function $(id) { return document.getElementById(id); }
  function paginaActualId() { return window.paginaActual || 'portada'; }
  function paginaEl() { return document.querySelector('.pagina.visible'); }

  /* ── Tema: Noche por defecto, como el resto de BOOKCLUB ── */
  if (lsGet('bookclub-theme') === null && !document.body.classList.contains('dark')) {
    document.body.classList.add('dark');
    var tg = $('toggle-dark'); if (tg) tg.checked = true;
  }
  function oscuro() { return document.body.classList.contains('dark'); }
  document.body.classList.add('bc3');
  document.body.style.setProperty('--libro', COLOR);
  document.title = TITULO + ' · BOOKCLUB';
  /* Barra del teléfono e ícono: los de BOOKCLUB, no los propios de cada resumen */
  Array.prototype.forEach.call(document.head.querySelectorAll('meta[name="theme-color"],link[rel="icon"],link[rel="apple-touch-icon"]'), function (x) { x.remove(); });
  document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" id="bc27-barra"><link rel="icon" type="image/png" href="../assets/icons/bc27-32.png"><link rel="apple-touch-icon" href="../assets/icons/bc27-180.png">');

  /* ── Aviso ── */
  var avisoT;
  function aviso(msg) {
    var el = $('bc3-aviso');
    if (!el) { el = document.createElement('div'); el.id = 'bc3-aviso'; el.className = 'bc3-aviso'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg;
    el.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(function () { el.hidden = true; }, 6000);
  }
  function copiar(t, ok) {
    function plan() { aviso('Cita lista: selecciónala y cópiala.'); }
    try { navigator.clipboard.writeText(t).then(function () { aviso(ok || 'Cita copiada para compartir.'); }, plan); } catch (e) { plan(); }
  }
  function citaCompartir(q) { return '«' + q + '» — ' + TITULO + (AUTOR ? ', ' + AUTOR : '') + ' · BOOKCLUB'; }

  /* ── Estructura: barra superior, contenido, lado y audio ── */
  var ICO_ATRAS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICO_TOC = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/></svg>';
  var PLAY = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  var PAUSA = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>';

  var LUNA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/></svg>';
  var SOL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/></svg>';
  function salto(d) { return '<svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g' + (d < 0 ? ' transform="matrix(-1 0 0 1 40 0)"' : '') + '><path d="M27 8.500a14 14 0 1 0 6.500 8"/><path d="M27 2v7h-7"/></g><text x="20" y="25.500" text-anchor="middle" font-family="Outfit" font-size="12.500" font-weight="700" fill="currentColor" stroke="none">15</text></svg>'; }

  var top = document.createElement('header');
  top.className = 'bc3-top';
  top.innerHTML = '<div class="bc3-top-in"><button class="bc3-atras" type="button" id="bc3-atras">' + ICO_ATRAS + 'Biblioteca</button>' +
    '<div class="bc3-der"><button class="bc3-ib bc3-mapa bc3-solo-movil" type="button" id="bc3-btn-toc" aria-expanded="false" aria-controls="bc3-toc">' + ICO_TOC + 'Mapa</button>' +
    '<button class="bc3-ib" type="button" id="bc3-aa" aria-label="Tamaño de letra">Aa</button>' +
    '<button class="bc3-ib" type="button" id="bc3-tema" aria-label="Cambiar tema"></button></div></div>' +
    '<div class="bc3-prog" aria-hidden="true"><i id="bc3-prog"></i></div>';
  document.body.appendChild(top);

  var toc = document.createElement('nav');
  toc.className = 'bc3-toc'; toc.id = 'bc3-toc'; toc.setAttribute('aria-label', 'Mapa del libro');
  document.body.appendChild(toc);

  if (HAY_VOZ) {
    var audio = document.createElement('div');
    audio.className = 'bc3-audio'; audio.id = 'bc3-audio';
    audio.innerHTML = '<input type="range" id="bc3-barra" min="0" max="1000" value="0" aria-label="Avance del audio"><div class="bc3-ct"><button class="bc3-vel" type="button" id="bc3-vel"></button>' +
      '<button class="bc3-sa" type="button" data-s="-15" aria-label="Regresar 15 segundos">' + salto(-1) + '</button><button class="bc3-play" type="button" id="bc3-play" aria-label="Escuchar">' + PLAY + '</button>' +
      '<button class="bc3-sa" type="button" data-s="15" aria-label="Adelantar 15 segundos">' + salto(1) + '</button><span class="bc3-tm" id="bc3-tiempo"></span></div>';
    document.body.appendChild(audio);
    document.body.classList.add('bc3-voz');
  }

  /* Mapa del libro: las partes y los capítulos que ya trae el índice, con lo leído y dónde va */
  var TITULOS = {}, NUMS = {};
  function partesDelMapa() {
    var de = {};
    Array.prototype.forEach.call(document.querySelectorAll('.mapa-parte'), function (p) {
      var o = p.querySelector('.mapa-ord'), n = p.querySelector('.mapa-nom');
      var g = { o: o ? limpio(o.textContent) : '', n: n ? limpio(n.textContent) : '' };
      Array.prototype.forEach.call(p.querySelectorAll('.mapa-cap'), function (c) { var m = /irA\('([^']+)'\)/.exec(c.getAttribute('onclick') || ''); if (m) de[m[1]] = g; });
    });
    if (!Object.keys(de).length) Array.prototype.forEach.call(document.querySelectorAll('.toc .toc-grid'), function (r) {
      var l = r.previousElementSibling; if (!l || !/toc-(sec|grupo-label)/.test(l.className)) return;
      var g = { o: '', n: limpio(l.textContent) };
      Array.prototype.forEach.call(r.querySelectorAll('.toc-btn'), function (c) { var m = /irA\('([^']+)'\)/.exec(c.getAttribute('onclick') || ''); if (m) de[m[1]] = g; });
    });
    var cuenta = {}; Object.keys(de).forEach(function (k) { var n = de[k].n; cuenta[n] = (cuenta[n] || 0) + 1; });
    Object.keys(de).forEach(function (k) { if (cuenta[de[k].n] < 2) delete de[k]; });
    return de;
  }
  function armarToc() {
    var panel = $('menu-panel');
    var h = '<h2>Mapa del libro</h2><p class="bc3-de" id="bc3-cuanto"></p><button type="button" class="bc3-aport" data-pag="portada"><img alt="" src="../' + esc(BC27.portada(SLUG, META.preview_imagen)) + '"><span>Volver a la portada</span></button><div class="bc3-ruta">';
    if (panel) {
      var visto = {}, de = partesDelMapa(), antes = null;
      Array.prototype.forEach.call(panel.querySelectorAll('.menu-item'), function (el) {
        var id = el.dataset.page; if (!id || id === 'portada' || visto[id]) return; visto[id] = 1;
        var t = el.querySelector('.menu-item-titulo'), g = de[id];
        TITULOS[id] = t ? limpio(t.textContent) : id; NUMS[id] = (/^cap(\d+)$/.exec(id) || [])[1] || '';
        if (!g && antes) h += '<hr class="bc3-corte">';
        if (g && g !== antes && g.n) h += '<h3 class="bc3-parte">' + (g.o ? '<small>' + esc(g.o) + '</small>' : '') + esc(g.n) + '</h3>';
        antes = g || null;
        h += '<button type="button" class="it" data-pag="' + esc(id) + '"><span class="n">' + (esc(NUMS[id]) || '<i></i>') + '</span><span>' + esc(TITULOS[id]) + '</span></button>';
      });
    }
    h += '</div><button type="button" class="cero" id="bc3-cero">Empezar el libro de cero</button>';
    toc.innerHTML = h;
  }
  function pintarToc() {
    var actual = paginaActualId(), n = 0, k = 0;
    Array.prototype.forEach.call(toc.querySelectorAll('button.it'), function (b) {
      var id = b.dataset.pag, r = typeof window.ratioDe === 'function' ? window.ratioDe(id) : 0, hecho = r >= 0.95;
      n++; if (hecho) k++;
      b.classList.toggle('hecho', hecho);
      if (hecho) b.setAttribute('aria-label', TITULOS[id] + ', leído'); else b.removeAttribute('aria-label');
      if (id === actual) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    $('bc3-cuanto').textContent = k ? 'Llevas ' + k + ' de ' + n : n + ' paradas';
  }
  function abrirToc(abrir) {
    toc.classList.toggle('abierto', !!abrir);
    $('bc3-btn-toc').setAttribute('aria-expanded', abrir ? 'true' : 'false');
    if (abrir) { var c = toc.querySelector('[aria-current="true"]') || toc.querySelector('button'); if (c) c.focus({ preventScroll: false }); }
  }

  /* ── Ideas guardadas ── */
  function leerIdeas() { try { var x = JSON.parse(lsGet(IDEAS_KEY)); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
  function misIdeas() { return leerIdeas().filter(function (i) { return i && i.q && !i.borrada && i.libro === LIBRO; }).sort(function (a, b) { return (+b.t || 0) - (+a.t || 0); }); }
  function pasoActual() { var p = paginaEl(), e = p && p.querySelector('.libro-header-paso'); return e ? limpio(e.textContent) : (TITULOS[paginaActualId()] || ''); }
  function guardarIdea(q, nota) {
    var xs = leerIdeas();
    xs.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), libro: LIBRO, titulo: TITULO, autor: AUTOR, q: q, n: nota || '', pag: pasoActual(), page: paginaActualId(), t: Date.now() });
    lsSet(IDEAS_KEY, JSON.stringify(xs));
    pintarGuardadas();
  }
  function pintarGuardadas() {
    var p = paginaEl(), g = p && p.querySelector('.b27-ideas'); if (!g) return;
    var xs = misIdeas().filter(function (x) { return x.page === paginaActualId(); });
    g.hidden = !xs.length;
    g.innerHTML = '<h2>Tus ideas de aquí</h2>' + xs.slice(0, 6).map(function (x) { return '<q>' + esc(x.q) + '</q>'; }).join('');
  }

  /* Subrayado: funciona aunque la frase cruce varias etiquetas del texto */
  function nodosTexto(root) {
    var out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentElement && n.parentElement.closest('.b27-ideas,script,style,svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  function marcarRango(range) {
    var root = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentNode;
    var nodos = nodosTexto(root).filter(function (n) { return range.intersectsNode(n); });
    nodos.forEach(function (n) {
      var ini = n === range.startContainer ? range.startOffset : 0, fin = n === range.endContainer ? range.endOffset : n.length;
      if (fin <= ini || !limpio(n.data.slice(ini, fin))) return;
      if (n.parentElement.closest('mark.bc3-mark')) return;
      var medio = n.splitText(ini); medio.splitText(fin - ini);
      var m = document.createElement('mark'); m.className = 'bc3-mark';
      medio.parentNode.insertBefore(m, medio); m.appendChild(medio);
    });
  }
  function marcarTexto(root, q) {
    var nodos = nodosTexto(root), txt = '', mapa = [], espacio = false;
    nodos.forEach(function (n) {
      for (var i = 0; i < n.data.length; i++) {
        var c = n.data[i];
        if (/\s/.test(c)) { if (espacio) continue; espacio = true; c = ' '; } else espacio = false;
        txt += c; mapa.push([n, i]);
      }
    });
    var i = txt.indexOf(q); if (i < 0) return false;
    var a = mapa[i], z = mapa[i + q.length - 1]; if (!a || !z) return false;
    var r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(z[0], z[1] + 1);
    marcarRango(r); return true;
  }
  function marcarGuardadas() {
    var p = paginaEl(), body = p && p.querySelector('.body'); if (!body) return;
    misIdeas().forEach(function (x) { if (!x.page || x.page === paginaActualId()) marcarTexto(body, x.q); });
  }

  /* Barra de selección: Guardar idea · Nota · Compartir */
  var sel = null, selT;
  function quitarSel(tambienNota) { var b = $('bc3-sel'); if (b) b.remove(); if (tambienNota) { var n = $('bc3-nota'); if (n) n.remove(); } }
  function posicion(el, rc, abajo) {
    var w = document.documentElement.clientWidth, x = Math.min(Math.max(rc.left + rc.width / 2, 170), w - 170);
    el.style.left = x + 'px';
    if (abajo) { el.classList.add('abajo'); el.style.top = Math.max(76, Math.min(rc.bottom + 12, window.innerHeight - 140)) + 'px'; }
    else el.style.top = Math.min(Math.max(rc.top - 10, 130), window.innerHeight - 20) + 'px';
  }
  function revisarSel() {
    if ($('bc3-nota')) return;
    var s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) { quitarSel(); sel = null; return; }
    var r = s.getRangeAt(0), p = paginaEl(), body = p && p.querySelector('.body');
    var nodo = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
    if (!body || !body.contains(nodo) || nodo.closest('.b27-ideas,.b27-sig,.nav-final')) { quitarSel(); return; }
    var q = limpio(s.toString()); if (q.length < 3 || q.length > 900) { quitarSel(); return; }
    sel = { q: q, range: r.cloneRange() };
    var rc = r.getBoundingClientRect(); quitarSel();
    var bar = document.createElement('div'); bar.className = 'bc3-sel'; bar.id = 'bc3-sel'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Acciones con la selección');
    bar.innerHTML = '<button type="button" data-acc="guardar">Guardar idea</button><button type="button" data-acc="nota">Nota</button><button type="button" data-acc="compartir">Compartir</button>';
    posicion(bar, rc, TACTIL.matches);
    bar.addEventListener('mousedown', function (e) { e.preventDefault(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-acc]'); if (!b || !sel) return;
      var actual = sel, acc = b.dataset.acc;
      if (acc === 'guardar') { marcarRango(actual.range); guardarIdea(actual.q, ''); limpiarSeleccion(); aviso('Idea guardada en Ideas.'); }
      else if (acc === 'compartir') { limpiarSeleccion(); copiar(citaCompartir(actual.q)); }
      else if (acc === 'nota') abrirNota(actual, rc);
    });
    document.body.appendChild(bar);
  }
  function limpiarSeleccion() { try { window.getSelection().removeAllRanges(); } catch (e) {} quitarSel(true); sel = null; }
  function abrirNota(actual, rc) {
    quitarSel();
    var nb = document.createElement('div'); nb.className = 'bc3-nota'; nb.id = 'bc3-nota'; nb.setAttribute('role', 'dialog'); nb.setAttribute('aria-label', 'Agregar una nota');
    nb.innerHTML = '<q>' + esc(actual.q.length > 90 ? actual.q.slice(0, 90) + '…' : actual.q) + '</q><label for="bc3-nota-t">Tu nota</label><textarea id="bc3-nota-t" placeholder="¿Qué te dice esta frase?"></textarea><div class="fila"><button type="button" class="cancelar" data-n="x">Cancelar</button><button type="button" class="ok" data-n="ok">Guardar nota</button></div>';
    var w = document.documentElement.clientWidth;
    nb.style.left = Math.min(Math.max(rc.left + rc.width / 2, 170), w - 170) + 'px';
    nb.style.top = Math.max(76, Math.min(rc.bottom + 12, window.innerHeight - 260)) + 'px';
    document.body.appendChild(nb);
    nb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-n]'); if (!b) return;
      if (b.dataset.n === 'ok') { marcarRango(actual.range); guardarIdea(actual.q, limpio($('bc3-nota-t').value)); aviso('Nota guardada en Ideas.'); }
      limpiarSeleccion();
    });
    nb.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); limpiarSeleccion(); } });
    $('bc3-nota-t').focus({ preventScroll: true });
  }
  document.addEventListener('selectionchange', function () { clearTimeout(selT); selT = setTimeout(revisarSel, 280); });

  /* ── Vestir cada página con el diseño 2027 (una sola vez, antes de mostrarla) ── */
  /* Rótulos internos del trabajo editorial: no se muestran */
  var INTERNOS = /^(prosa en voz del autor|bullets de impacto|dato clave o señal de alerta|ideas clave)$/i;
  var PROPIOS = { dios: 'Dios', 'jesús': 'Jesús', cristo: 'Cristo', god: 'God', judah: 'Judah', smith: 'Smith', 'espíritu santo': 'Espíritu Santo' };
  function gritado(t) { var l = t.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, ''); return l.length > 3 && l.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length / l.length > 0.8; }
  function enCalma(t) {
    if (!gritado(t)) return t;
    t = t.toLocaleLowerCase('es').replace(/(^[^a-záéíóúüñ]*|[.!?]\s+¿?|—\s*¿?)([a-záéíóúüñ])/g, function (m, a, b) { return a + b.toLocaleUpperCase('es'); });
    return t.replace(/dios|jesús|cristo|\bgod\b|judah|smith|espíritu santo/g, function (m) { return PROPIOS[m]; });
  }
  function rotulo(t) { return enCalma(limpio(t).replace(/^\d+\.\s*/, '').replace(/:$/, '')); }
  function nuevo(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function largo(el, n) { if (limpio(el.textContent).length > n) el.classList.add('lg27'); }
  function hojasDe(cont, out) {
    Array.prototype.slice.call(cont.children).forEach(function (e) {
      if (e.matches('.bc-canonical,.bc-canonical-slot,.bc-content-page,.ideas,.mapa-grupo')) hojasDe(e, out); else out.push(e);
    });
    return out;
  }
  function vestir(id) {
    var p = $(id), body = p && p.querySelector('.body'); if (!body || body.classList.contains('cu')) return;
    var hojas = hojasDe(body, []), cap = (/^cap(\d+)$/.exec(id) || [])[1], nav = p.querySelector('.nav-final');
    body.classList.add('cu');
    var ap = nuevo('section', 'bl ap'), sec = null, tipo = '', titulo = TITULOS[id] || '', conSub = false, h1 = nuevo('h1', 'h27');
    body.insertBefore(ap, body.firstChild);
    function abrir(t) { sec = nuevo('section', 'bl ' + t); tipo = t; body.appendChild(sec); return sec; }
    function bloque(t, el, sel, lbl) {
      var l = el.querySelector(lbl), x = el.querySelector(sel);
      abrir(t);
      if (l) { var r = rotulo(l.textContent); l.classList.add('fuera'); if (r && !INTERNOS.test(r)) sec.appendChild(nuevo('span', 'k27', r)); }
      sec.appendChild(el);
      if (x && t !== 'pa') { x.classList.add('tx27'); largo(x, 210); }
    }
    var pend = null;
    function cabeza() { if (pend) { sec.appendChild(pend); pend = null; } }
    hojas.forEach(function (e) {
      if (e === nav) return;
      if (e.matches('.filtro-header,.indice-hero')) {
        var ft = e.querySelector('.filtro-title');
        /* ¿Cómo está tu alma? conserva el nombre original del capítulo; su traducción abre el subtítulo */
        if (ft && cap && /^CAP[ÍI]TULO/.test(limpio(ft.textContent)) && SLUG === 'como-esta-tu-alma') titulo = enCalma(limpio(ft.textContent).split(' — ').slice(1).join(' — '));
        if (!titulo && ft) titulo = enCalma(limpio(ft.textContent));
        e.classList.add('fuera'); ap.appendChild(e); return;
      }
      if (e.matches('.subtitulo') && !conSub && !sec) { conSub = true; ap.appendChild(e); return; }
      if (e.matches('.eyebrow')) { var r = rotulo(e.textContent); e.classList.add('fuera'); ap.appendChild(e); pend = r && !INTERNOS.test(r) ? nuevo('h2', 'h27', r) : null; return; }
      if (e.matches('.tesis-block')) { pend = null; bloque('te', e, '.tesis-text', '.tesis-label'); return; }
      if (e.matches('.veredicto-card')) { pend = null; bloque('te', e, '.veredicto-text', '.veredicto-label'); return; }
      if (e.matches('.dato-card')) { bloque('da', e, '.dato-text', '.dato-label'); return; }
      if (e.matches('.alerta-card')) { bloque('re', e, '.alerta-text', '.alerta-label'); return; }
      if (e.matches('.accion-card')) { bloque('pa', e, '.accion-text', '.accion-label'); return; }
      if (e.matches('.idea')) { if (tipo !== 'id' || pend) { abrir('id'); cabeza(); } sec.appendChild(e); return; }
      if (e.matches('h2,h3,.sec-titulo,.mapa-label')) e.classList.add('h27');
      if (e.matches('.mapa-label')) { e.textContent = enCalma(e.textContent); if (tipo !== 'id') abrir('id'); sec.appendChild(e); return; }
      if (tipo !== 'pr') abrir('pr');
      cabeza(); sec.appendChild(e);
    });
    /* Títulos en mayúsculas sostenidas → letra normal (las mismas palabras) */
    nodosTexto(body).forEach(function (n) {
      var q = n.parentElement;
      if (q.closest('.fuera')) return;
      n.data = n.data.replace(/^(\s*(?:\d+\.\s*)?)([^a-záéíóúüñ—]{6,}?)(?= — )/, function (m, a, b) { return a + enCalma(b); }).replace(/( — )([^a-záéíóúüñ]{10,})$/, function (m, a, b) { return a + enCalma(b); });
      if (!gritado(n.data)) return;
      if (n.data.replace(/[^A-ZÁÉÍÓÚÜÑ]/g, '').length > 14 || q.closest('strong,b,h2,h3,.sec-titulo,.eval-titulo,.eval-score,.dia-t,.mapa-titulo,.toc-titulo,.toc-grupo,.toc-grupo-label,.com-dim,.com-score,.eval-caps,.campo-l,.veredicto-badge,.mapa-label')) n.data = enCalma(n.data);
    });
    /* Apertura */
    h1.textContent = titulo; if (titulo.length > 46) h1.classList.add('lg27');
    ap.insertBefore(h1, ap.firstChild);
    var arte = cap && BC27.apertura(SLUG);
    if (cap) {
      var num = nuevo('span', 'num27' + (cap.length > 1 ? ' dos' : ''), cap); num.setAttribute('aria-label', 'Capítulo ' + cap);
      ap.insertBefore(num, h1);
      if (arte) { ap.classList.add(arte.pos); if (SLUG === 'jesus-es') ap.classList.add('cuadro'); ap.insertAdjacentHTML('beforeend', arte.svg); }
    } else ap.classList.add('sola');
    /* Práctica: comprometerse hoy */
    var pa = body.querySelector('.accion-text');
    if (pa && cap) {
      var c = null; try { c = JSON.parse(lsGet(COMP_KEY)); } catch (e) {}
      var ok = !!(c && c.fecha === hoyISO() && c.libro === LIBRO && c.pag === id), b = nuevo('button', 'b27-comp');
      b.type = 'button';
      var pinta = function () { b.setAttribute('aria-pressed', ok); b.textContent = ok ? 'Comprometido hoy ✓' : 'Me comprometo hoy'; };
      pinta();
      b.onclick = function () {
        ok = !ok; pinta();
        if (ok) { lsSet(COMP_KEY, JSON.stringify({ fecha: hoyISO(), libro: LIBRO, pag: id })); aviso('Anotado. Que sea un buen paso hoy.'); }
        else { try { localStorage.removeItem(COMP_KEY); } catch (e) {} }
      };
      pa.closest('.bl').appendChild(b);
    }
    /* Tus ideas y lo que sigue */
    var cont = body.parentNode, gu = nuevo('section', 'b27-ideas'); gu.hidden = true; cont.appendChild(gu);
    var pags = window.PAGINAS || [], sig = pags[pags.indexOf(id) + 1], sn = nuevo('section', 'b27-sig'), bt = nuevo('button', '', sig ? 'Seguir leyendo' : 'Terminar el libro'); bt.type = 'button';
    var ns = sig && NUMS[sig];
    sn.appendChild(nuevo('span', 'k27', !sig ? 'Llegaste al final' : ns ? 'Siguiente capítulo' : 'Sigue'));
    if (ns) sn.appendChild(nuevo('span', 'num27' + (ns.length > 1 ? ' dos' : ''), ns));
    sn.appendChild(nuevo('h2', '', sig ? TITULOS[sig] || '' : TITULO)); sn.appendChild(bt); cont.appendChild(sn);
    bt.onclick = function () {
      if (sig) { window.irA(sig); return; }
      var fin = nav && (nav.querySelector('.btn-siguiente') || nav.querySelector('button:last-child')); if (fin) fin.click();
    };
  }
  function vestirPortada() {
    var p = $('portada'); if (!p || p.querySelector('.b27-port')) return;
    var d = nuevo('div', 'b27-port'), sigue = typeof window.hayAvance === 'function' && window.hayAvance();
    d.innerHTML = '<button class="bc3-atras" type="button">' + ICO_ATRAS + 'Biblioteca</button><img alt="Portada de ' + esc(TITULO) + '" src="../' + esc(BC27.portada(SLUG, META.preview_imagen)) + '"><div><h1>' + esc(TITULO) + '</h1>' + (META.subtitulo ? '<p>' + esc(META.subtitulo) + '</p>' : '') + '<p>' + esc(AUTOR) + '</p><button class="ir" type="button">' + (sigue ? 'Seguir leyendo' : 'Empezar a leer') + '</button></div>';
    d.querySelector('.bc3-atras').onclick = function () { $('bc3-atras').click(); };
    d.querySelector('.ir').onclick = entrar;
    p.insertBefore(d, p.firstChild);
  }
  function entrar() {
    if (typeof window.hayAvance === 'function' && window.hayAvance() && typeof window.continuar === 'function') window.continuar();
    else window.irA((window.PAGINAS || [])[1]);
  }

  /* ── Línea de avance del libro ── */
  var progT;
  /* La línea de arriba muestra cuánto va de este capítulo */
  function pintarPagina() { var p = paginaEl(), m = p ? p.scrollHeight - p.clientHeight : 0; $('bc3-prog').style.width = (m > 0 ? Math.min(100, 100 * p.scrollTop / m) : 0) + '%'; }
  function pintarAvance() { pintarPagina(); }
  document.addEventListener('scroll', function (e) {
    if (!e.target.classList || !e.target.classList.contains('pagina')) return;
    if (!$('bc3-nota')) quitarSel();
    pintarPagina(); clearTimeout(progT); progT = setTimeout(function () { pintarAvance(); pintarToc(); }, 250);
  }, true);

  /* ── Audio con la voz del dispositivo ── */
  var voz = { on: false, i: 0, ps: [], vel: 1, voice: null, token: 0, total: 0, t0: 0, reloj: null };
  var velGuardada = parseFloat(lsGet(VEL_KEY)); if (VELS.indexOf(velGuardada) > -1) voz.vel = velGuardada;
  function velTxt(v) { return v.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 2 }); }
  var LATINAS = ['es-co', 'es-419', 'es-us', 'es-mx', 'es-ar', 'es-cl', 'es-pe', 'es-ec', 'es-ve', 'es-uy', 'es-py', 'es-bo', 'es-cr', 'es-pa', 'es-do', 'es-gt', 'es-hn', 'es-ni', 'es-sv', 'es-pr', 'es-cu'];
  function elegirVoz() {
    if (!HAY_VOZ) return;
    var vs = speechSynthesis.getVoices() || [], norm = function (v) { return String(v.lang || '').replace('_', '-').toLowerCase(); };
    /* Acento latino primero (Colombia, Latinoamérica, EE. UU., México y otros países);
       la voz de España solo si el dispositivo no tiene ninguna otra en español. */
    voz.voice = LATINAS.reduce(function (hallada, l) { return hallada || vs.filter(function (v) { return norm(v) === l; })[0] || null; }, null) ||
      vs.filter(function (v) { return /^es-/.test(norm(v)) && norm(v) !== 'es-es'; })[0] ||
      vs.filter(function (v) { return /^es\b/.test(norm(v)); })[0] || null;
  }
  if (HAY_VOZ) { elegirVoz(); if ('onvoiceschanged' in speechSynthesis) speechSynthesis.addEventListener('voiceschanged', elegirVoz); }
  var SEL_PARRAFOS = 'h1,h2,h3,p,li,.subtitulo,.tesis-text,.idea-text,.accion-text,.alerta-text,.dato-text,.veredicto-text,.problema,.credito,.basado,.author-bio,.pull,.campo,.eval-titulo,.eval-text,.com-item,.dia-card,.mapa-parte';
  /* Frases de la página: cada una guarda su lugar en el texto (sin tocar el texto) y cuánto dura leerla */
  function frases() {
    var p = paginaEl(), body = p && p.querySelector('.cu'), out = [], tomados = [], total = 0; if (!body) return out;
    Array.prototype.forEach.call(body.querySelectorAll(SEL_PARRAFOS), function (el) {
      if (el.closest('.fuera,.toc,button,svg,[aria-hidden="true"]')) return;
      if (tomados.some(function (t) { return t.contains(el); })) return;
      if (el.matches('div') && el.querySelector('p')) return;
      tomados.push(el);
      var nodos = nodosTexto(el).filter(function (n) { return !n.parentElement.closest('.fuera,.sv-l,.com-leyenda'); }), txt = '', ini = [];
      nodos.forEach(function (n) { ini.push(txt.length); txt += n.data; });
      function punto(k, fin) { for (var i = nodos.length - 1; i >= 0; i--) if (fin ? ini[i] < k : ini[i] <= k) return [nodos[i], k - ini[i]]; return [nodos[0], 0]; }
      var partes = [], pos = 0;
      (txt.match(/[^.!?…]+[.!?…]+[»”")\]]*\s*|[^.!?…]+$|[.!?…]+\s*/g) || []).forEach(function (t) {
        var u = partes[partes.length - 1];
        if (u && (/(^|\s)[A-ZÁÉÍÓÚÑ]\.\s*$/.test(u) || (/\d\.$/.test(u) && /^\d/.test(t)) || !/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/.test(t))) partes[partes.length - 1] += t; else partes.push(t);
      });
      partes.forEach(function (t) {
        var a = pos + (t.length - t.replace(/^\s+/, '').length), z = pos + t.replace(/\s+$/, '').length; pos += t.length;
        var x = limpio(t); if (x.length < 2 || z <= a) return;
        var r = document.createRange(), A = punto(a), Z = punto(z, true); r.setStart(A[0], A[1]); r.setEnd(Z[0], Z[1]);
        var d = Math.max(1, x.split(' ').length / 2.6);
        out.push({ el: el, t: x, r: r, a: total, d: d }); total += d;
      });
    });
    voz.total = total; return out;
  }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function ahora() { var f = voz.ps[voz.i]; return f ? f.a + (voz.on ? Math.min(f.d, (Date.now() - voz.t0) / 1000 * voz.vel) : 0) : 0; }
  function pintarAudio() {
    if (!HAY_VOZ) return;
    var t = ahora(), T = voz.total || 1, b = $('bc3-barra'), play = $('bc3-play');
    b.value = 1000 * t / T; b.style.setProperty('--p', 100 * t / T + '%'); b.setAttribute('aria-valuetext', 'Faltan ' + fmt((voz.total - t) / voz.vel));
    $('bc3-tiempo').textContent = '−' + fmt((voz.total - t) / voz.vel);
    $('bc3-vel').textContent = String(voz.vel).replace('.', ',') + '×'; $('bc3-vel').setAttribute('aria-label', 'Velocidad ' + String(voz.vel).replace('.', ',') + ', cambiar');
    if (play.dataset.on !== String(voz.on)) { play.dataset.on = voz.on; play.innerHTML = voz.on ? PAUSA : PLAY; play.setAttribute('aria-label', voz.on ? 'Pausar' : 'Escuchar'); }
  }
  var RESALTA = window.CSS && CSS.highlights && typeof window.Highlight === 'function';
  function resaltar(f, seguir) {
    if (RESALTA) CSS.highlights.delete('bc27-voz');
    Array.prototype.forEach.call(document.querySelectorAll('.bc3-leyendo'), function (x) { x.classList.remove('bc3-leyendo'); });
    if (!f) return;
    if (RESALTA) CSS.highlights.set('bc27-voz', new window.Highlight(f.r)); else f.el.classList.add('bc3-leyendo');
    if (!seguir) return;
    var p = paginaEl(), r = f.r.getBoundingClientRect(), pr = p.getBoundingClientRect();
    if (r.top < pr.top + 30 || r.bottom > pr.bottom - 50) p.scrollBy({ top: r.top - pr.top - pr.height * 0.35, behavior: REDUCIDO.matches ? 'auto' : 'smooth' });
  }
  function callar() { voz.token++; clearInterval(voz.reloj); try { speechSynthesis.cancel(); } catch (e) {} }
  function hablar(i, seguir) {
    callar();
    if (i >= voz.ps.length) { voz.on = false; voz.i = 0; resaltar(null); pintarAudio(); return; }
    var token = voz.token, f = voz.ps[i];
    voz.i = i; voz.on = true; voz.t0 = Date.now(); resaltar(f, seguir !== false); pintarAudio();
    voz.reloj = setInterval(pintarAudio, 250);
    var u = new SpeechSynthesisUtterance(f.t);
    u.lang = voz.voice ? String(voz.voice.lang).replace('_', '-') : 'es-US'; if (voz.voice) u.voice = voz.voice; u.rate = voz.vel;
    u.onend = function () { if (token === voz.token && voz.on) hablar(i + 1); };
    u.onerror = function (e) {
      if (token !== voz.token || e.error === 'interrupted' || e.error === 'canceled') return;
      pararVoz(); aviso('No pudimos usar la voz de este dispositivo.');
    };
    voz.u = u; speechSynthesis.speak(u);
  }
  function pararVoz() { if (!HAY_VOZ) return; callar(); voz.on = false; pintarAudio(); }
  function mover(t, paso) {
    t = Math.max(0, Math.min(voz.total - 0.1, t));
    var i = 0; while (i < voz.ps.length - 1 && t >= voz.ps[i].a + voz.ps[i].d) i++;
    if (paso && i === voz.i) i = Math.max(0, Math.min(voz.ps.length - 1, i + paso));
    if (voz.on) hablar(i); else { voz.i = i; resaltar(voz.ps[i], true); pintarAudio(); }
  }
  function fraseEn(x, y) {
    var c = document.caretPositionFromPoint ? document.caretPositionFromPoint(x, y) : null, n = c && c.offsetNode, o = c && c.offset;
    if (!c && document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(x, y); if (r) { n = r.startContainer; o = r.startOffset; } }
    if (!n) return -1;
    for (var i = 0; i < voz.ps.length; i++) { try { if (voz.ps[i].r.isPointInRange(n, Math.min(o, n.length || 0))) return i; } catch (e) {} }
    return -1;
  }
  if (HAY_VOZ) {
    $('bc3-play').onclick = function () { if (voz.on) pararVoz(); else if (voz.ps.length) hablar(voz.i); else aviso('Esta página no tiene texto para escuchar.'); };
    $('bc3-vel').onclick = function () { voz.vel = VELS[(VELS.indexOf(voz.vel) + 1) % VELS.length]; lsSet(VEL_KEY, String(voz.vel)); if (voz.on) hablar(voz.i, false); else pintarAudio(); };
    Array.prototype.forEach.call(document.querySelectorAll('.bc3-sa'), function (b) { b.onclick = function () { if (voz.ps.length) mover(ahora() + (+b.dataset.s), Math.sign(+b.dataset.s)); }; });
    var barra = $('bc3-barra');
    barra.addEventListener('input', function () { clearInterval(voz.reloj); barra.style.setProperty('--p', barra.value / 10 + '%'); });
    barra.addEventListener('change', function () { if (voz.ps.length) mover(barra.value / 1000 * voz.total); });
    /* Tocar una frase: la voz arranca ahí */
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.cu') || e.target.closest('button,a,.toc')) return;
      var s = window.getSelection(); if ((s && !s.isCollapsed) || $('bc3-nota')) return;
      var i = fraseEn(e.clientX, e.clientY); if (i > -1) hablar(i, false);
    });
    window.addEventListener('pagehide', pararVoz);
  }

  /* ── Controles de la barra ── */
  var NOMBRES_TAM = ['pequeño', 'mediano', 'grande'];
  function pintarControles() {
    $('bc3-tema').innerHTML = oscuro() ? SOL : LUNA;
    $('bc27-barra').content = paginaActualId() === 'portada' ? COLOR : oscuro() ? '#1B2145' : '#F2EDE4';
    $('bc3-tema').setAttribute('aria-label', oscuro() ? 'Cambiar a tema Día' : 'Cambiar a tema Noche');
    var f = Math.min(+window.fuenteIdx || 0, 2);
    document.body.classList.toggle('t1', f === 1); document.body.classList.toggle('t2', f === 2);
    $('bc3-aa').setAttribute('aria-label', 'Tamaño de letra: ' + NOMBRES_TAM[f] + '. Cambiar');
  }
  $('bc3-aa').onclick = function () {
    var f = +window.fuenteIdx || 0, n = f >= 2 ? 0 : f + 1;
    window.fuenteIdx = n;
    if (typeof window.aplicarFuente === 'function') window.aplicarFuente();
    lsSet('bookclub-fuente', String(n));
    pintarControles(); aviso('Letra ' + NOMBRES_TAM[n] + '.');
  };
  $('bc3-tema').onclick = function () {
    if (typeof window.toggleDark === 'function') window.toggleDark();
    else { document.body.classList.toggle('dark'); lsSet('bookclub-theme', oscuro() ? 'dark' : 'light'); }
    pintarControles();
  };
  $('bc3-atras').onclick = function () {
    pararVoz();
    try { if (typeof window.guardarProg === 'function') { window.sucio = true; window.guardarProg(); } } catch (e) {}
    var ir = function () { window.location.assign('../biblioteca/'); };
    var s = window.BookclubSync;
    if (s && typeof s.flush === 'function') Promise.race([s.flush(), new Promise(function (r) { setTimeout(r, 1500); })]).then(ir, ir); else ir();
  };
  $('bc3-btn-toc').onclick = function () { abrirToc(!toc.classList.contains('abierto')); };
  toc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pag]'); if (b) { abrirToc(false); window.irA(b.dataset.pag); return; }
    var z = e.target.closest('#bc3-cero');
    if (z && typeof window.reiniciarAvance === 'function') {
      if (z.dataset.seguro !== '1') { z.dataset.seguro = '1'; z.textContent = '¿Borrar tu avance? Toca otra vez'; setTimeout(function () { z.dataset.seguro = ''; z.textContent = 'Empezar el libro de cero'; }, 4000); return; }
      window.reiniciarAvance(); window.reiniciarAvance();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (toc.classList.contains('abierto')) { abrirToc(false); $('bc3-btn-toc').focus(); }
    quitarSel(true);
  });
  DESKTOP.addEventListener('change', function () { abrirToc(false); });

  /* ── Al cambiar de página ── */
  function despuesDePagina() {
    quitarSel(true);
    if (paginaActualId() === 'portada') vestirPortada(); else vestir(paginaActualId());
    pintarToc(); pintarGuardadas(); pintarAvance(); pintarControles(); marcarGuardadas();
    voz.i = 0; resaltar(null); voz.ps = HAY_VOZ && paginaActualId() !== 'portada' ? frases() : [];
    if (HAY_VOZ) pintarAudio();
  }
  var irOriginal = window.irA;
  window.irA = function (id) {
    pararVoz(); voz.i = 0; if (id && id !== 'portada') vestir(id);
    var r = irOriginal.apply(this, arguments);
    despuesDePagina();
    return r;
  };
  window.addEventListener('storage', function (e) { if (e.key === IDEAS_KEY) { pintarGuardadas(); marcarGuardadas(); } });
  window.addEventListener('bookclub-sync-ready', function () { pintarGuardadas(); marcarGuardadas(); pintarAvance(); pintarToc(); });

  armarToc();
  despuesDePagina();
  /* Desde la biblioteca se entra directo a la página donde iba */
  if (location.hash === '#leer') { try { history.replaceState(null, '', location.pathname); } catch (e) {} if (paginaActualId() === 'portada') entrar(); }
})();
