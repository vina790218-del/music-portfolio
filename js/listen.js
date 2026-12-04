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

  var id = new URLSearchParams(location.search).get("id") || "";
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) { msg("找不到這首歌，請確認網址是否完整。"); return; }

  Promise.all([
    loadJSON("content/listens/" + id + ".json"),
    loadJSON("content/pricing.json").catch(function () { return { plans: [] }; }),
    loadJSON("content/profile.json").catch(function () { return {}; })
  ]).then(function (r) {
    var song = r[0], pricing = r[1], profile = r[2];
    document.getElementById("brand").textContent = profile.studioName || "菜太涼音樂工作室";
    document.getElementById("footer-text").textContent = profile.footer || "";
    var versions = (song.versions || []).filter(function (v) { return v.audio && /^media\/listens\//.test(v.audio); });
    if (!song.title || !versions.length) throw new Error("bad");
    document.title = song.title + "｜菜太涼音樂工作室";

    body.textContent = "";
    if (song.tag) body.appendChild(el("p", { cls: "listen-tag", text: song.tag }));
    var cover = el("div", { cls: "listen-cover" });
    if (song.cover && /^media\/listens\//.test(song.cover)) {
      cover.appendChild(el("img", { attrs: { src: song.cover, alt: song.title + " 封面" } }));
    } else {
      cover.appendChild(el("span", { text: "♪" }));
    }
    body.appendChild(cover);
    body.appendChild(el("h1", { cls: "listen-title", text: song.title }));
    if (song.forName) body.appendChild(el("p", { cls: "listen-for", text: "為 " + song.forName + " 創作的歌" }));

    var audio = el("audio", { attrs: { controls: "", preload: "none", src: versions[0].audio } });
    if (versions.length > 1) {
      var tabs = el("div", { cls: "listen-tabs" });
      versions.forEach(function (v, i) {
        var b = el("button", { cls: i ? "" : "on", text: v.label || "版本 " + (i + 1), attrs: { type: "button" } });
        b.addEventListener("click", function () {
          audio.pause(); audio.src = v.audio;
          Array.prototype.forEach.call(tabs.children, function (x) { x.className = ""; });
          b.className = "on";
        });
        tabs.appendChild(b);
      });
      body.appendChild(tabs);
    }
    body.appendChild(audio);
    if (song.note) body.appendChild(el("p", { cls: "note listen-note", text: song.note }));

    if (Array.isArray(song.lyrics) && song.lyrics.length) {
      var d = el("details", { cls: "listen-lyrics" }, [el("summary", { text: "歌詞" })]);
      song.lyrics.forEach(function (l) { d.appendChild(el("p", { text: l })); });
      body.appendChild(d);
    }

    var plans = Array.isArray(pricing.plans) ? pricing.plans : [];
    if (plans.length) {
      body.appendChild(el("h2", { cls: "listen-h2", text: "喜歡嗎？選一個方案，做成完整的歌" }));
      var grid = el("div", { cls: "listen-plans" });
      plans.forEach(function (p) {
        var pay = typeof p.payUrl === "string" && /^https:\/\//.test(p.payUrl) ? p.payUrl : "";
        var href = pay || (profile.line && /^https?:\/\//.test(profile.line) ? profile.line :
          (profile.email ? "mailto:" + profile.email + "?subject=" + encodeURIComponent("我要做這首歌：" + song.title + "／" + p.name) : "index.html#contact"));
        grid.appendChild(el("div", { cls: "listen-plan" }, [
          el("div", null, [el("strong", { text: p.name }), el("span", { cls: "note", text: p.tagline ? " " + p.tagline : "" })]),
          el("span", { cls: "listen-price", text: p.price || "" }),
          el("a", { cls: "button" + (p.featured ? "" : " ghost"), text: pay ? "滿意，前往付款" : "我要這個方案", attrs: { href: href } })
        ]));
      });
      body.appendChild(grid);
    }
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
      document.getElementById("brand").textContent = profile.studioName || "菜太涼音樂工作室";
      document.getElementById("footer-text").textContent = profile.footer || "";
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
