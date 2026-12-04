(function () {
  "use strict";

  function el(tag, opts, children) {
    var node = document.createElement(tag);
    opts = opts || {};
    if (opts.text != null) node.textContent = opts.text;
    if (opts.cls) node.className = opts.cls;
    if (opts.attrs) Object.keys(opts.attrs).forEach(function (k) { node.setAttribute(k, opts.attrs[k]); });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function loadJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("讀不到 " + path + "（" + res.status + "）");
      return res.json().catch(function () { throw new Error(path + " 的格式有誤，請檢查逗號與引號"); });
    });
  }

  function isSafeUrl(url) { return /^(https?:\/\/|mailto:|media\/)/.test(url); }

  function showError(container, message) {
    container.textContent = "";
    container.appendChild(el("p", { cls: "error", text: "這個區塊無法顯示：" + message }));
  }

  function guard(id, fn) {
    var c = document.getElementById(id);
    try { fn(c); } catch (e) { showError(c, e.message); }
  }

  function inquireHref(profile, subject) {
    if (profile.line && isSafeUrl(profile.line)) return profile.line;
    if (profile.email) return "mailto:" + profile.email + "?subject=" + encodeURIComponent(subject);
    return "#contact";
  }

  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgIcon(shapes) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    shapes.forEach(function (s) {
      var n = document.createElementNS(SVG_NS, s.tag);
      Object.keys(s.attrs).forEach(function (k) { n.setAttribute(k, s.attrs[k]); });
      svg.appendChild(n);
    });
    return svg;
  }
  var ICONS = {
    facebook: [{ tag: "path", attrs: { fill: "currentColor", d: "M13.6 21v-8h2.7l.5-3.2h-3.2V7.9c0-.9.4-1.7 1.8-1.7H17V3.4c-.3 0-1.3-.2-2.5-.2-2.5 0-4.1 1.5-4.1 4.2v2.4H7.7V13h2.7v8h3.2z" } }],
    instagram: [
      { tag: "rect", attrs: { x: "3.5", y: "3.5", width: "17", height: "17", rx: "5", fill: "none", stroke: "currentColor", "stroke-width": "2" } },
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "4", fill: "none", stroke: "currentColor", "stroke-width": "2" } },
      { tag: "circle", attrs: { cx: "17.2", cy: "6.8", r: "1.2", fill: "currentColor" } }
    ]
  };

  function renderChrome(profile) {
    document.getElementById("brand").textContent = profile.studioName || profile.name || "";
    document.getElementById("footer-text").textContent = profile.footer || "";
    var box = document.getElementById("social");
    var items = [
      { key: "facebook", url: profile.facebookUrl, label: "Facebook" },
      { key: "instagram", url: profile.instagramUrl, label: "Instagram" }
    ].filter(function (i) { return i.url && /^https:\/\//.test(i.url); });
    items.forEach(function (i) {
      var a = el("a", { attrs: { href: i.url, target: "_blank", rel: "noopener", "aria-label": i.label, title: i.label } });
      a.appendChild(svgIcon(ICONS[i.key]));
      box.appendChild(a);
    });
    box.hidden = !items.length;
  }

  function renderPlans(container, pricing, profile) {
    var plans = pricing.plans;
    if (!Array.isArray(plans)) throw new Error("pricing.json 的 plans 必須是清單 [ ]");
    container.textContent = "";
    if (!plans.length) { container.appendChild(el("p", { cls: "empty", text: "方案整理中，歡迎直接來信或用 LINE 詢問。" })); return; }
    var grid = el("div", { cls: "price-grid" });
    plans.forEach(function (p, i) {
      if (!p.name) throw new Error("pricing.json 方案第 " + (i + 1) + " 筆缺少「name」");
      var card = el("article", { cls: "price-card" + (p.featured ? " featured" : "") });
      if (p.badge) card.appendChild(el("span", { cls: "price-badge", text: p.badge }));
      card.appendChild(el("h3", { text: p.name }));
      if (p.tagline) card.appendChild(el("p", { cls: "price-tagline", text: p.tagline }));
      if (p.price) card.appendChild(el("p", { cls: "price-amount", text: p.price }));
      if (Array.isArray(p.includes) && p.includes.length) {
        var ul = el("ul");
        p.includes.forEach(function (t) { ul.appendChild(el("li", { text: t })); });
        card.appendChild(ul);
      }
      var pay = typeof p.payUrl === "string" && /^https:\/\//.test(p.payUrl) ? p.payUrl : "";
      var btn = el("a", {
        cls: "button" + (p.featured ? "" : " ghost"),
        text: p.cta || (pay ? "立即購買" : "詢問這個方案"),
        attrs: { href: pay || inquireHref(profile, "詢問：" + p.name) }
      });
      if (pay) { btn.setAttribute("rel", "noopener"); }
      card.appendChild(btn);
      grid.appendChild(card);
    });
    container.appendChild(grid);
    var notes = Array.isArray(pricing.notes) ? pricing.notes : [];
    notes.forEach(function (n) { container.appendChild(el("p", { cls: "note", text: n })); });
  }

  function renderFlow(container, pricing) {
    var steps = pricing.steps || [];
    if (!Array.isArray(steps)) throw new Error("pricing.json 的 steps 必須是清單 [ ]");
    container.textContent = "";
    var ol = el("ol", { cls: "steps" });
    steps.forEach(function (s, i) {
      if (!s.title) throw new Error("pricing.json 流程第 " + (i + 1) + " 筆缺少「title」");
      var li = el("li", null, [el("strong", { text: s.title })]);
      if (s.description) li.appendChild(el("span", { text: s.description }));
      ol.appendChild(li);
    });
    container.appendChild(ol);
  }

  function renderContact(container, profile) {
    container.textContent = "";
    var actions = el("div", { cls: "contact-actions" });
    if (profile.email) actions.appendChild(el("a", { cls: "button", text: "寄 Email", attrs: { href: "mailto:" + profile.email } }));
    if (profile.line && isSafeUrl(profile.line)) actions.appendChild(el("a", { cls: "button ghost", text: "LINE 詢問", attrs: { href: profile.line, target: "_blank", rel: "noopener" } }));
    container.appendChild(actions);
    if (profile.email) container.appendChild(el("p", { cls: "note", text: profile.email }));
  }

  Promise.all([
    loadJSON("content/profile.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/pricing.json").catch(function (e) { return { __error: e.message }; })
  ]).then(function (r) {
    var profile = r[0], pricing = r[1];
    if (profile.__error) {
      ["contact-body"].forEach(function (id) { showError(document.getElementById(id), profile.__error); });
      profile = {};
    } else {
      renderChrome(profile);
      guard("contact-body", function (c) { renderContact(c, profile); });
    }
    if (pricing.__error) {
      ["plans-body", "flow-body"].forEach(function (id) { showError(document.getElementById(id), pricing.__error); });
      return;
    }
    if (pricing.title) document.getElementById("pricing-title").textContent = pricing.title;
    document.getElementById("pricing-intro").textContent = pricing.intro || "";
    guard("plans-body", function (c) { renderPlans(c, pricing, profile); });
    guard("flow-body", function (c) { renderFlow(c, pricing); });
  });
})();
