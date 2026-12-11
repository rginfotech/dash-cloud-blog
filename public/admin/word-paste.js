/*
 * Keeps formatting when pasting from Word / Google Docs / web pages into the
 * Decap rich-text editor. Decap only keeps plain text from the clipboard, so
 * we turn the clipboard HTML into Slate nodes (headings, lists, bold, italic,
 * links, quotes) and hand them to the editor as a Slate fragment.
 */
(function () {
  var BLOCK_TAGS = /^(H[1-6]|P|UL|OL|LI|BLOCKQUOTE|TABLE|PRE)$/;
  var HEADINGS = { H1: 'heading-one', H2: 'heading-two', H3: 'heading-three', H4: 'heading-four', H5: 'heading-five', H6: 'heading-six' };

  function hasStructure(html) {
    return /<(h[1-6]|ul|ol|li|blockquote|b|strong|i|em|a|table)[\s>]/i.test(html) || /Mso(Heading|Title|ListParagraph)/i.test(html);
  }

  function cleanText(t) {
    return t.replace(/\u00a0/g, ' ').replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ');
  }

  // Inline content -> array of Slate text/link nodes with marks.
  function inline(node, marks, out) {
    node.childNodes.forEach(function (c) {
      if (c.nodeType === 3) {
        var t = cleanText(c.nodeValue);
        if (t) out.push(Object.assign({ text: t }, marks));
        return;
      }
      if (c.nodeType !== 1) return;
      var tag = c.tagName;
      var style = (c.getAttribute('style') || '').toLowerCase();
      if (/mso-list:\s*ignore/.test(style) || /^(STYLE|SCRIPT|META|LINK|XML)$/.test(tag) || /^O:/.test(tag) && tag !== 'O:P') return;
      if (tag === 'BR') { out.push(Object.assign({ text: ' ' }, marks)); return; }
      var m = Object.assign({}, marks);
      if (tag === 'B' || tag === 'STRONG' || /font-weight:\s*(bold|[6-9]00)/.test(style)) m.bold = true;
      if (tag === 'I' || tag === 'EM' || /font-style:\s*italic/.test(style)) m.italic = true;
      if (tag === 'CODE') m.code = true;
      if (tag === 'S' || tag === 'DEL' || tag === 'STRIKE') m.delete = true;
      if (tag === 'A' && c.getAttribute('href') && !/^#/.test(c.getAttribute('href'))) {
        var kids = tidyLink(inline(c, m, []));
        // A link with no visible text (Word often links a lone space) breaks the editor: keep only its spaces.
        if (!plain(kids).trim()) { if (/\s/.test(plain(kids))) out.push({ text: ' ' }); return; }
        // Spaces at the edges of a link go outside it.
        var lead = /^\s*/.exec(kids[0].text)[0], trail = /\s*$/.exec(kids[kids.length - 1].text)[0];
        if (lead) kids[0].text = kids[0].text.slice(lead.length);
        if (trail) kids[kids.length - 1].text = kids[kids.length - 1].text.slice(0, -trail.length);
        kids = kids.filter(function (n) { return n.text !== ''; });
        if (lead) out.push({ text: ' ' });
        out.push({ type: 'link', data: { url: c.getAttribute('href') }, children: kids });
        if (trail) out.push({ text: ' ' });
        return;
      }
      inline(c, m, out);
    });
    return out;
  }

  // Markdown cannot bold/italicise text that starts or ends with a space ("** word**" is not bold),
  // so spaces at the edges of marked text are moved out of the mark.
  function unmarkEdgeSpaces(children) {
    var res = [];
    children.forEach(function (n) {
      var marked = n.text !== undefined && (n.bold || n.italic || n.code || n.delete);
      var m = marked && /^(\s*)([\s\S]*?)(\s*)$/.exec(n.text);
      if (!m || (!m[1] && !m[3])) { res.push(n); return; }
      if (m[1]) res.push({ text: m[1] });
      if (m[2]) res.push(n.text === m[2] ? n : Object.assign({}, n, { text: m[2] }));
      if (m[3]) res.push({ text: m[3] });
    });
    return res;
  }

  function tidy(children) {
    // trim leading/trailing spaces, merge neighbours, never return empty
    children = unmarkEdgeSpaces(children);
    var out = [];
    children.forEach(function (n) {
      var last = out[out.length - 1];
      if (n.text !== undefined && last && last.text !== undefined &&
          !!last.bold === !!n.bold && !!last.italic === !!n.italic && !!last.code === !!n.code && !!last.delete === !!n.delete) {
        last.text += n.text;
      } else out.push(n);
    });
    out.forEach(function (n) { if (n.text !== undefined) n.text = n.text.replace(/ {2,}/g, ' '); });
    if (out[0] && out[0].text !== undefined) out[0].text = out[0].text.replace(/^ +/, '');
    var l = out[out.length - 1];
    if (l && l.text !== undefined) l.text = l.text.replace(/ +$/, '');
    out = out.filter(function (n) { return n.text === undefined || n.text !== ''; });
    return padInlines(out);
  }

  // Link text: plain text nodes only (no nested links), merged, no empty pieces.
  function tidyLink(kids) {
    var flat = [];
    kids.forEach(function (n) { if (n.text !== undefined) flat.push(n); else flat.push.apply(flat, tidyLink(n.children || [])); });
    var out = [];
    unmarkEdgeSpaces(flat).forEach(function (n) {
      var last = out[out.length - 1];
      if (last && !!last.bold === !!n.bold && !!last.italic === !!n.italic && !!last.code === !!n.code && !!last.delete === !!n.delete) last.text += n.text;
      else out.push(Object.assign({}, n));
    });
    return out.filter(function (n) { return n.text !== ''; });
  }

  // Slate needs a text node before, after and between inline links.
  function padInlines(children) {
    var out = [];
    children.forEach(function (n) {
      var last = out[out.length - 1];
      if (n.text === undefined && (!last || last.text === undefined)) out.push({ text: '' });
      out.push(n);
    });
    if (!out.length || out[out.length - 1].text === undefined) out.push({ text: '' });
    return out;
  }

  function plain(children) {
    return children.map(function (n) { return n.text !== undefined ? n.text : plain(n.children); }).join('');
  }

  function paragraph(el, type) {
    var kids = tidy(inline(el, {}, []));
    if (!plain(kids).trim()) return null;
    return { type: type || 'paragraph', children: kids };
  }

  function listItemNode(li) {
    var p = paragraph(li, 'paragraph');
    return { type: 'list-item', children: [p || { type: 'paragraph', children: [{ text: '' }] }] };
  }

  function listFromElement(el, nodes) {
    var items = [];
    Array.prototype.forEach.call(el.children, function (c) {
      if (c.tagName === 'LI') {
        // nested lists are flattened into the parent list
        var clone = c.cloneNode(true);
        Array.prototype.forEach.call(clone.querySelectorAll('ul,ol'), function (n) { n.parentNode.removeChild(n); });
        var item = listItemNode(clone);
        if (plain(item.children[0].children).trim()) items.push(item);
        Array.prototype.forEach.call(c.querySelectorAll(':scope > ul > li, :scope > ol > li'), function (n) {
          var sub = listItemNode(n);
          if (plain(sub.children[0].children).trim()) items.push(sub);
        });
      }
    });
    if (items.length) nodes.push({ type: el.tagName === 'OL' ? 'numbered-list' : 'bulleted-list', children: items });
  }

  var BULLET_RE = /^\s*([\u00b7\u2022\u25cf\u25aa\u25e6o\-*\u00a7\uf0b7\uf0a7])\s+/;
  var NUMBER_RE = /^\s*(\d+|[a-zA-Z]|[ivxIVX]+)[.)]\s+/;

  function convert(root) {
    var nodes = [];
    var pending = null; // word-style list being collected

    function flush() { if (pending) { nodes.push(pending); pending = null; } }

    function wordList(el) {
      var style = (el.getAttribute('style') || '').toLowerCase();
      var cls = el.getAttribute('class') || '';
      if (!/MsoListParagraph/i.test(cls) && !/mso-list:\s*l\d/.test(style)) return false;
      var clone = el.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll('[style*="mso-list:Ignore"],[style*="mso-list: Ignore"]'), function (n) { n.parentNode.removeChild(n); });
      Array.prototype.forEach.call(clone.querySelectorAll('o\\:p'), function (n) { n.parentNode.removeChild(n); });
      var text = el.textContent.replace(/\u00a0/g, ' ');
      var ordered = NUMBER_RE.test(text) && !BULLET_RE.test(text);
      var p = paragraph(clone, 'paragraph');
      if (!p) return true;
      // strip a leftover marker if Word did not wrap it in an "Ignore" span
      var first = p.children[0];
      if (first && first.text !== undefined) first.text = first.text.replace(BULLET_RE, '').replace(NUMBER_RE, '');
      var type = ordered ? 'numbered-list' : 'bulleted-list';
      if (!pending || pending.type !== type) { flush(); pending = { type: type, children: [] }; }
      pending.children.push({ type: 'list-item', children: [p] });
      return true;
    }

    function walk(parent) {
      Array.prototype.forEach.call(parent.childNodes, function (el) {
        if (el.nodeType === 3) {
          var t = cleanText(el.nodeValue).trim();
          if (t) { flush(); nodes.push({ type: 'paragraph', children: [{ text: t }] }); }
          return;
        }
        if (el.nodeType !== 1) return;
        var tag = el.tagName;
        if (/^(STYLE|SCRIPT|META|LINK|XML|HEAD)$/.test(tag)) return;
        if (tag === 'P' && wordList(el)) return;
        flush();
        if (HEADINGS[tag]) { var h = paragraph(el, HEADINGS[tag]); if (h) nodes.push(h); }
        else if (tag === 'P') {
          var cls = el.getAttribute('class') || '';
          var kind = /MsoTitle|MsoHeading1/i.test(cls) ? 'heading-two' : /MsoHeading[2-9]|MsoSubtitle/i.test(cls) ? 'heading-three' : 'paragraph';
          var p = paragraph(el, kind);
          if (p) nodes.push(p);
        }
        else if (tag === 'UL' || tag === 'OL') listFromElement(el, nodes);
        else if (tag === 'BLOCKQUOTE') { var q = paragraph(el, 'paragraph'); if (q) nodes.push({ type: 'quote', children: [q] }); }
        else if (tag === 'PRE') { var pr = el.textContent; if (pr.trim()) nodes.push({ type: 'paragraph', children: [{ text: pr, code: true }] }); }
        else if (tag === 'TABLE') {
          var rows = [];
          Array.prototype.forEach.call(el.querySelectorAll('tr'), function (tr) {
            var cells = Array.prototype.map.call(tr.children, function (c) {
              // Several paragraphs in one cell: join them with a space.
              var parts = [];
              Array.prototype.forEach.call(c.childNodes, function (k) {
                var before = parts.length;
                inline({ childNodes: [k] }, {}, parts);
                if (parts.length > before && k.nodeType === 1 && /^(P|DIV|LI|H[1-6])$/.test(k.tagName)) parts.push({ text: ' ' });
              });
              return { type: 'table-cell', children: tidy(parts) };
            });
            if (cells.length) rows.push({ type: 'table-row', children: cells });
          });
          var width = rows.reduce(function (m, r) { return Math.max(m, r.children.length); }, 0);
          rows.forEach(function (r) { while (r.children.length < width) r.children.push({ type: 'table-cell', children: [{ text: '' }] }); });
          if (rows.length) nodes.push({ type: 'table', children: rows });
        }
        else if (BLOCK_TAGS.test(tag) || el.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote')) walk(el);
        else { var s = paragraph(el, 'paragraph'); if (s) nodes.push(s); }
      });
    }

    walk(root);
    flush();
    return nodes;
  }

  function htmlToSlate(html) {
    var m = html.match(/<!--StartFragment-->([\s\S]*?)<!--EndFragment-->/);
    if (m) html = m[1];
    html = html.replace(/<!--\[if[\s\S]*?<!\[endif\]-->/g, '').replace(/<!\[if !supportLists\]>([\s\S]*?)<!\[endif\]>/g, '<span style="mso-list:Ignore">$1</span>');
    var doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
    return convert(doc.body);
  }

  // Copying from another Slate-based editor puts a Slate fragment on the clipboard in a
  // different (older) format. Decap crashes on it, so such fragments are ignored and the
  // plain HTML is converted instead. Fragments copied inside this editor are left alone.
  var NODE_TYPES = /^(paragraph|heading-(one|two|three|four|five|six)|bulleted-list|numbered-list|list-item|quote|link|image|table|table-row|table-cell|thematic-break|break|shortcode|code-block)$/;
  var TEXT_KEYS = /^(text|bold|italic|code|delete)$/;
  function validNodes(nodes) {
    return Array.isArray(nodes) && nodes.every(function (n) {
      if (!n || typeof n !== 'object') return false;
      if (n.text !== undefined) return typeof n.text === 'string' && Object.keys(n).every(function (k) { return TEXT_KEYS.test(k); });
      return NODE_TYPES.test(n.type || '') && !('object' in n) && validNodes(n.children);
    });
  }
  function foreignFragment(dt, html) {
    var raw = dt.getData('application/x-slate-fragment');
    if (!raw) { var m = /data-slate-fragment="([^"]+)"/.exec(html || ''); raw = m && m[1]; }
    if (!raw) return false;
    try { return !validNodes(JSON.parse(decodeURIComponent(atob(raw)))); } catch (err) { return true; }
  }

  document.addEventListener('beforeinput', function (e) {
    if (e.inputType !== 'insertFromPaste' || !e.dataTransfer) return;
    var target = e.target && e.target.closest && e.target.closest('[data-slate-editor="true"]');
    if (!target) return;
    var dt = e.dataTransfer;
    var html = dt.getData('text/html');
    var hasFragment = dt.getData('application/x-slate-fragment') || /data-slate-fragment=/.test(html || '');
    if (hasFragment && !foreignFragment(dt, html)) return; // copied inside this editor
    if (!html || !hasStructure(html)) {
      if (hasFragment) { // unusable foreign fragment and no HTML: fall back to plain text
        e.preventDefault(); e.stopImmediatePropagation();
        var t = new DataTransfer(); t.setData('text/plain', dt.getData('text/plain'));
        target.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', dataTransfer: t, bubbles: true, cancelable: true }));
      }
      return;
    }
    var nodes;
    try { nodes = htmlToSlate(html); } catch (err) { return; }
    if (!nodes.length) return;
    // Tables, lists and quotes at the very end would leave no line below them to click into.
    var last = nodes[nodes.length - 1];
    if (/^(table|bulleted-list|numbered-list|quote)$/.test(last.type)) nodes.push({ type: 'paragraph', children: [{ text: '' }] });
    e.preventDefault();
    e.stopImmediatePropagation();
    var out = new DataTransfer();
    out.setData('application/x-slate-fragment', btoa(encodeURIComponent(JSON.stringify(nodes))));
    out.setData('text/plain', plain(nodes));
    var go = function () { target.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', dataTransfer: out, bubbles: true, cancelable: true })); };

    // Blocks pasted while the cursor is inside a table, list or quote would be nested inside it, and a
    // table, list or heading pasted into a paragraph that already has text gets its first cell or item
    // merged into that text. Both break the editor. So the paste always lands in a fresh empty paragraph:
    // after the container, or after the current paragraph.
    var sel = window.getSelection();
    var top = sel && sel.anchorNode;
    while (top && top.parentNode !== target) top = top.parentNode;
    var needsOwnBlock = nodes[0].type !== 'paragraph';
    var inContainer = top && top.nodeType === 1 && /^(TABLE|UL|OL|BLOCKQUOTE)$/.test(top.tagName);
    if (top && top.nodeType === 1 && (inContainer || needsOwnBlock)) {
      var block = top;
      if (inContainer) {
        block = top.nextElementSibling;
        while (block && !/^(P|H[1-6])$/.test(block.tagName)) block = block.nextElementSibling;
        if (!block) { alert('Click in an empty paragraph below the table or list, then paste again.'); return; }
      }
      var empty = !block.textContent.replace(/[\ufeff\u200b]/g, '').trim();
      var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), tn = null, n;
      while ((n = walker.nextNode())) tn = n;
      if (tn && (inContainer || !empty)) {
        sel.setBaseAndExtent(tn, tn.length, tn, tn.length);
        setTimeout(function () {
          if (!empty) target.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertParagraph', bubbles: true, cancelable: true }));
          setTimeout(go, 120);
        }, 120);
        return;
      }
    }
    go();
  }, true);

  // Browser extensions (Grammarly, translators) rewrite the editor's text in the page and make the
  // editor lose track of its content ("Cannot find a descendant at path"). Ask them to stay out.
  function shield(root) {
    (root.querySelectorAll ? root.querySelectorAll('[contenteditable="true"],[data-slate-editor="true"]') : []).forEach(function (el) {
      if (el.getAttribute('data-gramm') === 'false') return;
      el.setAttribute('data-gramm', 'false');
      el.setAttribute('data-gramm_editor', 'false');
      el.setAttribute('data-enable-grammarly', 'false');
      el.setAttribute('translate', 'no');
      el.classList.add('notranslate');
    });
  }
  new MutationObserver(function (list) {
    list.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { shield(n); if (n.matches && n.matches('[contenteditable="true"]')) shield(n.parentNode); } }); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // When Publish is refused because a field fails its check, Decap only marks the field in red,
  // which is often off screen. Scroll to the first such field and say what is wrong.
  function showFieldErrors() {
    var items = document.querySelectorAll('[class*="ControlErrorsList"] li');
    if (!items.length) return;
    var msgs = Array.prototype.map.call(items, function (li) { return '• ' + li.textContent.trim(); });
    var box = items[0].closest('[class*="ControlContainer"]') || items[0];
    box.scrollIntoView({ block: 'center' });
    setTimeout(function () { alert('Not published. Fix these fields first (marked in red):\n\n' + msgs.join('\n')); }, 400);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('span,div,button,li');
    var txt = t ? (t.textContent || '').trim() : '';
    if (txt.length < 40 && /^Publish (now|and create new|and duplicate)$/.test(txt)) setTimeout(showFieldErrors, 500);
  }, true);

  // Unsaved-draft restore after a refresh. Decap keeps a copy of the open post in the browser
  // (IndexedDB "localforage", key "backup.<collection>[.<slug>]") and should offer it back after a
  // refresh, but 3.19 reads it too early, drops it, and a couple of seconds later overwrites it with
  // the empty form. So: copy every saved draft as soon as the page loads, then once the editor is
  // up put the copy back and ask Decap to load it again (the confirm is auto-accepted in index.html).
  var savedDrafts = null;
  function idbStore(mode, fn) {
    return new Promise(function (resolve) {
      var req;
      try { req = indexedDB.open('localforage'); } catch (e) { return resolve(null); }
      req.onerror = function () { resolve(null); };
      req.onsuccess = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('keyvaluepairs')) { db.close(); return resolve(null); }
        var tx = db.transaction('keyvaluepairs', mode);
        var out = fn(tx.objectStore('keyvaluepairs'));
        tx.oncomplete = function () { db.close(); resolve(out && out.result !== undefined ? out.result : out); };
        tx.onerror = tx.onabort = function () { db.close(); resolve(null); };
      };
    });
  }
  var snapshot = idbStore('readonly', function (store) {
    var found = {};
    var cur = store.openCursor();
    cur.onsuccess = function () {
      var c = cur.result;
      if (!c) return;
      var v = c.value;
      if (/^backup\./.test(String(c.key)) && v && typeof v.raw === 'string' && v.raw.trim()) found[c.key] = v;
      c.continue();
    };
    return found;
  }).then(function (found) { savedDrafts = found || {}; return savedDrafts; });

  function findEditor() {
    var root = document.getElementById('nc-root') || document.body.firstElementChild;
    if (!root) return null;
    var k = Object.keys(root).find(function (x) { return x.indexOf('__reactContainer') === 0; });
    if (!k) return null;
    var stack = [root[k]], n = 0;
    while (stack.length && n < 30000) {
      var f = stack.pop(); n++;
      if (!f) continue;
      var p = f.memoizedProps;
      if (p && p.retrieveLocalBackup && p.collection && f.stateNode && f.stateNode.props) return f.stateNode;
      if (f.child) stack.push(f.child);
      if (f.sibling) stack.push(f.sibling);
    }
    return null;
  }
  // Only meaningful content counts: a draft holding just the default fields is not worth restoring.
  function hasContent(raw) {
    var m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw);
    if (!m) return !!raw.trim();
    if (m[2].trim()) return true;
    return /^(title|slug|description|seoTitle|keywords|tags|image|category):\s*\S/m.test(m[1]);
  }
  var restoreTried = false;
  var started = Date.now();
  var poll = setInterval(function () {
    if (restoreTried || Date.now() - started > 20000) return clearInterval(poll);
    if (!savedDrafts) return;
    var ed = findEditor();
    if (!ed) return;
    restoreTried = true;
    clearInterval(poll);
    var props = ed.props;
    if (props.localBackup) return; // Decap offered it itself
    var name = props.collection.get('name');
    var key = 'backup.' + name + (props.newEntry || !props.slug ? '' : '.' + props.slug);
    var draft = savedDrafts[key];
    if (!draft || !hasContent(draft.raw)) return;
    idbStore('readwrite', function (store) { store.put(draft, key); }).then(function () {
      var now = findEditor() || ed;
      return now.props.retrieveLocalBackup(now.props.collection, now.props.newEntry ? undefined : now.props.slug);
    }).catch(function (e) { console.warn('Draft restore failed', e); });
  }, 150);

  window.__htmlToSlate = htmlToSlate; // handy for debugging
})();
