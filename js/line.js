(function () {
  "use strict";

  // LINE 聯絡按鈕：手機直接開啟 LINE，電腦跳出 QR code 讓客人用手機掃描。
  // 使用方式：LineQR.make(profile) 會回傳一個 <a> 按鈕（沒有設定 LINE 就回傳 null）。

  var dlg = null;

  function el(tag, opts, children) {
    var n = document.createElement(tag); opts = opts || {};
    if (opts.text != null) n.textContent = opts.text;
    if (opts.cls) n.className = opts.cls;
    if (opts.attrs) Object.keys(opts.attrs).forEach(function (k) { n.setAttribute(k, opts.attrs[k]); });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function isMobile() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  }

  function safe(url) {
    return typeof url === "string" && /^https:\/\//.test(url);
  }

  function show(profile) {
    if (!dlg) {
      dlg = el("dialog", { cls: "line-dialog", attrs: { "aria-label": "LINE 聯絡" } });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.textContent = "";
    var close = el("button", { cls: "cf-close", text: "×", attrs: { type: "button", "aria-label": "關閉" } });
    close.addEventListener("click", function () { dlg.close(); });
    var box = el("div", { cls: "line-box" });
    box.appendChild(close);
    box.appendChild(el("h2", { text: "用 LINE 聯絡我" }));
    if (profile.lineQr && /^media\//.test(profile.lineQr)) {
      box.appendChild(el("img", { cls: "line-qr", attrs: { src: profile.lineQr, alt: "LINE 加好友 QR code" } }));
      box.appendChild(el("p", { cls: "note", text: "打開手機的 LINE，掃描這個 QR code 加入好友。" }));
    }
    if (safe(profile.line)) {
      box.appendChild(el("a", { cls: "button", text: "在這台裝置開啟 LINE", attrs: { href: profile.line, target: "_blank", rel: "noopener" } }));
    }
    dlg.appendChild(box);
    dlg.showModal();
  }

  window.LineQR = {
    make: function (profile, opts) {
      profile = profile || {};
      opts = opts || {};
      if (!safe(profile.line) && !profile.lineQr) return null;
      var a = el("a", {
        cls: "button" + (opts.primary ? "" : " ghost"),
        text: opts.text || "用 LINE 聯絡",
        attrs: { href: safe(profile.line) ? profile.line : "#", target: "_blank", rel: "noopener" }
      });
      a.setAttribute("data-line", "1");
      a.addEventListener("click", function (e) {
        // 手機：直接開啟 LINE；電腦：顯示 QR code
        if (isMobile() && safe(profile.line)) return;
        if (typeof HTMLDialogElement === "undefined") return;
        e.preventDefault();
        show(profile);
      });
      return a;
    }
  };
})();
