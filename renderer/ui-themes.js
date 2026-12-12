(function () {
  var VALID = { classic: 1, shadow: 1, hero: 1, sidebar: 1, workbench: 1, dashboard: 1 };
  var SHADED = { shadow: 1, hero: 1, sidebar: 1, workbench: 1, dashboard: 1 };
  var state = { ui: 'classic', light: true, dark: false, ready: false };

  function readLocal() {
    try {
      return { ui: localStorage.getItem('ncl.uiTheme'), light: localStorage.getItem('ncl.uiLight'), dark: localStorage.getItem('ncl.uiDark') };
    } catch (e) {
      return { ui: null, light: null, dark: null };
    }
  }

  function writeLocal(ui, light, dark) {
    try {
      localStorage.setItem('ncl.uiTheme', ui);
      localStorage.setItem('ncl.uiLight', light ? '1' : '0');
      localStorage.setItem('ncl.uiDark', dark ? '1' : '0');
    } catch (e) {}
  }

  function applyUI(ui) {
    var v = VALID[ui] ? ui : 'classic';
    state.ui = v;
    document.body.setAttribute('data-ui', v);
    document.body.classList.toggle('ui-shaded', !!SHADED[v]);
    document.querySelectorAll('.ui-theme-opt').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-ui') === v);
    });
  }

  function applyLight(on) {
    state.light = !!on;
    document.body.classList.toggle('ui-light-on', state.light);
    var t = document.getElementById('ui-light-toggle');
    if (t && t.checked !== state.light) t.checked = state.light;
    var s = document.getElementById('ui-light-state');
    if (s) s.textContent = state.light ? '已开启' : '已关闭';
  }

  function applyDark(on) {
    state.dark = !!on;
    document.body.classList.toggle('ui-dark', state.dark);
    var t = document.getElementById('ui-dark-toggle');
    if (t && t.checked !== state.dark) t.checked = state.dark;
    var s = document.getElementById('ui-dark-state');
    if (s) s.textContent = state.dark ? '黑色' : '白色';
  }

  function persist() {
    writeLocal(state.ui, state.light, state.dark);
    if (window.cube && window.cube.invoke) {
      window.cube.invoke('settings:save', { global: { uiTheme: state.ui, uiLight: state.light, uiDark: state.dark } }).catch(function () {});
    }
  }

  function hydrateFromServer() {
    if (!window.cube || !window.cube.invoke) return;
    window.cube.invoke('launcher:getState').then(function (r) {
      if (state.ready) return;
      var g = r && r.settings && r.settings.global;
      if (!g) return;
      var lu = readLocal();
      if (g.uiTheme && VALID[g.uiTheme] && !lu.ui) applyUI(g.uiTheme);
      if (typeof g.uiLight === 'boolean' && lu.light === null) applyLight(g.uiLight);
      if (typeof g.uiDark === 'boolean' && lu.dark === null) applyDark(g.uiDark);
      state.ready = true;
    }).catch(function () { state.ready = true; });
  }

  function bindSwitcher() {
    document.querySelectorAll('.ui-theme-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        applyUI(b.getAttribute('data-ui'));
        persist();
      });
    });
    var t = document.getElementById('ui-light-toggle');
    if (t) t.addEventListener('change', function () {
      applyLight(t.checked);
      persist();
    });
    var d = document.getElementById('ui-dark-toggle');
    if (d) d.addEventListener('change', function () {
      applyDark(d.checked);
      persist();
    });
  }

  function bindLight() {
    var light = document.getElementById('ui-cursor-light');
    if (!light) return;
    var mx = -2000, my = -2000, x = -2000, y = -2000, raf = 0, active = false;
    function frame() {
      x += (mx - x) * 0.22;
      y += (my - y) * 0.22;
      light.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (Math.abs(mx - x) > 0.5 || Math.abs(my - y) > 0.5) raf = requestAnimationFrame(frame);
      else raf = 0;
    }
    function move(e) {
      mx = e.clientX; my = e.clientY;
      if (!active) { active = true; x = mx; y = my; light.style.opacity = ''; }
      if (!raf) raf = requestAnimationFrame(frame);
    }
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', function () {
      mx = -2000; my = -2000; x = -2000; y = -2000; active = false;
      light.style.opacity = '0';
      if (!raf) raf = requestAnimationFrame(frame);
    });
  }

  function init() {
    var lu = readLocal();
    if (lu.ui && VALID[lu.ui]) applyUI(lu.ui);
    else applyUI('classic');
    applyLight(lu.light !== '0');
    applyDark(lu.dark === '1');
    bindSwitcher();
    bindLight();
    hydrateFromServer();
  }

  window.NCLThemes = { applyUI: applyUI, applyLight: applyLight, applyDark: applyDark, persist: persist, state: state };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
