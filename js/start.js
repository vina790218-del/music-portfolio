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
  var configPath = document.body.getAttribute("data-config") || "content/start.json";

  Promise.all([
    loadJSON(configPath),
    loadJSON("content/profile.json").catch(function () { return {}; }),
    loadJSON("content/locations.json").catch(function () { return []; })
  ]).then(function (r) { run(r[0], r[1], r[2]); })
    .catch(function (e) { body.textContent = ""; body.appendChild(el("p", { cls: "error", text: "頁面無法顯示：" + e.message })); });

  function run(cfg, profile, locations) {
    document.getElementById("brand").textContent = profile.studioName || "菜太涼音樂工作室";
    document.getElementById("footer-text").textContent = profile.footer || "";
    var kind = cfg.kind || "song";
    var allSteps = cfg.steps || [];
    var rooms = (Array.isArray(locations) ? locations : []).map(function (l) { return l.name; }).filter(Boolean);
    var code = (function () {
      var abc = "abcdefghjkmnpqrstuvwxyz23456789", a = new Uint8Array(10), o = "";
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var k = 0; k < a.length; k++) o += abc[a[k] % abc.length];
      return o;
    })();
    var listenUrl = new URL("listen.html?id=" + code, location.href).href;
    var state = { i: 0, ans: {}, mode: "q", next: null, isTextarea: false };
    var top = document.getElementById("wz-top"), bar = document.getElementById("wz-bar");

    function isShown(s) {
      if (!s.showIf) return true;
      var v = state.ans[s.showIf.key];
      if (s.showIf.equals != null) return v === s.showIf.equals;
      if (s.showIf.notEquals != null) return v !== s.showIf.notEquals;
      return true;
    }
    function steps() { return allSteps.filter(isShown); }
    function optionsOf(s) {
      var out = [];
      (s.options || []).forEach(function (o) { if (o === "ROOMS") out = out.concat(rooms); else out.push(o); });
      return out;
    }

    function progress() {
      var n = steps().length;
      top.hidden = bar.hidden = false;
      document.getElementById("wz-count").textContent = "第 " + (state.i + 1) + " 步，共 " + n + " 步";
      var pct = Math.round(((state.i + 1) / n) * 100);
      document.getElementById("wz-pct").textContent = "已完成 " + pct + "%";
      document.getElementById("wz-fill").style.width = pct + "%";
    }

    function valid(s) {
      if (s.type === "voice") { var vc = state.ans[s.key]; return !vc || !!vc.consent; }
      if (s.optional) return true;
      var v = state.ans[s.key];
      if (s.type === "contact") return v && v.name && (v.email || v.line);
      if (Array.isArray(v)) return v.length > 0;
      return typeof v === "string" ? v.trim().length > 0 : !!v;
    }

    function nav(s, update) {
      var st = steps(), last = state.i === st.length - 1;
      var next = el("button", { cls: "button", text: last ? "完成，看摘要 →" : (s.optional ? "下一步（可略過）→" : "下一步 →"), attrs: { type: "button" } });
      var back = el("button", { cls: "button ghost", text: "← 上一步", attrs: { type: "button" } });
      back.hidden = state.i === 0;
      next.addEventListener("click", function () {
        if (!valid(s)) return;
        if (last) summary(); else { state.i++; show(); }
      });
      back.addEventListener("click", function () { state.i--; show(); });
      var row = el("div", { cls: "wz-nav" }, [back, next]);
      update.fn = function () { next.disabled = !valid(s); };
      update.fn();
      state.next = next;
      return row;
    }

    function extOf(type) {
      if (/mp4|m4a|aac/.test(type)) return "m4a";
      if (/ogg/.test(type)) return "ogg";
      if (/mpeg|mp3/.test(type)) return "mp3";
      if (/wav/.test(type)) return "wav";
      return "webm";
    }
    function fmtSec(n) { n = Math.max(0, Math.round(n)); return Math.floor(n / 60) + ":" + ("0" + (n % 60)).slice(-2); }
    var MAX_SEC = 60, MAX_MB = 10;

    function setClip(key, blob, label, filename) {
      var old = state.ans[key];
      if (old && old.url) URL.revokeObjectURL(old.url);
      state.ans[key] = blob ? { blob: blob, url: URL.createObjectURL(blob), label: label, filename: filename, consent: old ? old.consent : false } : null;
    }

    function buildVoice(s, main, update) {
      var key = s.key;
      var status = el("p", { cls: "note" });
      function say(t, bad) { status.textContent = t; status.style.color = bad ? "var(--error)" : "var(--accent)"; }
      var audio = el("audio", { attrs: { controls: "", preload: "metadata" } });
      var recBtn = el("button", { cls: "button", text: "● 開始錄音", attrs: { type: "button" } });
      var fileInput = el("input", { attrs: { type: "file", accept: "audio/*", hidden: "" } });
      var upBtn = el("button", { cls: "button ghost", text: "上傳音檔", attrs: { type: "button" } });
      var clearBtn = el("button", { cls: "button ghost", text: "刪除，重新錄製", attrs: { type: "button" } });
      var consentBox = el("input", { attrs: { type: "checkbox", id: "wz-consent" } });
      var consent = el("label", { cls: "wz-consent", attrs: { "for": "wz-consent" } }, [consentBox, el("span", { text: s.consentText || "這是我本人的聲音，或已取得本人同意，僅用於製作我的這首歌。" })]);
      var preview = el("div", { cls: "wz-voice-preview" }, [audio, clearBtn, consent]);
      var recorder = null, chunks = [], timer = null, startedAt = 0, stream = null;

      function refresh() {
        var vc = state.ans[key];
        preview.hidden = !vc;
        if (vc) { audio.src = vc.url; consentBox.checked = !!vc.consent; }
        if (update.fn) update.fn();
      }
      function stopTracks() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } }
      function finish() {
        clearInterval(timer);
        recBtn.textContent = "● 開始錄音"; recBtn.className = "button";
        stopTracks();
        var type = (recorder && recorder.mimeType) || "audio/webm";
        var blob = new Blob(chunks, { type: type });
        var secs = (Date.now() - startedAt) / 1000;
        recorder = null;
        if (blob.size > MAX_MB * 1024 * 1024) { say("錄音檔太大，請縮短一點再錄。", true); return; }
        setClip(key, blob, "錄音 " + fmtSec(secs), "我的聲音." + extOf(type));
        say("錄好了，可以按播放聽聽看。不滿意可以刪除重錄。");
        refresh();
      }
      recBtn.addEventListener("click", function () {
        if (recorder) { recorder.stop(); return; }
        if (!navigator.mediaDevices || !window.MediaRecorder) { say("這個瀏覽器無法直接錄音，請改用「上傳音檔」。", true); return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
          stream = st; chunks = [];
          recorder = new MediaRecorder(st);
          recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          recorder.onstop = finish;
          recorder.start();
          startedAt = Date.now();
          recBtn.className = "button wz-rec";
          recBtn.textContent = "■ 停止錄音　0:00";
          say("錄音中，隨便講什麼話都可以。最長 " + MAX_SEC + " 秒。");
          timer = setInterval(function () {
            var sec = (Date.now() - startedAt) / 1000;
            recBtn.textContent = "■ 停止錄音　" + fmtSec(sec);
            if (sec >= MAX_SEC && recorder) recorder.stop();
          }, 250);
        }).catch(function () { say("無法使用麥克風。請在瀏覽器允許麥克風權限，或改用「上傳音檔」。", true); });
      });
      upBtn.addEventListener("click", function () { fileInput.click(); });
      fileInput.addEventListener("change", function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        if (f.type && f.type.indexOf("audio") !== 0) { say("請選擇音檔（例如 mp3、m4a、wav）。", true); return; }
        if (f.size > MAX_MB * 1024 * 1024) { say("檔案超過 " + MAX_MB + " MB，請選小一點的檔案。", true); return; }
        setClip(key, f, "上傳：" + f.name, f.name);
        say("已選好音檔，可以按播放聽聽看。");
        fileInput.value = ""; refresh();
      });
      clearBtn.addEventListener("click", function () { setClip(key, null); say(""); refresh(); });
      consentBox.addEventListener("change", function () { if (state.ans[key]) state.ans[key].consent = consentBox.checked; if (update.fn) update.fn(); });

      main.appendChild(el("div", { cls: "wz-voice-actions" }, [recBtn, upBtn, fileInput]));
      main.appendChild(status);
      main.appendChild(preview);
      main.appendChild(el("p", { cls: "note", text: "這一步可以略過。你的聲音檔案不會經過網站，錄好後請下載，用 Email 傳給侑良。" }));
      refresh();
    }

    function show() {
      var s = steps()[state.i];
      progress();
      body.textContent = "";
      body.appendChild(el("h1", { cls: "wz-q", text: s.question }));
      body.appendChild(el("p", { cls: "wz-hint", text: s.hint || (state.i === 0 ? cfg.subtitle || "" : "") }));
      var update = {};
      var main = el("div", { cls: "wz-main" });
      if (s.type === "pills") {
        var box = el("div", { cls: "wz-pills", attrs: { "data-multi": s.multi ? "1" : "0", role: s.multi ? "group" : "radiogroup" } });
        var opts = optionsOf(s);
        var other = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "40", placeholder: "請寫下來" } });
        other.hidden = true;
        opts.forEach(function (o) {
          var b = el("button", { cls: "wz-pill", text: o, attrs: { type: "button" } });
          var cur = state.ans[s.key];
          if (s.multi) { if (Array.isArray(cur) && cur.indexOf(o) >= 0) b.className += " on"; }
          else if (cur === o || (o === "其他" && cur && opts.indexOf(cur) < 0)) b.className += " on";
          b.addEventListener("click", function () {
            if (s.multi) {
              var arr = state.ans[s.key] = Array.isArray(state.ans[s.key]) ? state.ans[s.key] : [];
              var i = arr.indexOf(o);
              if (i >= 0) { arr.splice(i, 1); b.className = "wz-pill"; } else { arr.push(o); b.className = "wz-pill on"; }
            } else {
              Array.prototype.forEach.call(box.children, function (x) { x.className = "wz-pill"; });
              b.className += " on";
              if (o === "其他") { other.hidden = false; other.focus(); state.ans[s.key] = other.value.trim(); }
              else { other.hidden = true; state.ans[s.key] = o; }
            }
            update.fn();
          });
          box.appendChild(b);
        });
        other.addEventListener("input", function () { state.ans[s.key] = other.value.trim(); update.fn(); });
        var c0 = state.ans[s.key];
        if (!s.multi && c0 && opts.indexOf(c0) < 0) { other.hidden = false; other.value = c0; }
        main.appendChild(box); main.appendChild(other);
        setTimeout(function () { var first = box.querySelector(".wz-pill.on") || box.querySelector(".wz-pill"); if (first && document.activeElement === document.body) first.focus({ preventScroll: true }); }, 0);
      } else if (s.type === "text" || s.type === "textarea") {
        var f = s.type === "text"
          ? el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "80", placeholder: s.placeholder || "" } })
          : el("textarea", { cls: "wz-input", attrs: { rows: "6", maxlength: String(s.max || 600), placeholder: s.placeholder || "" } });
        f.value = state.ans[s.key] || "";
        f.addEventListener("input", function () { state.ans[s.key] = f.value; update.fn(); });
        main.appendChild(f);
        setTimeout(function () { if (document.activeElement === document.body) f.focus({ preventScroll: true }); }, 0);
      } else if (s.type === "voice") {
        buildVoice(s, main, update);
      } else if (s.type === "contact") {
        var c = state.ans[s.key] = state.ans[s.key] || {};
        var defs = { name: ["你的稱呼", "text"], email: ["Email", "email"], line: ["LINE ID 或手機（選填，Email 擇一即可）", "text"], deadline: ["希望的交件時間（選填）", "text"] };
        (s.fields || ["name", "email", "line", "deadline"]).forEach(function (k) {
          var d = defs[k];
          var inp = el("input", { cls: "wz-input", attrs: { type: d[1], maxlength: "80", placeholder: d[0], "aria-label": d[0] } });
          inp.value = c[k] || "";
          inp.addEventListener("input", function () { c[k] = inp.value.trim(); update.fn(); });
          main.appendChild(inp);
        });
        setTimeout(function () { var f1 = main.querySelector("input"); if (f1 && document.activeElement === document.body) f1.focus({ preventScroll: true }); }, 0);
      }
      body.appendChild(main);
      state.mode = "q";
      state.isTextarea = s.type === "textarea";
      body.appendChild(nav(s, update));
      body.appendChild(el("p", { cls: "note wz-keyhint", text: s.type === "textarea" ? "按 Ctrl + Enter（Mac：⌘ + Enter）前往下一步" : (s.type === "pills" ? (s.multi ? "用 ← → 移動，空白鍵選取，Enter 前往下一步" : "用 ← → 移動並選取，Enter 前往下一步") : "按 Enter 前往下一步") }));
    }

    function answerText(s) {
      var v = state.ans[s.key];
      if (s.type === "voice") return v ? "有（" + (v.label || "音檔") + "；音檔不會經過網站，客人會另外傳送給你）" : "未提供";
      if (s.type === "contact") {
        v = v || {};
        return [v.name, v.email, v.line ? "LINE／手機 " + v.line : "", v.deadline ? "交件：" + v.deadline : ""].filter(Boolean).join("　");
      }
      if (Array.isArray(v)) return v.join("、") || "未填";
      return (v && String(v).trim()) || "未填";
    }

    function lines() {
      var out = [];
      steps().forEach(function (s) { out.push(s.question + " " + answerText(s)); });
      if (kind === "song") out.push("專屬試聽頁編號：" + code);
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

    function subjectText() {
      var c = state.ans.contact || {};
      if (kind === "guitar") return "【吉他教學詢問】" + (c.name || "") + "／" + (state.ans.mode || "");
      return "【專屬歌曲需求】送給" + (state.ans.name || "");
    }
    function fullText() {
      if (kind === "guitar") return "你好，我想詢問吉他教學：\n\n" + lines().join("\n");
      return "你好，我想做一首專屬歌曲：\n\n" + lines().join("\n") + "\n\n---\n【給 AI 音樂工具的提示詞（製作用）】\n" + aiPrompt();
    }

    function summary() {
      state.mode = "summary";
      document.getElementById("wz-fill").style.width = "100%";
      document.getElementById("wz-count").textContent = "最後確認";
      document.getElementById("wz-pct").textContent = "已完成 100%";
      body.textContent = "";
      body.appendChild(el("h1", { cls: "wz-q", text: cfg.summaryTitle || "確認你的內容" }));
      var list = el("dl", { cls: "wz-sum" });
      steps().forEach(function (s) {
        list.appendChild(el("dt", { text: s.question }));
        list.appendChild(el("dd", { text: answerText(s) }));
      });
      body.appendChild(list);
      var send = el("button", { cls: "button", text: "送出表單", attrs: { type: "button" } });
      var mailA = el("a", { cls: "button", text: "用信件程式寄出" });
      var mail = el("a", { cls: "button", text: "用 Gmail 寄出", attrs: { target: "_blank", rel: "noopener" } });
      mailA.hidden = true; mail.hidden = true;
      var status = el("p", { cls: "note wz-status" });
      var copy = el("button", { cls: "button ghost", text: "複製內容", attrs: { type: "button" } });
      var back = el("button", { cls: "button ghost", text: "← 修改", attrs: { type: "button" } });
      copy._text = fullText();
      var subj = encodeURIComponent(subjectText()), txt = encodeURIComponent(copy._text), to = profile.email || "";
      mailA.setAttribute("href", "mailto:" + to + "?subject=" + subj + "&body=" + txt);
      mail.setAttribute("href", "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to) + "&su=" + subj + "&body=" + txt);
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "已複製，可貼到 LINE 或信件"; };
        if (navigator.clipboard) navigator.clipboard.writeText(copy._text).then(done, function () { copy.textContent = "複製失敗，請手動選取上方內容"; });
        else copy.textContent = "此瀏覽器無法複製，請手動選取上方內容";
      });
      back.addEventListener("click", function () { state.i = steps().length - 1; show(); });
      var lineBtn = window.LineQR && window.LineQR.make(profile);
      body.appendChild(el("div", { cls: "wz-nav wz-end" }, [back, copy, send, mailA, mail, lineBtn]));
      body.appendChild(status);
      send.addEventListener("click", function () {
        status.style.color = "var(--accent)";
        status.textContent = "";
        var showMore = function () { mailA.hidden = false; mail.hidden = false; };
        if (!window.SendForm || !window.SendForm.enabled(profile)) { status.textContent = "目前無法線上送出，請改用「用信件程式寄出」或「用 Gmail 寄出」。"; showMore(); return; }
        send.disabled = true; send.textContent = "傳送中…";
        var c = state.ans.contact || {};
        var fieldsOut = {};
        steps().forEach(function (st) { if (st.type !== "contact") fieldsOut[st.question] = answerText(st); });
        if (kind === "song") { fieldsOut["專屬試聽頁網址"] = listenUrl; fieldsOut["給 AI 音樂工具的提示詞"] = aiPrompt(); }
        window.SendForm.send(profile, { subject: subjectText(), name: c.name || "", email: c.email || "", fields: Object.assign({ "稱呼": c.name || "", "Email": c.email || "", "LINE／手機": c.line || "未填" }, fieldsOut) })
          .then(function () {
            top.hidden = bar.hidden = true;
            body.textContent = "";
            body.appendChild(el("h1", { cls: "wz-q", text: cfg.successTitle || "已送出！" }));
            body.appendChild(el("p", { cls: "wz-hint", text: cfg.successText || "我收到後會盡快回覆你。" }));
            if (kind === "song") body.appendChild(el("p", { cls: "note wz-link" }, [el("a", { text: listenUrl, attrs: { href: listenUrl } })]));
            var cl = allSteps.filter(function (x) { return x.type === "voice" && state.ans[x.key]; });
            cl.forEach(function (x) {
              var vc = state.ans[x.key];
              body.appendChild(el("p", { cls: "note", text: "你提供了自己的聲音（" + vc.label + "）。音檔不會經過網站，請下載後，用 Email 傳給侑良" + (profile.email ? "：" + profile.email : "") + "。" }));
              body.appendChild(el("a", { cls: "button ghost", text: "下載我的聲音檔", attrs: { href: vc.url, download: vc.filename || "我的聲音" } }));
            });
            body.appendChild(el("p", { cls: "note" }, [el("a", { text: "回首頁", attrs: { href: "index.html" } })]));
          })
          .catch(function (err) {
            send.disabled = false; send.textContent = "再試一次";
            status.style.color = "var(--error)";
            status.textContent = "線上送出沒有成功（" + ((err && err.message) || "未知原因") + "）。可以再試一次，或改用「用信件程式寄出」「用 Gmail 寄出」，也可以「複製內容」貼給我們。";
            showMore();
          });
      });
      var clipKeys = allSteps.filter(function (x) { return x.type === "voice" && state.ans[x.key]; });
      function clipBlock() {
        var box = el("div", { cls: "wz-clip" });
        clipKeys.forEach(function (x) {
          var vc = state.ans[x.key];
          box.appendChild(el("p", { cls: "note", text: "你提供了自己的聲音（" + vc.label + "）。音檔不會經過網站，請下載後，用 Email 傳給侑良" + (profile.email ? "：" + profile.email : "") + "。" }));
          box.appendChild(el("a", { cls: "button ghost", text: "下載我的聲音檔", attrs: { href: vc.url, download: vc.filename || "我的聲音" } }));
        });
        return box;
      }
      if (clipKeys.length) body.appendChild(clipBlock());
      if (kind === "song") {
        body.appendChild(el("p", { cls: "note", text: "送出後，這是你的專屬試聽頁，請先存起來，做好了會出現在這裡：" }));
        body.appendChild(el("p", { cls: "note wz-link" }, [el("a", { text: listenUrl, attrs: { href: listenUrl } })]));
      }
      if (cfg.summaryNote) body.appendChild(el("p", { cls: "note", text: cfg.summaryNote }));
      if (cfg.privacy) body.appendChild(el("p", { cls: "note", text: cfg.privacy }));
    }

    document.addEventListener("keydown", function (e) {
      if (state.mode !== "q" || e.isComposing) return;
      var t = e.target;
      if (!t || t.tagName !== "BUTTON" || t.className.indexOf("wz-pill") < 0 || !t.parentNode) return;
      var dir = (e.key === "ArrowRight" || e.key === "ArrowDown") ? 1 : (e.key === "ArrowLeft" || e.key === "ArrowUp") ? -1 : 0;
      if (!dir) return;
      var pills = Array.prototype.slice.call(t.parentNode.querySelectorAll(".wz-pill"));
      var i = pills.indexOf(t), n = pills[(i + dir + pills.length) % pills.length];
      e.preventDefault();
      n.focus();
      if (t.parentNode.getAttribute("data-multi") !== "1") n.click(); // 單選：移動就是選取
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return; // 中文輸入法選字時的 Enter 不處理
      if (state.mode !== "q" || !state.next || state.next.disabled) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === "TEXTAREA" && !(e.ctrlKey || e.metaKey)) return; // 長文字框：Enter 正常換行
      if (tag === "A") return;
      if (tag === "BUTTON" && t.className.indexOf("wz-pill") < 0) return;
      if (tag === "BUTTON" && t.parentNode && t.parentNode.getAttribute("data-multi") !== "1" && t.className.indexOf(" on") < 0) return; // 單選：這個還沒選，Enter 就是選它
      e.preventDefault();
      state.next.click();
    });

    if (!allSteps.length) { body.appendChild(el("p", { cls: "empty", text: "表單整理中。" })); return; }
    show();
  }
})();
