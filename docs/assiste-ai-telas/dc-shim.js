/* Mini-runtime para abrir as telas do protótipo Assiste Aí fora do canvas. */
(function () {
  class DCLogic {
    constructor() { this.state = {}; this.props = {}; }
    setState(u) { const p = typeof u === 'function' ? u(this.state) : u; this.state = Object.assign({}, this.state, p); schedule(); }
  }
  window.DCLogic = DCLogic;
  let comp, tpl, root, pending = false;
  function schedule() { if (!pending) { pending = true; Promise.resolve().then(() => { pending = false; render(); }); } }
  function look(path, scope) {
    path = path.trim();
    if (path === 'true') return true; if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    let v = scope; for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; } return v;
  }
  const WHOLE = /^\{\{([^}]+)\}\}$/;
  function interp(s, scope) { return s.replace(/\{\{([^}]+)\}\}/g, (_, p) => { const v = look(p, scope); return v == null ? '' : String(v); }); }
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'sc-for') {
      const list = look(node.getAttribute('list').replace(/[{}]/g, ''), scope) || [];
      const as = node.getAttribute('as') || 'item';
      list.forEach((it, i) => { const s = Object.create(scope); s[as] = it; s.index = i; node.childNodes.forEach((c) => build(c, s, out)); });
      return;
    }
    if (tag === 'sc-if') {
      if (look(node.getAttribute('value').replace(/[{}]/g, ''), scope)) node.childNodes.forEach((c) => build(c, scope, out));
      return;
    }
    const el = node.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(node.namespaceURI, node.tagName) : document.createElement(tag);
    for (const a of Array.from(node.attributes)) {
      const n = a.name, m = a.value.match(WHOLE);
      if (n.startsWith('hint-')) continue;
      if (/^on[a-z]+$/i.test(n)) {
        const fn = m ? look(m[1], scope) : null; if (typeof fn !== 'function') continue;
        let ev = n.slice(2).toLowerCase(); if (ev === 'change' && (tag === 'input' || tag === 'textarea')) ev = 'input';
        el.addEventListener(ev, fn); continue;
      }
      if (m) {
        const v = look(m[1], scope);
        if (n === 'value' && (tag === 'input' || tag === 'textarea')) { el.value = v == null ? '' : v; continue; }
        if (n === 'checked' || n === 'disabled') { if (v) el.setAttribute(n, ''); el[n] = !!v; continue; }
        if (v === false || v == null) { if (n.startsWith('aria-')) el.setAttribute(n, 'false'); continue; }
        el.setAttribute(n, String(v)); continue;
      }
      let val = interp(a.value, scope);
      if (n === 'href' && /\.dc\.html$/.test(val)) val = val.replace(/\.dc\.html$/, '.html');
      el.setAttribute(n, val);
    }
    if (tag === 'textarea') { const t = interp(node.textContent, scope); el.value = t; out.appendChild(el); return; }
    const kids = node.content ? node.content.childNodes : node.childNodes;
    kids.forEach((c) => build(c, scope, el));
    out.appendChild(el);
  }
  function pathOf(el) { const p = []; while (el && el !== root) { p.unshift(Array.prototype.indexOf.call(el.parentNode.children, el)); el = el.parentNode; } return el === root ? p : null; }
  function byPath(p) { let el = root; for (const i of p) { el = el && el.children[i]; } return el; }
  function render() {
    const a = document.activeElement, fp = a && root.contains(a) ? pathOf(a) : null;
    const s1 = a && 'selectionStart' in a ? a.selectionStart : null;
    const frag = document.createDocumentFragment();
    tpl.content.childNodes.forEach((c) => build(c, comp.renderVals(), frag));
    root.replaceChildren(frag);
    if (fp) { const e = byPath(fp); if (e) { e.focus(); if (s1 != null && 'setSelectionRange' in e) try { e.setSelectionRange(s1, s1); } catch (x) {} } }
  }
  window.addEventListener('DOMContentLoaded', () => {
    tpl = document.getElementById('dc-tpl'); root = document.getElementById('dc-root');
    comp = new window.Component();
    render();
    if (comp.componentDidMount) comp.componentDidMount();
  });
})();
