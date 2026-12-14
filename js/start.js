(function () {
  "use strict";
  function el(tag, opts, children) {
    var n = document.createElement(tag); opts = opts || {};
    if (opts.text != null) n.textContent = opts.text;
    if (opts.cls) n.className = opts.cls;
    if (opts.attrs) Object.keys(opts.attrs).forEach(function (k) { n.setAttribute(k, opts.attrs[k]); });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function loadJSON(p) {
    return fetch(p, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("讀不到 " + p);
      return r.json().catch(function () { throw new Error(p + " 的格式有誤"); });
    });
  }
  var body = document.getElementById("wz-body");

  Promise.all([
    loadJSON("content/start.json"),
    loadJSON("content/pricing.json").catch(function () { return { plans: [] }; }),
    loadJSON("content/profile.json").catch(function () { return {}; })
  ]).then(function (r) { run(r[0], r[1], r[2]); })
    .catch(function (e) { body.textContent = ""; body.appendChild(el("p", { cls: "error", text: "頁面無法顯示：" + e.message })); });

  function run(cfg, pricing, profile) {
    document.getElementById("brand").textContent = profile.studioName || "菜太涼音樂工作室";
    document.getElementById("footer-text").textContent = profile.footer || "";
    var steps = cfg.steps || [];
    var plans = []; // 價格只在試聽頁顯示，表單階段不出現
    var planParam = parseInt(new URLSearchParams(location.search).get("plan"), 10);
    var code = (function () {
      var abc = "abcdefghjkmnpqrstuvwxyz23456789", a = new Uint8Array(10), o = "";
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var k = 0; k < a.length; k++) o += abc[a[k] % abc.length];
      return o;
    })();
    var listenUrl = new URL("listen.html?id=" + code, location.href).href;
    var state = { i: 0, ans: {}, plan: (planParam >= 1 && planParam <= plans.length) ? planParam - 1 : -1 };
    var top = document.getElementById("wz-top"), bar = document.getElementById("wz-bar");

    function progress() {
      var n = steps.length;
      top.hidden = bar.hidden = false;
      document.getElementById("wz-count").textContent = "第 " + (state.i + 1) + " 步，共 " + n + " 步";
      var pct = Math.round(((state.i + 1) / n) * 100);
      document.getElementById("wz-pct").textContent = "已完成 " + pct + "%";
      document.getElementById("wz-fill").style.width = pct + "%";
    }

    function valid(s) {
      var v = state.ans[s.key];
      if (s.type === "contact") return v && v.name && (v.email || v.line);
      return typeof v === "string" ? v.trim().length > 0 : !!v;
    }

    function nav(s, update) {
      var next = el("button", { cls: "button", text: state.i === steps.length - 1 ? "完成，看摘要 →" : "下一步 →", attrs: { type: "button" } });
      var back = el("button", { cls: "button ghost", text: "← 上一步", attrs: { type: "button" } });
      back.hidden = state.i === 0;
      next.addEventListener("click", function () {
        if (!valid(s)) return;
        if (state.i === steps.length - 1) summary(); else { state.i++; show(); }
      });
      back.addEventListener("click", function () { state.i--; show(); });
      var row = el("div", { cls: "wz-nav" }, [back, next]);
      update.fn = function () { next.disabled = !valid(s); };
      update.fn();
      return row;
    }

    function show() {
      var s = steps[state.i];
      progress();
      body.textContent = "";
      body.appendChild(el("h1", { cls: "wz-q", text: s.question }));
      body.appendChild(el("p", { cls: "wz-hint", text: s.hint || (state.i === 0 ? cfg.subtitle || "" : "") }));
      var update = {};
      var main = el("div", { cls: "wz-main" });
      if (s.type === "pills") {
        var box = el("div", { cls: "wz-pills" });
        var other = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "40", placeholder: "請寫下來" } });
        other.hidden = true;
        s.options.forEach(function (o) {
          var b = el("button", { cls: "wz-pill", text: o, attrs: { type: "button" } });
          if (state.ans[s.key] === o || (o === "其他" && state.ans[s.key] && s.options.indexOf(state.ans[s.key]) < 0)) b.className += " on";
          b.addEventListener("click", function () {
            Array.prototype.forEach.call(box.children, function (x) { x.className = "wz-pill"; });
            b.className += " on";
            if (o === "其他") { other.hidden = false; other.focus(); state.ans[s.key] = other.value.trim(); }
            else { other.hidden = true; state.ans[s.key] = o; }
            update.fn();
          });
          box.appendChild(b);
        });
        other.addEventListener("input", function () { state.ans[s.key] = other.value.trim(); update.fn(); });
        var cur = state.ans[s.key];
        if (cur && s.options.indexOf(cur) < 0) { other.hidden = false; other.value = cur; }
        main.appendChild(box); main.appendChild(other);
      } else if (s.type === "text" || s.type === "textarea") {
        var f = s.type === "text"
          ? el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "40", placeholder: s.placeholder || "" } })
          : el("textarea", { cls: "wz-input", attrs: { rows: "6", maxlength: String(s.max || 600), placeholder: s.placeholder || "" } });
        f.value = state.ans[s.key] || "";
        f.addEventListener("input", function () { state.ans[s.key] = f.value; update.fn(); });
        main.appendChild(f);
      } else if (s.type === "contact") {
        var c = state.ans[s.key] = state.ans[s.key] || {};
        [["name", "你的稱呼", "text"], ["email", "Email", "email"], ["line", "LINE ID（選填，Email 擇一即可）", "text"], ["deadline", "希望的交件時間（選填）", "text"]].forEach(function (d) {
          var inp = el("input", { cls: "wz-input", attrs: { type: d[2], maxlength: "80", placeholder: d[1], "aria-label": d[1] } });
          inp.value = c[d[0]] || "";
          inp.addEventListener("input", function () { c[d[0]] = inp.value.trim(); update.fn(); });
          main.appendChild(inp);
        });
      }
      body.appendChild(main);
      body.appendChild(nav(s, update));
    }

    function lines() {
      var out = [];
      steps.forEach(function (s) {
        var v = state.ans[s.key];
        if (s.type === "contact") {
          out.push("聯絡：" + [v.name, v.email, v.line ? "LINE " + v.line : "", v.deadline ? "交件：" + v.deadline : ""].filter(Boolean).join("／"));
        } else out.push(s.question + " " + v);
      });
      out.push("專屬試聽頁編號：" + code);
      if (state.plan >= 0) out.push("方案：" + plans[state.plan].name + "（" + plans[state.plan].price + "）");
      return out;
    }

    function aiPrompt() {
      var a = state.ans;
      function pick(v) { return v && v.indexOf("不確定") < 0 ? v : ""; }
      var voice = pick(a.voice), parts = [];
      parts.push("請創作一首約 1 分鐘的歌曲片段。");
      if (pick(a.genre)) parts.push("曲風：" + a.genre + "。");
      if (pick(a.mood)) parts.push("情緒：" + a.mood + "。");
      if (voice === "純音樂（不唱歌）") parts.push("純音樂，不要人聲。");
      else if (voice) parts.push("語言與人聲：" + voice.replace("・", "，") + "。");
      parts.push("這是一首送給「" + (a.name || "") + "」（" + (a.to || "") + "）的歌，場合：" + (a.occasion || "") + "。");
      if (a.story) parts.push("歌詞要圍繞這個故事，並自然唱出對方的名字：" + a.story.replace(/\s+/g, " ").trim());
      return parts.join("\n");
    }

    function summary() {
      document.getElementById("wz-fill").style.width = "100%";
      document.getElementById("wz-count").textContent = "最後確認";
      document.getElementById("wz-pct").textContent = "已完成 100%";
      body.textContent = "";
      body.appendChild(el("h1", { cls: "wz-q", text: cfg.summaryTitle || "確認你的內容" }));
      var list = el("dl", { cls: "wz-sum" });
      steps.forEach(function (s) {
        var v = state.ans[s.key];
        var txt = s.type === "contact" ? [v.name, v.email, v.line ? "LINE " + v.line : "", v.deadline].filter(Boolean).join("　") : v;
        list.appendChild(el("dt", { text: s.question }));
        list.appendChild(el("dd", { text: txt }));
      });
      body.appendChild(list);
      if (plans.length) {
        body.appendChild(el("p", { cls: "wz-hint", text: "想做成哪一種完整的歌？（試聽後再決定也可以）" }));
        var pbox = el("div", { cls: "wz-pills" });
        plans.forEach(function (p, i) {
          var b = el("button", { cls: "wz-pill" + (state.plan === i ? " on" : ""), text: p.name + "　" + (p.price || ""), attrs: { type: "button" } });
          b.addEventListener("click", function () {
            state.plan = state.plan === i ? -1 : i;
            Array.prototype.forEach.call(pbox.children, function (x, j) { x.className = "wz-pill" + (state.plan === j ? " on" : ""); });
            refresh();
          });
          pbox.appendChild(b);
        });
        body.appendChild(pbox);
      }
      var send = el("button", { cls: "button", text: "送出需求", attrs: { type: "button" } });
      var mail = el("a", { cls: "button ghost", text: "改用信箱寄出" });
      mail.hidden = true;
      var status = el("p", { cls: "note wz-status" });
      var copy = el("button", { cls: "button ghost", text: "複製內容", attrs: { type: "button" } });
      var back = el("button", { cls: "button ghost", text: "← 修改", attrs: { type: "button" } });
      function refresh() {
        var subject = "【專屬歌曲需求】送給" + (state.ans.name || "");
        var text = "你好，我想做一首專屬歌曲：\n\n" + lines().join("\n") + "\n\n---\n【給 AI 音樂工具的提示詞（製作用）】\n" + aiPrompt();
        mail.setAttribute("href", "mailto:" + (profile.email || "") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text));
        copy._text = text;
      }
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "已複製，可貼到 LINE 或信件"; };
        if (navigator.clipboard) navigator.clipboard.writeText(copy._text).then(done, function () { copy.textContent = "複製失敗，請手動選取上方內容"; });
        else copy.textContent = "此瀏覽器無法複製，請手動選取上方內容";
      });
      back.addEventListener("click", function () { state.i = steps.length - 1; show(); });
      refresh();
      var actions = el("div", { cls: "wz-nav wz-end" }, [back, copy, send, mail]);
      body.appendChild(actions);
      body.appendChild(status);
      var after = el("div");
      after.appendChild(el("p", { cls: "note", text: "送出後，這是你的專屬試聽頁，請先存起來，做好了會出現在這裡：" }));
      after.appendChild(el("p", { cls: "note wz-link" }, [el("a", { text: listenUrl, attrs: { href: listenUrl } })]));
      body.appendChild(after);
      if (cfg.summaryNote) body.appendChild(el("p", { cls: "note", text: cfg.summaryNote }));
      send.addEventListener("click", function () {
        if (!profile.email) { status.textContent = "目前無法線上送出，請用「改用信箱寄出」。"; mail.hidden = false; return; }
        send.disabled = true; send.textContent = "傳送中…"; status.textContent = "";
        var c = state.ans.contact || {};
        var payload = {
          name: c.name || "", email: c.email || "",
          _subject: "【專屬歌曲需求】送給" + (state.ans.name || ""),
          _template: "table", _captcha: "false", _honey: "",
          "專屬試聽頁編號": code,
          "專屬試聽頁網址": listenUrl,
          "需求內容": copy._text
        };
        fetch("https://formsubmit.co/ajax/" + encodeURIComponent(profile.email), {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload),
          signal: (window.AbortController ? (function () { var c = new AbortController(); setTimeout(function () { c.abort(); }, 20000); return c.signal; })() : undefined)
        }).then(function (r) { return r.json(); }).then(function (d) {
          if (d && (d.success === true || d.success === "true")) {
            body.textContent = "";
            body.appendChild(el("h1", { cls: "wz-q", text: "需求已送出！" }));
            body.appendChild(el("p", { cls: "wz-hint", text: "侑良收到後會先為你製作 1 分鐘的試聽。請把下面這個專屬網址存起來，做好了會出現在這裡。" }));
            body.appendChild(el("p", { cls: "note wz-link" }, [el("a", { text: listenUrl, attrs: { href: listenUrl } })]));
            body.appendChild(el("p", { cls: "note" }, [el("a", { text: "回首頁", attrs: { href: "index.html" } })]));
          } else { throw new Error((d && d.message) || "fail"); }
        }).catch(function (err) {
          send.disabled = false; send.textContent = "再試一次";
          status.textContent = "線上送出沒有成功（" + ((err && err.name === "AbortError") ? "連線逾時" : (err && err.message) || "未知原因") + "）。你可以再試一次，或按「改用信箱寄出」（會開啟你的信箱），也可以「複製內容」貼給我們。";
          mail.hidden = false;
        });
      });
      if (cfg.privacy) body.appendChild(el("p", { cls: "note", text: cfg.privacy }));
    }

    if (!steps.length) { body.appendChild(el("p", { cls: "empty", text: "表單整理中。" })); return; }
    show();
  }
})();
