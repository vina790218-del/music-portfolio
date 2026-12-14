(function () {
  "use strict";
  var cta = document.getElementById("hero-cta");
  if (!cta || typeof HTMLDialogElement === "undefined") return;

  function el(tag, opts, children) {
    var n = document.createElement(tag); opts = opts || {};
    if (opts.text != null) n.textContent = opts.text;
    if (opts.cls) n.className = opts.cls;
    if (opts.attrs) Object.keys(opts.attrs).forEach(function (k) { n.setAttribute(k, opts.attrs[k]); });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  var email = "", rooms = [], lineProfile = {};
  Promise.all([
    fetch("content/profile.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).catch(function () { return {}; }),
    fetch("content/locations.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).catch(function () { return []; })
  ]).then(function (r) {
    email = r[0].email || ""; lineProfile = r[0];
    rooms = (Array.isArray(r[1]) ? r[1] : []).map(function (x) { return x.name; }).filter(Boolean);
  });

  var dlg = el("dialog", { cls: "cf-dialog", attrs: { "aria-label": "預約吉他教學" } });
  var box = el("div", { cls: "cf-box" });
  dlg.appendChild(box);
  document.body.appendChild(dlg);

  // 題目：key、標題、選項、是否複選、是否必填
  var QUESTIONS = [
    { key: "age", label: "學習者年齡層", options: ["國小", "國高中生", "大專院校學生", "社會人士"], req: true },
    { key: "type", label: "想學的吉他種類", options: ["民謠木吉他（自彈自唱、指彈）", "電吉他", "古典吉他", "還不確定，想聽老師建議"], req: true },
    { key: "level", label: "目前的吉他程度", options: ["完全零基礎", "略懂一點（會按幾個基本和弦）", "有基礎（學過半年以上）"], req: true },
    { key: "mode", label: "希望的上課方式", options: ["一對一實體課", "線上課程", "都可以"], req: true },
    { key: "room", label: "教學地點", options: "ROOMS", req: false },
    { key: "time", label: "方便上課的時段（可複選）", options: ["平日白天", "平日晚上", "週六", "週日"], multi: true, req: true },
    { key: "gear", label: "目前有沒有吉他？", options: ["已經有", "還沒有，想請老師推薦"], req: false }
  ];

  function build() {
    var pick = {};
    box.textContent = "";
    var close = el("button", { cls: "cf-close", text: "×", attrs: { type: "button", "aria-label": "關閉" } });
    close.addEventListener("click", function () { dlg.close(); });
    box.appendChild(close);
    box.appendChild(el("h2", { text: "預約吉他教學" }));
    box.appendChild(el("p", { cls: "note", text: "填寫以下資訊，能讓我最快為你安排合適的課程。" }));

    function group(q) {
      var opts = q.options === "ROOMS" ? rooms.concat(["指定地點", "都可以"]) : q.options;
      var wrap = el("div", { cls: "cf-group" }, [el("p", { cls: "cf-label", text: q.label + (q.req ? "" : "（選填）") })]);
      var pills = el("div", { cls: "wz-pills cf-pills" });
      opts.forEach(function (t) {
        var b = el("button", { cls: "wz-pill", text: t, attrs: { type: "button", "aria-pressed": "false" } });
        b.addEventListener("click", function () {
          if (q.multi) {
            var arr = pick[q.key] || (pick[q.key] = []);
            var i = arr.indexOf(t);
            if (i >= 0) { arr.splice(i, 1); b.className = "wz-pill"; } else { arr.push(t); b.className = "wz-pill on"; }
          } else {
            if (pick[q.key] === t) { pick[q.key] = ""; b.className = "wz-pill"; }
            else {
              pick[q.key] = t;
              Array.prototype.forEach.call(pills.children, function (x) { x.className = "wz-pill"; });
              b.className = "wz-pill on";
            }
          }
          check();
        });
        pills.appendChild(b);
      });
      wrap.appendChild(pills);
      return wrap;
    }

    var name = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "40", placeholder: "你的稱呼", "aria-label": "你的稱呼" } });
    var mail = el("input", { cls: "wz-input", attrs: { type: "email", maxlength: "80", placeholder: "Email（我會回信到這裡）", "aria-label": "Email" } });
    var line = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "60", placeholder: "LINE ID 或手機（選填）", "aria-label": "LINE ID 或手機" } });
    var place = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "80", placeholder: "請寫下你指定的地點（例如：台北市大安區）", "aria-label": "指定地點" } });
    place.hidden = true;
    var goal = el("textarea", { cls: "wz-input", attrs: { rows: "3", maxlength: "800", placeholder: "想學的歌、偶像或特別想問的問題（選填）", "aria-label": "想學的歌或問題" } });
    var status = el("p", { cls: "note wz-status" });
    var send = el("button", { cls: "button", text: "送出表單", attrs: { type: "button" } });
    var mailA = el("a", { cls: "button", text: "用信件程式寄出", attrs: { href: "#" } });
    var fallback = el("a", { cls: "button", text: "用 Gmail 寄出", attrs: { href: "#", target: "_blank", rel: "noopener" } });
    var more = el("div", { cls: "cf-more" }, [mailA, fallback]);
    more.hidden = true;

    [name, mail, line].forEach(function (i) { box.appendChild(i); });
    QUESTIONS.forEach(function (q) {
      box.appendChild(group(q));
      if (q.key === "room") box.appendChild(place);
    });
    box.appendChild(el("div", { cls: "cf-group" }, [goal]));
    box.appendChild(status);
    box.appendChild(more);
    box.appendChild(el("div", { cls: "cf-actions" }, [send]));

    [name, mail, line, goal, place].forEach(function (i) { i.addEventListener("input", check); });
    function has(q) { var v = pick[q.key]; return Array.isArray(v) ? v.length > 0 : !!v; }
    function ok() {
      return name.value.trim() && /^\S+@\S+\.\S+$/.test(mail.value.trim()) &&
        QUESTIONS.every(function (q) { return !q.req || has(q); });
    }
    function check() {
      place.hidden = pick.room !== "指定地點";
      var good = ok();
      send.disabled = !good;
      if (good) {
        var f = fields();
        var subject = encodeURIComponent("【吉他教學詢問】" + f["稱呼"] + "／" + f["希望的上課方式"]);
        var text = encodeURIComponent("你好，我想詢問吉他教學：\n\n" + Object.keys(f).map(function (k) { return k + "：" + f[k]; }).join("\n"));
        mailA.setAttribute("href", "mailto:" + email + "?subject=" + subject + "&body=" + text);
        fallback.setAttribute("href", "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(email) + "&su=" + subject + "&body=" + text);
      }
    }
    check();

    function fields() {
      var f = { "稱呼": name.value.trim(), "Email": mail.value.trim(), "LINE／手機": line.value.trim() || "未填" };
      QUESTIONS.forEach(function (q) {
        var v = pick[q.key];
        f[q.label.replace(/（.*?）/g, "")] = Array.isArray(v) ? v.join("、") : (v || "未填");
      });
      if (pick.room === "指定地點") f["指定地點"] = place.value.trim() || "未填";
      f["想學的歌或問題"] = goal.value.trim() || "未填";
      return f;
    }

    send.addEventListener("click", function () {
      if (!ok()) return;
      var f = fields();
      status.style.color = "var(--accent)";
      status.textContent = "";
      if (!window.SendForm || !window.SendForm.enabled(lineProfile)) {
        status.textContent = "目前無法線上送出，請改用下面的方式寄出：";
        more.hidden = false; return;
      }
      send.disabled = true; send.textContent = "傳送中…";
      window.SendForm.send(lineProfile, {
        subject: "【吉他教學詢問】" + f["稱呼"] + "／" + f["希望的上課方式"],
        name: f["稱呼"], email: f["Email"], fields: f
      }).then(function () {
        box.textContent = "";
        var x = el("button", { cls: "cf-close", text: "×", attrs: { type: "button", "aria-label": "關閉" } });
        x.addEventListener("click", function () { dlg.close(); });
        box.appendChild(x);
        box.appendChild(el("h2", { text: "已送出，謝謝你！" }));
        box.appendChild(el("p", { text: "我收到後會盡快回覆你，為你安排合適的課程。" }));
      }).catch(function (err) {
        send.disabled = false; send.textContent = "再試一次";
        status.style.color = "var(--error)";
        status.textContent = "線上送出沒有成功（" + ((err && err.message) || "未知原因") + "）。可以再試一次，或改用下面的方式寄出：";
        more.hidden = false;
      });
    });
  }

  function openForm(e) {
    e.preventDefault();
    build();
    dlg.showModal();
  }
  cta.addEventListener("click", openForm);
  var navBook = document.getElementById("nav-book");
  if (navBook) navBook.addEventListener("click", openForm);
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
})();
