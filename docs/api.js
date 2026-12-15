// google.script.run uyumlu küçük katman: mevcut arayüz kodu değişmeden Apps Script API'sine fetch ile bağlanır.
(function () {
  function cagir(fn, args) {
    var url = String(window.API_URL || "").trim();
    if (!url) return Promise.reject(new Error("config.js içindeki API_URL boş. Apps Script web uygulaması URL'sini yazınız."));
    return fetch(url, {
      method: "POST",
      // text/plain: CORS ön kontrolünü (preflight) tetiklemez, Apps Script ile uyumludur
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ fn: fn, args: args }),
      redirect: "follow"
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "Sunucu hatası");
        return j.result;
      });
  }

  function kos(ok, fail) {
    return new Proxy({}, {
      get: function (_, ad) {
        if (ad === "withSuccessHandler") return function (f) { return kos(f, fail); };
        if (ad === "withFailureHandler") return function (f) { return kos(ok, f); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          cagir(String(ad), args).then(
            function (r) { if (ok) ok(r); },
            function (e) { if (fail) fail(e); else console.error(e); }
          );
        };
      }
    });
  }

  window.google = { script: { run: kos(null, null) } };
})();
