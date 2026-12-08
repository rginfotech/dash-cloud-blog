/* Floating "Dash AI Assistant" and WhatsApp buttons, matching dashcloud.in.
 * Answers come from engine.js (copied from the main site at build time, loaded on the first question).
 * Leads go to the main site's /api/submit-lead. */
(function () {
  if (window.__dashAiWidget) return;
  window.__dashAiWidget = true;

  var SITE = 'https://dashcloud.in';
  var ON_MAIN = location.hostname === 'dashcloud.in' || location.hostname === 'www.dashcloud.in';
  var SCRIPT = document.currentScript && document.currentScript.src;
  var ENGINE = SCRIPT ? SCRIPT.replace(/widget\.js(\?.*)?$/, 'engine.js$1') : '/blog/dash-ai/engine.js';
  var WA = 'https://wa.me/919828686605';
  var GRAD = 'linear-gradient(135deg, #1a5fe0, #5749bb)';
  var STARTERS = ['What products do you offer?', 'How much does it cost?', 'Is there a free trial?', 'What AI solutions do you offer?', 'Talk to the team'];
  var ENTITY_SLUG = { dashecom: 'dash-ecom', dashhr: 'dash-hr', dashems: 'dash-ems', dasherp: 'dash-erp', dashinventory: 'dash-inventory' };

  var ICON = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c.5 3.6 1.9 5 5.5 5.5C13.9 9 12.5 10.4 12 14c-.5-3.6-1.9-5-5.5-5.5C10.1 8 11.5 6.6 12 3Z"/><path d="M18 14c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(-45deg)"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>'
  };

  var CSS = '\
.dai-fab{position:fixed;right:20px;z-index:60;display:grid;place-items:center;width:56px;height:56px;border-radius:999px;color:#fff;border:0;cursor:pointer;text-decoration:none;transition:transform .2s,box-shadow .2s;-webkit-tap-highlight-color:transparent}\
.dai-fab:hover{transform:scale(1.05)}.dai-fab:active{transform:scale(.95)}\
.dai-fab:focus-visible{outline:2px solid #1a5fe0;outline-offset:2px}\
.dai-ai{bottom:calc(max(1.25rem, env(safe-area-inset-bottom)) + 4.25rem);background:' + GRAD + ';box-shadow:0 8px 24px -4px rgba(26,95,224,.6)}\
.dai-ai:hover{box-shadow:0 12px 28px -4px rgba(26,95,224,.7)}\
.dai-ai svg{width:28px;height:28px}.dai-ai.dai-open svg{width:24px;height:24px}\
.dai-wa{bottom:max(1.25rem, env(safe-area-inset-bottom));background:#25D366;box-shadow:0 8px 24px -4px rgba(37,211,102,.7)}\
.dai-wa:hover{background:#20bd5a;box-shadow:0 12px 28px -4px rgba(37,211,102,.75)}\
.dai-wa svg{width:32px;height:32px}\
.dai-dot{position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:999px;background:#0aa864;animation:daiPulse 2.2s infinite}\
.dai-rel{position:relative;display:grid}\
@keyframes daiPulse{0%{box-shadow:0 0 0 0 rgba(10,168,100,.55)}70%{box-shadow:0 0 0 8px rgba(10,168,100,0)}to{box-shadow:0 0 0 0 rgba(10,168,100,0)}}\
@keyframes daiTyping{0%,60%,to{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}\
.dai-panel{position:fixed;left:16px;right:16px;bottom:9.5rem;z-index:60;display:flex;flex-direction:column;max-height:70svh;overflow:hidden;border-radius:16px;border:1px solid rgba(12,26,43,.1);background:#fff;box-shadow:0 24px 70px -20px rgba(12,26,43,.35);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0c1a2b;text-align:left}\
.dai-panel[hidden],.dai-panel [hidden]{display:none!important}\
.dai-panel *{box-sizing:border-box}\
.dai-head{display:flex;align-items:center;gap:12px;padding:14px 16px;color:#fff;background:' + GRAD + '}\
.dai-badge{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;border-radius:12px;background:rgba(255,255,255,.15)}.dai-badge svg{width:20px;height:20px}\
.dai-title{margin:0;font-size:13.5px;font-weight:700;line-height:1.2}\
.dai-sub{margin:0;display:flex;align-items:center;gap:6px;font-size:11px;color:rgba(255,255,255,.8)}.dai-sub i{width:6px;height:6px;border-radius:999px;background:#3ddc97}\
.dai-x{margin-left:auto;display:grid;place-items:center;width:32px;height:32px;border:0;border-radius:8px;background:none;color:rgba(255,255,255,.8);cursor:pointer}.dai-x:hover{background:rgba(255,255,255,.1);color:#fff}.dai-x svg{width:16px;height:16px}\
.dai-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px}\
.dai-row{display:flex}.dai-row.dai-me{justify-content:flex-end}\
.dai-msg{max-width:90%;border-radius:16px;padding:10px 16px;font-size:13.5px;line-height:1.6;overflow-wrap:anywhere}\
.dai-bot .dai-msg{border:1px solid rgba(12,26,43,.06);border-bottom-left-radius:4px;background:#f7fafd}\
.dai-me .dai-msg{max-width:85%;color:#fff;font-weight:500;border-bottom-right-radius:4px;background:' + GRAD + '}\
.dai-msg p{margin:0;white-space:pre-line}\
.dai-links{margin-top:8px!important;display:flex;flex-wrap:wrap;gap:4px 12px;white-space:normal!important}\
.dai-links a{font-size:12.5px;font-weight:600;color:#1a5fe0;text-decoration:none}.dai-links a:hover{text-decoration:underline}\
.dai-typing{display:flex;gap:6px;align-self:flex-start;padding:12px 16px;border-radius:16px;border-bottom-left-radius:4px;background:#f7fafd;color:#8a97a8}\
.dai-typing span{width:6px;height:6px;border-radius:999px;background:currentColor;animation:daiTyping 1.2s ease-in-out infinite}\
.dai-chips{display:flex;flex-wrap:wrap;gap:6px}\
.dai-chip{border:1px solid rgba(12,26,43,.1);border-radius:999px;background:#fff;padding:6px 12px;font:500 11.5px/1.3 inherit;color:#34465c;cursor:pointer;text-align:left}\
.dai-chip::first-letter{text-transform:uppercase}.dai-chip:hover{border-color:rgba(26,95,224,.4);color:#1a5fe0}\
.dai-form{display:flex;align-items:center;gap:8px;padding:12px;border-top:1px solid rgba(12,26,43,.07);margin:0}\
.dai-input{min-width:0;flex:1;border:1px solid rgba(12,26,43,.1);border-radius:999px;background:#f7fafd;padding:10px 16px;font:13.5px inherit;color:#0c1a2b;outline:none}\
.dai-input:focus{border-color:rgba(26,95,224,.5)}\
.dai-send{display:grid;place-items:center;width:40px;height:40px;flex-shrink:0;border:0;border-radius:999px;color:#fff;background:' + GRAD + ';cursor:pointer}.dai-send:disabled{opacity:.4;cursor:default}.dai-send svg{width:16px;height:16px}\
.dai-lead{display:flex;flex-direction:column;gap:8px;border:1px solid rgba(26,95,224,.2);border-radius:16px;border-bottom-left-radius:4px;background:rgba(26,95,224,.05);padding:12px;margin:0}\
.dai-lead input,.dai-lead select,.dai-lead textarea{width:100%;border:1px solid rgba(12,26,43,.1);border-radius:8px;background:#fff;padding:8px 12px;font:13px inherit;color:#0c1a2b;outline:none}\
.dai-lead input:focus,.dai-lead select:focus,.dai-lead textarea:focus{border-color:rgba(26,95,224,.5)}\
.dai-lead .dai-bad{border-color:#ef4444!important}\
.dai-lead button{width:100%;border:0;border-radius:8px;padding:8px;font:600 13px inherit;color:#fff;background:' + GRAD + ';cursor:pointer}.dai-lead button:disabled{opacity:.6}\
.dai-err{margin:0;font-size:12px;color:#dc2626}.dai-note{margin:0;font-size:11px;color:#8a97a8}\
.dai-hp{position:absolute;left:-9999px;width:0;height:0;opacity:0}\
.dai-done{max-width:90%;border:1px solid rgba(10,168,100,.25);border-radius:16px;border-bottom-left-radius:4px;background:rgba(10,168,100,.08);padding:12px 16px;font-size:13.5px}.dai-done b{color:#0a8f56}\
@media (min-width:640px){.dai-fab{right:24px;width:64px;height:64px}.dai-ai svg{width:32px;height:32px}.dai-wa svg{width:36px;height:36px}\
.dai-panel{left:auto;right:24px;width:380px;bottom:calc(max(1.25rem, env(safe-area-inset-bottom)) + 9rem)}}\
@media print{.dai-fab,.dai-panel{display:none!important}}';

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bold(s) { return esc(s).split('**').map(function (p, i) { return i % 2 ? '<strong>' + p + '</strong>' : p; }).join(''); }
  function abs(href) { return /^(https?:|mailto:|tel:)/.test(href) ? href : (ON_MAIN ? href : SITE + href); }

  var engine = null;
  function loadEngine() {
    if (engine) return engine;
    engine = new Promise(function (resolve, reject) {
      if (window.DashAiEngine) return resolve(window.DashAiEngine);
      var s = el('script', { src: ENGINE, async: '' });
      s.onload = function () { window.DashAiEngine ? resolve(window.DashAiEngine) : reject(new Error('engine missing')); };
      s.onerror = function () { engine = null; reject(new Error('engine failed to load')); };
      document.head.appendChild(s);
    });
    return engine;
  }

  function phoneError(v) {
    var t = v.trim();
    if (!t) return 'Enter your phone number.';
    if (!/^\+?[\d\s().-]+$/.test(t)) return 'Use digits only, with an optional + and country code.';
    var n = t.replace(/\D/g, '').length;
    return n < 7 || n > 15 ? 'Enter a valid phone number (7 to 15 digits).' : '';
  }

  function init() {
    document.head.appendChild(el('style', {}, CSS));

    var wa = el('a', { href: WA, target: '_blank', rel: 'noopener noreferrer', class: 'dai-fab dai-wa', 'aria-label': 'Chat on WhatsApp at +91-982-868-6605' }, ICON.wa);
    var fab = el('button', { type: 'button', class: 'dai-fab dai-ai', 'aria-label': 'Open Dash AI Assistant', 'aria-expanded': 'false' });
    var closedIcon = '<span class="dai-rel">' + ICON.spark + '<span class="dai-dot"></span></span>';
    fab.innerHTML = closedIcon;
    document.body.appendChild(fab);
    document.body.appendChild(wa);

    var panel = null, log, input, send, chipsBox, busy = false, ctx = { misses: 0 }, lastChips = STARTERS;

    function scroll() { log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); }
    function showChips(chips) {
      lastChips = chips || [];
      chipsBox.innerHTML = '';
      lastChips.forEach(function (c) {
        var b = el('button', { type: 'button', class: 'dai-chip' });
        b.textContent = c;
        b.onclick = function () { ask(c); };
        chipsBox.appendChild(b);
      });
      log.appendChild(chipsBox);
    }
    function addBot(text, links) {
      var row = el('div', { class: 'dai-row dai-bot' });
      var msg = el('div', { class: 'dai-msg' }, '<p>' + bold(text) + '</p>');
      if (links && links.length) {
        var lp = el('p', { class: 'dai-links' });
        links.forEach(function (l) {
          var href = abs(l.href);
          var a = el('a', /^https?:/.test(href) && !(ON_MAIN && href.indexOf(SITE) === 0) ? { href: href, target: '_blank', rel: 'noopener noreferrer' } : { href: href });
          a.textContent = l.label + ' →';
          lp.appendChild(a);
        });
        msg.appendChild(lp);
      }
      row.appendChild(msg);
      log.insertBefore(row, chipsBox.parentNode ? chipsBox : null);
    }
    function addMe(text) {
      var row = el('div', { class: 'dai-row dai-me' });
      var msg = el('div', { class: 'dai-msg' });
      msg.textContent = text;
      row.appendChild(msg);
      log.insertBefore(row, chipsBox.parentNode ? chipsBox : null);
    }

    function leadForm(solution) {
      var old = log.querySelector('.dai-lead');
      if (old) old.parentNode.removeChild(old);
      var E = window.DashAiEngine || {};
      var opts = '<option value="">Solution of interest (optional)</option>';
      if (E.products) opts += '<optgroup label="Products">' + E.products.map(function (p) { return '<option value="' + esc(p.slug) + '">' + esc(p.name) + '</option>'; }).join('') + '</optgroup>';
      if (E.aiSolutions) opts += '<optgroup label="AI Solutions">' + E.aiSolutions.map(function (p) { return '<option value="' + esc(p.slug) + '">' + esc(p.title) + '</option>'; }).join('') + '</optgroup>';
      opts += '<option value="multiple">Multiple / not sure yet</option>';
      var f = el('form', { class: 'dai-lead', novalidate: '' },
        '<input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="dai-hp">' +
        '<input name="name" required autocomplete="name" placeholder="Full name" aria-label="Full name">' +
        '<input name="email" type="email" required autocomplete="email" placeholder="Work email" aria-label="Work email">' +
        '<input name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="Phone number" aria-label="Phone number">' +
        '<p class="dai-err dai-perr" role="alert" hidden></p>' +
        '<input name="company" autocomplete="organization" placeholder="Company (optional)" aria-label="Company">' +
        '<select name="solution" aria-label="Solution of interest">' + opts + '</select>' +
        '<textarea name="message" rows="2" maxlength="2000" placeholder="How can we help? (optional)" aria-label="How can we help?"></textarea>' +
        '<p class="dai-err dai-serr" role="alert" hidden>Sorry, we couldn\'t send that. Please try again, or email hello@dashcloud.in.</p>' +
        '<button type="submit">Send to the team</button>' +
        '<p class="dai-note">By sending this you agree to be contacted about DashCloud products.</p>');
      f.elements.solution.value = solution || '';
      var perr = f.querySelector('.dai-perr'), serr = f.querySelector('.dai-serr'), btn = f.querySelector('button');
      function checkPhone() { var m = phoneError(f.elements.phone.value); perr.textContent = m; perr.hidden = !m; f.elements.phone.classList.toggle('dai-bad', !!m); return m; }
      f.elements.phone.addEventListener('input', function () { if (!perr.hidden) checkPhone(); });
      f.onsubmit = function (e) {
        e.preventDefault();
        if (!f.elements.name.value.trim()) return f.elements.name.focus();
        if (!f.elements.email.checkValidity() || !f.elements.email.value.trim()) return f.elements.email.focus();
        if (checkPhone()) return f.elements.phone.focus();
        var v = function (n) { return String(f.elements[n].value || '').trim(); };
        var sol = v('solution'), label = '';
        if (sol === 'multiple') label = 'Multiple / not sure yet';
        else if (sol) {
          var p = (E.products || []).filter(function (x) { return x.slug === sol; })[0];
          var a = (E.aiSolutions || []).filter(function (x) { return x.slug === sol; })[0];
          label = p ? p.name + ' — ' + p.category : a ? a.title : sol;
        }
        var body = { firstName: v('name'), lastName: '', emailAddress: v('email'), phoneNumber: v('phone'), accountName: v('company'), leadSource: 'DashCloud',
          description: [label && 'Solution of interest: ' + label, v('message') && 'How can we help: ' + v('message'), 'Sent from the blog: ' + location.href].filter(Boolean).join('\n\n') };
        if (v('website')) body.website = v('website');
        btn.disabled = true; btn.textContent = 'Sending…'; serr.hidden = true;
        fetch((ON_MAIN ? '' : SITE) + '/api/submit-lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then(function (r) { if (!r.ok) throw new Error('Lead endpoint responded ' + r.status); })
          .then(function () {
            var done = el('div', { class: 'dai-row dai-bot' }, '<div class="dai-done"><b>Got it, thanks!</b> The team will get back to you within one business day.</div>');
            f.parentNode.replaceChild(done, f);
            scroll();
          })
          .catch(function (err) { console.error(err); btn.disabled = false; btn.textContent = 'Send to the team'; serr.hidden = false; });
      };
      log.insertBefore(f, chipsBox.parentNode ? chipsBox : null);
    }

    function ask(q) {
      var t = String(q || '').trim().slice(0, 500);
      if (!t || busy) return;
      busy = true; send.disabled = true;
      addMe(t);
      input.value = '';
      if (chipsBox.parentNode) chipsBox.parentNode.removeChild(chipsBox);
      var typing = el('div', { class: 'dai-typing' }, '<span></span><span style="animation-delay:.15s"></span><span style="animation-delay:.3s"></span>');
      log.appendChild(typing); scroll();
      Promise.all([loadEngine(), new Promise(function (r) { setTimeout(r, 350); })])
        .then(function (res) {
          var a = res[0].reply(t, ctx);
          ctx = a.ctx;
          typing.remove();
          addBot(a.text, a.links);
          if (a.lead) leadForm(ENTITY_SLUG[a.leadEntity || ''] || '');
          showChips(a.chips);
        })
        .catch(function (err) {
          console.error(err);
          typing.remove();
          addBot('Sorry, I couldn\'t load an answer. Please check your connection and try again, or email hello@dashcloud.in.');
          showChips(lastChips);
        })
        .then(function () { busy = false; send.disabled = !input.value.trim(); scroll(); });
    }

    function build() {
      panel = el('div', { class: 'dai-panel', role: 'dialog', 'aria-label': 'Dash AI Assistant', hidden: '' });
      panel.innerHTML =
        '<div class="dai-head"><span class="dai-badge">' + ICON.spark + '</span><div><p class="dai-title">Dash AI Assistant</p>' +
        '<p class="dai-sub"><i></i> Answers about DashCloud</p></div><button type="button" class="dai-x" aria-label="Close">' + ICON.close + '</button></div>' +
        '<div class="dai-log" aria-live="polite"></div>' +
        '<form class="dai-form"><input class="dai-input" maxlength="500" placeholder="Ask Dash AI..." aria-label="Ask Dash AI">' +
        '<button type="submit" class="dai-send" aria-label="Send" disabled>' + ICON.send + '</button></form>';
      document.body.appendChild(panel);
      log = panel.querySelector('.dai-log');
      input = panel.querySelector('.dai-input');
      send = panel.querySelector('.dai-send');
      chipsBox = el('div', { class: 'dai-chips' });
      panel.querySelector('.dai-x').onclick = function () { toggle(false); };
      panel.querySelector('.dai-form').onsubmit = function (e) { e.preventDefault(); ask(input.value); };
      input.addEventListener('input', function () { send.disabled = busy || !input.value.trim(); });
      log.appendChild(chipsBox);
      addBot("Hi, I'm Dash AI 👋 Ask me about DashCloud's products, pricing or AI solutions, in English or Hinglish. I can also connect you with the team.");
      showChips(STARTERS);
    }

    function toggle(open) {
      if (open && !panel) build();
      if (!panel) return;
      panel.hidden = !open;
      fab.classList.toggle('dai-open', open);
      fab.setAttribute('aria-expanded', String(open));
      fab.setAttribute('aria-label', open ? 'Close Dash AI Assistant' : 'Open Dash AI Assistant');
      fab.innerHTML = open ? ICON.close : closedIcon;
      document.body.style.overflow = open && window.innerWidth < 640 ? 'hidden' : '';
      if (open) { loadEngine().catch(function () {}); setTimeout(function () { input.focus(); scroll(); }, 50); }
    }
    fab.onclick = function () { toggle(!panel || panel.hidden); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel && !panel.hidden) toggle(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
