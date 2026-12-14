(function () {
  "use strict";

  // ---------- 小工具 ----------
  function el(tag, opts, children) {
    var node = document.createElement(tag);
    opts = opts || {};
    if (opts.text != null) node.textContent = opts.text;
    if (opts.cls) node.className = opts.cls;
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (k) { node.setAttribute(k, opts.attrs[k]); });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function loadJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("讀不到 " + path + "（" + res.status + "）");
      return res.json().catch(function () {
        throw new Error(path + " 的格式有誤，請檢查逗號與引號");
      });
    });
  }

  function isSafeUrl(url) {
    return /^(https?:\/\/|mailto:|media\/)/.test(url);
  }

  function showError(container, message) {
    container.textContent = "";
    container.appendChild(el("p", { cls: "error", text: "這個區塊無法顯示：" + message }));
  }

  function showEmpty(container, message) {
    container.textContent = "";
    container.appendChild(el("p", { cls: "empty", text: message }));
  }

  function requireFields(item, fields, label) {
    fields.forEach(function (f) {
      if (!item[f]) throw new Error(label + " 缺少必填欄位「" + f + "」");
    });
  }

  function guard(containerId, fn) {
    var container = document.getElementById(containerId);
    try {
      fn(container);
    } catch (e) {
      showError(container, e.message);
    }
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
    facebook: [
      { tag: "path", attrs: { fill: "currentColor", d: "M13.6 21v-8h2.7l.5-3.2h-3.2V7.9c0-.9.4-1.7 1.8-1.7H17V3.4c-.3 0-1.3-.2-2.5-.2-2.5 0-4.1 1.5-4.1 4.2v2.4H7.7V13h2.7v8h3.2z" } }
    ],
    instagram: [
      { tag: "rect", attrs: { x: "3.5", y: "3.5", width: "17", height: "17", rx: "5", fill: "none", stroke: "currentColor", "stroke-width": "2" } },
      { tag: "circle", attrs: { cx: "12", cy: "12", r: "4", fill: "none", stroke: "currentColor", "stroke-width": "2" } },
      { tag: "circle", attrs: { cx: "17.2", cy: "6.8", r: "1.2", fill: "currentColor" } }
    ]
  };

  function renderSocial(profile) {
    var box = document.getElementById("social");
    var items = [
      { key: "facebook", url: profile.facebookUrl, label: "Facebook" },
      { key: "instagram", url: profile.instagramUrl, label: "Instagram" }
    ].filter(function (i) { return i.url && /^https:\/\//.test(i.url); });
    box.textContent = "";
    items.forEach(function (i) {
      var a = el("a", { attrs: { href: i.url, target: "_blank", rel: "noopener", "aria-label": i.label, title: i.label } });
      a.appendChild(svgIcon(ICONS[i.key]));
      box.appendChild(a);
    });
    box.hidden = !items.length;
  }

  // ---------- 各區塊 ----------
  function renderHero(profile) {
    requireFields(profile, ["name"], "profile.json");
    document.getElementById("hero-name").textContent = profile.name;
    document.getElementById("hero-role").textContent = profile.role || "";
    document.getElementById("hero-tagline").textContent = profile.tagline || "";
    var tn = document.getElementById("hero-teaching");
    if (tn && profile.teachingNote) { tn.textContent = profile.teachingNote; tn.hidden = false; }
    document.getElementById("brand").textContent = profile.studioName || profile.name;
    document.getElementById("footer-text").textContent = profile.footer || "";
    renderSocial(profile);
    var heroCta = document.getElementById("hero-cta");
    var heroLine = window.LineQR && window.LineQR.make(profile);
    if (heroCta && heroLine) { heroLine.className = "button ghost hero-line"; heroCta.parentNode.appendChild(heroLine); }
    var fig = document.getElementById("hero-photo");
    if (profile.heroPhoto && isSafeUrl(profile.heroPhoto)) {
      fig.textContent = "";
      fig.appendChild(el("img", { attrs: { src: profile.heroPhoto, alt: profile.heroPhotoAlt || profile.name } }));
      fig.hidden = false;
    }
  }

  function renderAwards(container, awards) {
    if (!Array.isArray(awards)) throw new Error("awards.json 必須是清單 [ ]");
    if (!awards.length) return showEmpty(container, "整理中。");
    var list = el("ul", { cls: "award-list" });
    var photo = null;
    awards.forEach(function (a, i) {
      if (!photo && a.photo && isSafeUrl(a.photo)) photo = a;
      requireFields(a, ["award"], "awards.json 第 " + (i + 1) + " 筆");
      var detail = [a.award, a.category, a.work ? "《" + a.work + "》" : "", a.result]
        .filter(Boolean).join("　");
      var li = el("li", null, [
        el("span", { cls: "award-year", text: a.year || "—" }),
        el("span", { text: detail })
      ]);
      list.appendChild(li);
    });
    container.textContent = "";
    if (photo) {
      var grid = el("div", { cls: "award-grid" }, [
        el("figure", { cls: "award-photo" }, [
          el("img", { attrs: { src: photo.photo, alt: photo.photoAlt || photo.award, loading: "lazy" } })
        ]),
        list
      ]);
      container.appendChild(grid);
    } else {
      container.appendChild(list);
    }
  }

  function renderResume(container, resume) {
    if (!resume || !Array.isArray(resume.groups)) throw new Error("resume.json 必須有 groups 清單");
    if (!resume.groups.length) return showEmpty(container, "整理中。");
    container.textContent = "";
    resume.groups.forEach(function (g, i) {
      requireFields(g, ["title"], "resume.json 第 " + (i + 1) + " 組");
      if (!Array.isArray(g.items)) throw new Error("resume.json 第 " + (i + 1) + " 組的 items 必須是清單 [ ]");
      var ul = el("ul", { cls: "resume-list" });
      g.items.forEach(function (t) { ul.appendChild(el("li", { text: t })); });
      container.appendChild(el("div", { cls: "resume-group" }, [el("h3", { text: g.title }), ul]));
    });
  }

  function spotifyEmbed(profile) {
    var url = (profile && profile.spotifyUrl) || "";
    var m = /^https:\/\/open\.spotify\.com\/(playlist|album|track|artist)\/([A-Za-z0-9]+)/.exec(url);
    if (!m) return null;
    var tall = m[1] === "track" ? "152" : "380";
    return el("div", { cls: "spotify-embed" }, [
      el("iframe", {
        attrs: {
          src: "https://open.spotify.com/embed/" + m[1] + "/" + m[2] + "?theme=0",
          title: "Spotify 作品歌單",
          height: tall,
          allow: "encrypted-media; clipboard-write; fullscreen; picture-in-picture",
          loading: "lazy"
        }
      })
    ]);
  }

  function renderWorks(container, works, profile) {
    if (!Array.isArray(works)) throw new Error("works.json 必須是清單 [ ]");
    var embed = spotifyEmbed(profile);
    if (!works.length) {
      container.classList.remove("works-grid");
      if (embed) {
        container.textContent = "";
        container.appendChild(embed);
        return;
      }
      return showEmpty(container, "作品整理中，很快更新。");
    }
    container.textContent = "";
    if (embed) container.appendChild(embed);
    works.forEach(function (w, i) {
      requireFields(w, ["title"], "works.json 第 " + (i + 1) + " 筆");
      var info = el("div", { cls: "work-info" });
      info.appendChild(el("h3", { text: w.title }));
      var meta = [w.artist, w.year].filter(Boolean).join("・");
      if (meta) info.appendChild(el("p", { cls: "work-meta", text: meta }));
      if (Array.isArray(w.roles) && w.roles.length) {
        var tags = el("div", { cls: "tags" });
        w.roles.forEach(function (r) { tags.appendChild(el("span", { cls: "tag", text: r })); });
        info.appendChild(tags);
      }
      if (w.description) info.appendChild(el("p", { text: w.description }));
      if (w.audio && isSafeUrl(w.audio)) {
        info.appendChild(el("audio", { attrs: { controls: "", preload: "none", src: w.audio } }));
      }
      if (w.youtubeId && /^[\w-]{11}$/.test(w.youtubeId)) {
        var link = el("a", {
          text: "在 YouTube 觀看",
          attrs: { href: "https://www.youtube.com/watch?v=" + w.youtubeId, target: "_blank", rel: "noopener" }
        });
        info.appendChild(el("p", { cls: "work-links" }, [link]));
      }
      var card = el("article", { cls: "work" });
      if (w.cover && isSafeUrl(w.cover)) {
        card.appendChild(el("img", { attrs: { src: w.cover, alt: w.title + " 封面", loading: "lazy" } }));
      }
      card.appendChild(info);
      container.appendChild(card);
    });

    // 一次只播一首
    container.addEventListener("play", function (e) {
      container.querySelectorAll("audio").forEach(function (a) {
        if (a !== e.target) a.pause();
      });
    }, true);
  }

  function renderServices(container, services, profile) {
    if (!services || Array.isArray(services) || typeof services !== "object") {
      throw new Error("services.json 必須是 { } 物件");
    }
    var plans = services.plans || [];
    var steps = services.steps || [];
    if (!Array.isArray(plans) || !Array.isArray(steps)) {
      throw new Error("services.json 的 plans 與 steps 必須是清單 [ ]");
    }
    container.textContent = "";
    if (!services.intro && !plans.length && !steps.length) {
      container.appendChild(el("p", { cls: "empty", text: "想把自己的故事變成一首歌？不用會寫歌，由專業編曲人陪你完成。" }));
    } else {
      if (services.intro) container.appendChild(el("p", { cls: "service-intro", text: services.intro }));
      if (plans.length) {
        var grid = el("div", { cls: "plan-grid" });
        plans.forEach(function (p, i) {
          requireFields(p, ["name"], "services.json 方案第 " + (i + 1) + " 筆");
          var card = el("article", { cls: "plan" }, [el("h3", { text: p.name })]);
          if (p.description) card.appendChild(el("p", { text: p.description }));
          if (Array.isArray(p.includes) && p.includes.length) {
            var ul = el("ul");
            p.includes.forEach(function (t) { ul.appendChild(el("li", { text: t })); });
            card.appendChild(ul);
          }
          grid.appendChild(card);
        });
        container.appendChild(grid);
      }
      if (steps.length) {
        var ol = el("ol", { cls: "steps" });
        steps.forEach(function (s, i) {
          requireFields(s, ["title"], "services.json 流程第 " + (i + 1) + " 筆");
          var li = el("li", null, [el("strong", { text: s.title })]);
          if (s.description) li.appendChild(el("span", { text: s.description }));
          ol.appendChild(li);
        });
        container.appendChild(ol);
      }
    }
    container.appendChild(el("a", { cls: "button", text: "寫一首屬於自己的歌 →", attrs: { href: "pricing.html" } }));
  }

  function renderVideoList(container, videos, profile) {
    container.textContent = "";
    var grid = el("div", { cls: "video-grid" });
    videos.forEach(function (v, i) {
      requireFields(v, ["youtubeId"], "videos.json 第 " + (i + 1) + " 筆");
      if (!/^[\w-]{11}$/.test(v.youtubeId)) throw new Error("videos.json 第 " + (i + 1) + " 筆的 youtubeId 格式不對（應為 11 個字元）");
      var title = v.title || "YouTube 影片";
      var btn = el("button", { cls: "video-thumb", attrs: { type: "button", "aria-label": "播放：" + title } }, [
        el("img", { attrs: { src: "https://i.ytimg.com/vi/" + v.youtubeId + "/hqdefault.jpg", alt: "", loading: "lazy" } }),
        el("span", { cls: "play", attrs: { "aria-hidden": "true" } })
      ]);
      var frame = el("div", { cls: "video-frame" }, [btn]);
      btn.addEventListener("click", function () {
        var iframe = el("iframe", {
          attrs: {
            src: "https://www.youtube-nocookie.com/embed/" + v.youtubeId + "?autoplay=1&rel=0",
            title: title,
            allow: "autoplay; accelerometer; encrypted-media; picture-in-picture; fullscreen",
            allowfullscreen: ""
          }
        });
        frame.textContent = "";
        frame.appendChild(iframe);
      });
      grid.appendChild(el("figure", { cls: "video-card" }, [
        frame,
        el("figcaption", { text: title })
      ]));
    });
    container.appendChild(grid);
    if (profile.youtubeChannelUrl && isSafeUrl(profile.youtubeChannelUrl)) {
      container.appendChild(el("p", { cls: "note" }, [
        el("a", { text: "前往 YouTube 頻道", attrs: { href: profile.youtubeChannelUrl, target: "_blank", rel: "noopener" } })
      ]));
    }
  }

  function renderVideos(container, profile, videos) {
    if (Array.isArray(videos) && videos.length) return renderVideoList(container, videos, profile);
    var id = (profile.youtubeChannelId || "").trim();
    if (!id) {
      container.textContent = "";
      if (profile.youtubeChannelUrl && isSafeUrl(profile.youtubeChannelUrl)) {
        container.appendChild(el("p", { text: "影片都放在 YouTube 頻道，歡迎前往觀看。" }));
        container.appendChild(el("a", {
          cls: "button", text: "前往 YouTube 頻道",
          attrs: { href: profile.youtubeChannelUrl, target: "_blank", rel: "noopener" }
        }));
        return;
      }
      return showEmpty(container, "影片整理中，很快更新。");
    }
    if (!/^UC[\w-]{22}$/.test(id)) throw new Error("youtubeChannelId 格式不對，應為 UC 開頭、共 24 個字元");
    container.textContent = "";
    var frame = el("div", { cls: "video-frame" }, [
      el("iframe", {
        attrs: {
          src: "https://www.youtube-nocookie.com/embed/videoseries?list=UU" + id.slice(2),
          title: "YouTube 最新影片",
          allow: "accelerometer; encrypted-media; picture-in-picture; fullscreen",
          allowfullscreen: "",
          loading: "lazy"
        }
      })
    ]);
    container.appendChild(frame);
    if (profile.youtubeChannelUrl && isSafeUrl(profile.youtubeChannelUrl)) {
      container.appendChild(el("p", { cls: "note" }, [
        el("a", { text: "前往 YouTube 頻道", attrs: { href: profile.youtubeChannelUrl, target: "_blank", rel: "noopener" } })
      ]));
    }
  }

  function renderAbout(container, profile) {
    var paras = Array.isArray(profile.about) ? profile.about : [];
    if (!paras.length) return showEmpty(container, "整理中。");
    container.textContent = "";
    var box = el("div", { cls: "about-text" });
    if (profile.studioName) {
      box.appendChild(el("p", { cls: "studio-name", text: profile.studioName }));
      if (profile.studioNameEn) box.appendChild(el("p", { cls: "studio-name-en", text: profile.studioNameEn }));
    }
    paras.forEach(function (p) { box.appendChild(el("p", { text: p })); });
    if (profile.spotifyUrl && isSafeUrl(profile.spotifyUrl)) {
      box.appendChild(el("a", {
        cls: "button ghost", text: "作品連結（Spotify）",
        attrs: { href: profile.spotifyUrl, target: "_blank", rel: "noopener" }
      }));
    }
    var wrap = el("div", { cls: "about-grid" });
    if (profile.portrait && isSafeUrl(profile.portrait)) {
      wrap.appendChild(el("figure", { cls: "portrait" }, [
        el("img", { attrs: { src: profile.portrait, alt: profile.portraitAlt || profile.name, loading: "lazy" } })
      ]));
    }
    wrap.appendChild(box);
    container.appendChild(wrap);
  }

  function renderPhotos(container, photos) {
    if (!Array.isArray(photos)) throw new Error("photos.json 必須是清單 [ ]");
    if (!photos.length) {
      container.closest("section").hidden = true;
      return;
    }
    container.textContent = "";
    var box = el("div", { cls: "gallery" });
    photos.forEach(function (p, i) {
      requireFields(p, ["src"], "photos.json 第 " + (i + 1) + " 筆");
      if (!isSafeUrl(p.src)) throw new Error("photos.json 第 " + (i + 1) + " 筆的 src 路徑不正確");
      var fig = el("figure", null, [
        el("img", { attrs: { src: p.src, alt: p.alt || "現場照片", loading: "lazy" } })
      ]);
      if (p.caption) fig.appendChild(el("figcaption", { cls: "note", text: p.caption }));
      box.appendChild(fig);
    });
    container.appendChild(box);
  }

  function renderLocations(container, locations) {
    if (!Array.isArray(locations)) throw new Error("locations.json 必須是清單 [ ]");
    if (!locations.length) return showEmpty(container, "教學地點整理中，歡迎來信或用 LINE 詢問。");
    container.textContent = "";
    var grid = el("div", { cls: "loc-grid" });
    locations.forEach(function (l, i) {
      requireFields(l, ["name"], "locations.json 第 " + (i + 1) + " 筆");
      var card = el("article", { cls: "loc" }, [el("h3", { text: l.name })]);
      if (l.address) {
        card.appendChild(el("p", { cls: "loc-addr", text: l.address }));
        card.appendChild(el("p", { cls: "work-links" }, [el("a", {
          text: "在 Google 地圖開啟",
          attrs: { href: (l.mapUrl && /^https:\/\//.test(l.mapUrl)) ? l.mapUrl : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(l.address), target: "_blank", rel: "noopener" }
        })]));
      }
      if (Array.isArray(l.subjects) && l.subjects.length) {
        card.appendChild(el("p", { cls: "note", text: "教學項目：" + l.subjects.join("、") }));
      }
      if (l.hours) card.appendChild(el("p", { cls: "note", text: "上課時間：" + l.hours }));
      if (l.note) card.appendChild(el("p", { text: l.note }));
      if (l.url && isSafeUrl(l.url)) {
        card.appendChild(el("p", { cls: "work-links" }, [el("a", { text: "更多資訊", attrs: { href: l.url, target: "_blank", rel: "noopener" } })]));
      }
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }

  function renderContact(container, profile) {
    container.textContent = "";
    var actions = el("div", { cls: "contact-actions" });
    if (profile.email) {
      actions.appendChild(el("a", {
        cls: "button", text: "用 Gmail 寄信",
        attrs: { href: "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(profile.email) + "&su=" + encodeURIComponent("網站來信"), target: "_blank", rel: "noopener" }
      }));
    }
    var lineBtn = window.LineQR && window.LineQR.make(profile, { primary: true });
    if (lineBtn) actions.appendChild(lineBtn);
    container.appendChild(actions);
    if (profile.lineQr && /^media\//.test(profile.lineQr)) {
      container.appendChild(el("figure", { cls: "contact-qr" }, [
        el("img", { attrs: { src: profile.lineQr, alt: "LINE 加好友 QR code", loading: "lazy" } }),
        el("figcaption", { cls: "note", text: "用手機 LINE 掃描 QR code，加入好友" })
      ]));
    }
    if (profile.email) container.appendChild(el("p", { cls: "note", text: profile.email }));
    if (profile.contactNote) container.appendChild(el("p", { cls: "note", text: profile.contactNote }));
  }

  // ---------- 啟動 ----------
  Promise.all([
    loadJSON("content/profile.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/awards.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/works.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/locations.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/services.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/photos.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/resume.json").catch(function (e) { return { __error: e.message }; }),
    loadJSON("content/videos.json").catch(function (e) { return { __error: e.message }; })
  ]).then(function (r) {
    var profile = r[0], awards = r[1], works = r[2], locations = r[3], services = r[4], photos = r[5], resume = r[6], videos = r[7];
    var ids = {
      hero: document.getElementById("hero"),
      about: document.getElementById("about-body"),
      videos: document.getElementById("videos-body"),
      contact: document.getElementById("contact-body")
    };

    if (profile.__error) {
      [ids.about, ids.videos, ids.contact].forEach(function (c) { showError(c, profile.__error); });
    } else {
      try { renderHero(profile); } catch (e) { showError(ids.hero, e.message); }
      guard("about-body", function (c) { renderAbout(c, profile); });
      guard("videos-body", function (c) {
        if (videos.__error) throw new Error(videos.__error);
        renderVideos(c, profile, videos);
      });
      guard("contact-body", function (c) { renderContact(c, profile); });
    }

    guard("awards-body", function (c) {
      if (awards.__error) throw new Error(awards.__error);
      renderAwards(c, awards);
    });
    guard("resume-body", function (c) {
      if (resume.__error) throw new Error(resume.__error);
      renderResume(c, resume);
    });
    guard("works-body", function (c) {
      if (works.__error) throw new Error(works.__error);
      renderWorks(c, works, profile.__error ? {} : profile);
    });
    guard("services-body", function (c) {
      if (services.__error) throw new Error(services.__error);
      renderServices(c, services, profile);
    });
    guard("photos-body", function (c) {
      if (photos.__error) throw new Error(photos.__error);
      renderPhotos(c, photos);
    });
    guard("locations-body", function (c) {
      if (locations.__error) throw new Error(locations.__error);
      renderLocations(c, locations);
    });
  });
})();
