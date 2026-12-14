(function () {
  "use strict";

  // 把表單內容直接寄到侑良的信箱（使用 Web3Forms 這項表單轉寄服務）。
  // 存取金鑰（Access Key）放在 content/profile.json 的 formKey，本來就是設計成可以公開的，不是密碼。
  // 用法：SendForm.send(profile, { subject, name, email, fields: { 欄位: 值 } }) 回傳 Promise。

  var ENDPOINT = "https://api.web3forms.com/submit";
  var TIMEOUT_MS = 15000;

  function enabled(profile) {
    return !!profile && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profile.formKey || "");
  }

  function send(profile, data) {
    if (!enabled(profile)) return Promise.reject(new Error("尚未設定線上送出"));
    var payload = { access_key: profile.formKey, subject: data.subject || "網站表單", from_name: "網站表單", botcheck: "" };
    if (data.name) payload.name = data.name;
    if (data.email && /^\S+@\S+\.\S+$/.test(data.email)) payload.email = data.email; // 侑良按「回覆」就會回給客人
    Object.keys(data.fields || {}).forEach(function (k) { payload[k] = data.fields[k]; });

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    return fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (timer) clearTimeout(timer);
      if (d && (d.success === true || d.success === "true")) return d;
      throw new Error((d && d.message) || "送出失敗");
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === "AbortError") throw new Error("連線逾時");
      throw err;
    });
  }

  window.SendForm = { enabled: enabled, send: send };
})();
