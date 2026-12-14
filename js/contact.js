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

  var email = "";
  fetch("content/profile.json", { cache: "no-cache" }).then(function (r) { return r.json(); })
    .then(function (p) { email = p.email || ""; }).catch(function () {});

  var dlg = el("dialog", { cls: "cf-dialog", attrs: { "aria-label": "詢問吉他教學" } });
  var box = el("div", { cls: "cf-box" });
  dlg.appendChild(box);
  document.body.appendChild(dlg);

  function build() {
    var pick = { mode: "", level: "" };
    box.textContent = "";
    var close = el("button", { cls: "cf-close", text: "×", attrs: { type: "button", "aria-label": "關閉" } });
    close.addEventListener("click", function () { dlg.close(); });
    box.appendChild(close);
    box.appendChild(el("h2", { text: "詢問吉他教學" }));
    box.appendChild(el("p", { cls: "note", text: "留下你的想法，我會盡快回覆，一起安排適合你的進度。" }));

    function group(label, key, options) {
      var wrap = el("div", { cls: "cf-group" }, [el("p", { cls: "cf-label", text: label })]);
      var pills = el("div", { cls: "wz-pills cf-pills" });
      options.forEach(function (t) {
        var b = el("button", { cls: "wz-pill", text: t, attrs: { type: "button" } });
        b.addEventListener("click", function () {
          pick[key] = t;
          Array.prototype.forEach.call(pills.children, function (x) { x.className = "wz-pill"; });
          b.className = "wz-pill on"; check();
        });
        pills.appendChild(b);
      });
      wrap.appendChild(pills);
      return wrap;
    }
    var name = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "40", placeholder: "你的稱呼", "aria-label": "你的稱呼" } });
    var mail = el("input", { cls: "wz-input", attrs: { type: "email", maxlength: "80", placeholder: "Email（我會回信到這裡）", "aria-label": "Email" } });
    var goal = el("textarea", { cls: "wz-input", attrs: { rows: "4", maxlength: "800", placeholder: "想學的歌或目標，例如：想彈自己喜歡的流行歌、想在朋友面前彈唱", "aria-label": "想學的歌或目標" } });
    var when = el("input", { cls: "wz-input", attrs: { type: "text", maxlength: "80", placeholder: "方便上課的時間（選填）", "aria-label": "方便上課的時間" } });
    var status = el("p", { cls: "note wz-status" });
    var send = el("button", { cls: "button", text: "送出", attrs: { type: "button" } });
    var fallback = el("a", { cls: "button ghost", text: "改用信箱寄出" });
    fallback.hidden = true;
    [name, mail, goal, when].forEach(function (i) { i.addEventListener("input", check); });
    function ok() { return pick.mode && pick.level && name.value.trim() && /^\S+@\S+\.\S+$/.test(mail.value.trim()) && goal.value.trim(); }
    function check() { send.disabled = !ok(); }
    check();

    function content() {
      return ["上課方式：" + pick.mode, "目前程度：" + pick.level, "想學的歌或目標：" + goal.value.trim(), "方便的時間：" + (when.value.trim() || "未填")].join("\n");
    }

    send.addEventListener("click", function () {
      if (!ok()) return;
      if (!email) { status.textContent = "目前無法線上送出，請改用信箱寄出。"; fallback.hidden = false; return; }
      send.disabled = true; send.textContent = "傳送中…"; status.textContent = "";
      var subject = "【吉他教學詢問】" + name.value.trim() + "／" + pick.mode;
      fetch("https://formsubmit.co/ajax/" + encodeURIComponent(email), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ name: name.value.trim(), email: mail.value.trim(), _subject: subject, _template: "table", _captcha: "false", _honey: "", "上課方式": pick.mode, "目前程度": pick.level, "想學的歌或目標": goal.value.trim(), "方便的時間": when.value.trim() })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && (d.success === true || d.success === "true")) {
          box.textContent = "";
          box.appendChild(el("button", { cls: "cf-close", text: "×", attrs: { type: "button", "aria-label": "關閉" } })).addEventListener("click", function () { dlg.close(); });
          box.appendChild(el("h2", { text: "已送出，謝謝你！" }));
          box.appendChild(el("p", { text: "我收到後會盡快回信給你。" }));
        } else { throw new Error("fail"); }
      }).catch(function () {
        send.disabled = false; send.textContent = "再試一次";
        status.textContent = "線上送出沒有成功。可以再試一次，或按「改用信箱寄出」。";
        fallback.setAttribute("href", "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(content() + "\n\n" + name.value.trim() + " / " + mail.value.trim()));
        fallback.hidden = false;
      });
    });

    box.appendChild(group("上課方式", "mode", ["實體一對一", "線上課程", "都可以"]));
    box.appendChild(group("目前程度", "level", ["完全新手", "有一點基礎", "進階"]));
    [name, mail, goal, when].forEach(function (i) { box.appendChild(i); });
    box.appendChild(status);
    box.appendChild(el("div", { cls: "cf-actions" }, [fallback, send]));
  }

  cta.addEventListener("click", function (e) {
    e.preventDefault();
    build();
    dlg.showModal();
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
})();
