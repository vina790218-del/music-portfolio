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
  function loadJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("not found");
      return res.json();
    });
  }
  var body = document.getElementById("listen-body");
  function msg(t) { body.textContent = ""; body.appendChild(el("p", { cls: "empty", text: t })); }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }

  var id = new URLSearchParams(location.search).get("id") || "";
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) { msg("找不到這首歌，請確認網址是否完整。"); return; }

  function setChrome(profile) {
    document.getElementById("brand").textContent = profile.studioName || "菜太涼音樂工作室";
    document.getElementById("footer-text").textContent = profile.footer || "";
  }

  function player(versions) {
    var audio = el("audio", { attrs: { preload: "metadata", src: versions[0].audio } });
    var btn = el("button", { cls: "lp-btn", attrs: { type: "button", "aria-label": "播放" } }, [el("span", { cls: "lp-icon" })]);
    var state = el("p", { cls: "lp-state", text: "點一下開始試聽" });
    var bar = el("div", { cls: "lp-bar", attrs: { role: "progressbar" } }, [el("div")]);
    var cur = el("span", { text: "0:00" }), dur = el("span", { text: "" });
    var wrap = el("div", { cls: "lp" }, [btn, state, bar, el("div", { cls: "lp-time" }, [cur, dur]), audio]);
    function sync() {
      var playing = !audio.paused;
      wrap.className = "lp" + (playing ? " playing" : "");
      btn.setAttribute("aria-label", playing ? "暫停" : "播放");
      state.textContent = playing ? "播放中" : (audio.currentTime > 0 && !audio.ended ? "已暫停" : "點一下開始試聽");
    }
    btn.addEventListener("click", function () { if (audio.paused) audio.play(); else audio.pause(); });
    ["play", "pause", "ended"].forEach(function (e) { audio.addEventListener(e, sync); });
    audio.addEventListener("loadedmetadata", function () { dur.textContent = fmt(audio.duration) + " 試聽"; });
    audio.addEventListener("timeupdate", function () {
      cur.textContent = fmt(audio.currentTime);
      if (audio.duration) bar.firstChild.style.width = (audio.currentTime / audio.duration * 100) + "%";
    });
    bar.addEventListener("click", function (e) {
      if (!audio.duration) return;
      var r = bar.getBoundingClientRect();
      audio.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * audio.duration;
    });
    var box = el("div", null, [wrap]);
    if (versions.length > 1) {
      var tabs = el("div", { cls: "listen-tabs" });
      versions.forEach(function (v, i) {
        var b = el("button", { cls: i ? "" : "on", text: v.label || "版本 " + (i + 1), attrs: { type: "button" } });
        b.addEventListener("click", function () {
          audio.pause(); audio.src = v.audio; bar.firstChild.style.width = "0";
          Array.prototype.forEach.call(tabs.children, function (x) { x.className = ""; });
          b.className = "on"; sync();
        });
        tabs.appendChild(b);
      });
      box.insertBefore(tabs, wrap);
    }
    return box;
  }

  Promise.all([
    loadJSON("content/listens/" + id + ".json"),
    loadJSON("content/pricing.json").catch(function () { return { plans: [] }; }),
    loadJSON("content/profile.json").catch(function () { return {}; })
  ]).then(function (r) {
    var song = r[0], pricing = r[1], profile = r[2];
    setChrome(profile);
    var versions = (song.versions || []).filter(function (v) { return v.audio && /^media\/listens\//.test(v.audio); });
    if (!song.title || !versions.length) throw new Error("bad");
    document.title = song.title + "｜菜太涼音樂工作室";

    body.textContent = "";
    body.appendChild(el("p", { cls: "listen-tag", text: song.tag || "試聽 1 分鐘" }));
    var cover = el("div", { cls: "listen-cover" });
    if (song.cover && /^media\/listens\//.test(song.cover)) cover.appendChild(el("img", { attrs: { src: song.cover, alt: song.title + " 封面" } }));
    else cover.appendChild(el("span", { text: "♪" }));
    body.appendChild(cover);
    body.appendChild(el("h1", { cls: "listen-title", text: song.title }));
    if (song.forName) body.appendChild(el("p", { cls: "listen-for", text: "專為 " + song.forName + " 打造的歌曲" }));
    body.appendChild(player(versions));
    body.appendChild(el("p", { cls: "note listen-note", text: song.note || "此為 AI 輔助製作的試聽示範。「解鎖完整歌曲」與「下載送人」為 AI 輔助製作；「專業錄製」為真樂器錄製。" }));

    if (Array.isArray(song.lyrics) && song.lyrics.length) {
      var d = el("details", { cls: "listen-lyrics" }, [el("summary", { text: "歌詞" })]);
      song.lyrics.forEach(function (l) { d.appendChild(el("p", { text: l })); });
      body.appendChild(d);
    }

    var plans = Array.isArray(pricing.plans) ? pricing.plans : [];
    if (!plans.length) return;
    var sel = 0;
    plans.forEach(function (p, i) { if (p.featured && sel === 0) sel = i; });

    body.appendChild(el("h2", { cls: "listen-h2", text: "喜歡嗎？解鎖完整歌曲" }));
    var grid = el("div", { cls: "listen-plans" });
    var summary = el("div", { cls: "listen-summary" });
    body.appendChild(grid);
    body.appendChild(summary);

    function href(p) {
      var pay = typeof p.payUrl === "string" && /^https:\/\//.test(p.payUrl) ? p.payUrl : "";
      if (pay) return { url: pay, pay: true };
      var url = profile.line && /^https?:\/\//.test(profile.line) ? profile.line :
        (profile.email ? "mailto:" + profile.email + "?subject=" + encodeURIComponent("我要做這首歌：" + song.title + "／" + p.name) : "index.html#contact");
      return { url: url, pay: false };
    }

    function draw() {
      grid.textContent = "";
      plans.forEach(function (p, i) {
        var b = el("button", { cls: "listen-plan" + (i === sel ? " on" : ""), attrs: { type: "button", "aria-pressed": i === sel ? "true" : "false" } }, [
          el("span", { cls: "lp-check" }),
          el("span", { cls: "lp-plan-main" }, [el("strong", { text: p.name }), p.tagline ? el("span", { cls: "note", text: p.tagline }) : null]),
          el("span", { cls: "listen-price", text: p.price || "" })
        ]);
        b.addEventListener("click", function () { sel = i; draw(); });
        grid.appendChild(b);
      });
      var p = plans[sel], h = href(p);
      summary.textContent = "";
      summary.appendChild(el("h3", { text: "訂單摘要" }));
      summary.appendChild(el("div", { cls: "ls-row" }, [el("span", { text: "專為 " + (song.forName || "你") + " 客製的歌曲《" + song.title + "》" }), el("strong", { text: p.price || "" })]));
      summary.appendChild(el("div", { cls: "ls-row" }, [el("span", { text: "方案：" + p.name }), el("span", { cls: "note", text: "" })]));
      summary.appendChild(el("a", { cls: "button cta-big", text: h.pay ? "確認並前往付款 →" : "我要這個方案 →", attrs: { href: h.url } }));
      if (!h.pay) summary.appendChild(el("p", { cls: "note", text: "按下後會開啟信件（或 LINE），跟我們確認付款方式。" }));
    }
    draw();
  }).catch(function () {
    if (!/^[a-z2-9]{10}$/.test(id)) { msg("找不到這首歌，請確認網址是否完整。"); return; }
    waiting();
  });

  function waiting() {
    body.textContent = "";
    body.appendChild(el("h1", { cls: "listen-title", text: "你的歌曲正在誕生。" }));
    body.appendChild(el("p", { cls: "listen-for", text: "試聽準備好就會出現在這個頁面，請先把網址存起來，晚點再回來看。" }));
    body.appendChild(el("div", { cls: "listen-wait" }, [el("span", { text: "♪ 製作中…" })]));
    body.appendChild(el("p", { cls: "note", text: "如果很久都沒有出現，請用 Email 或 LINE 跟我們聯絡，並附上這個網址。" }));
    loadJSON("content/profile.json").then(function (profile) {
      setChrome(profile);
      var m = /^https:\/\/open\.spotify\.com\/(playlist|album|track|artist)\/([A-Za-z0-9]+)/.exec(profile.spotifyUrl || "");
      if (m) {
        body.appendChild(el("h2", { cls: "listen-h2", text: "等待期間，聽聽侑良的作品" }));
        body.appendChild(el("iframe", { cls: "listen-spotify", attrs: { src: "https://open.spotify.com/embed/" + m[1] + "/" + m[2] + "?theme=0", title: "Spotify 作品歌單", height: "380", loading: "lazy", allow: "encrypted-media; clipboard-write" } }));
      }
    }).catch(function () {});
    setInterval(function () {
      loadJSON("content/listens/" + id + ".json").then(function () { location.reload(); }).catch(function () {});
    }, 60000);
  }
})();
