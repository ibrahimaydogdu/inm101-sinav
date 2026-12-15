// Soru metinlerindeki $...$ denklemlerini (LaTeX alt kümesi) tarayıcının yerleşik MathML desteğiyle çizer.
// Harici kütüphane gerekmez. Desteklenen: Yunan harfleri, \frac{a}{b}, \dfrac, \sqrt{x}, ^ ve _, \text{...}, \texttt{...},
// \backslash, \cdot, \times, \leq, \geq, \neq, \approx, \pm, \sum, \int, \infty, \left( \right) ve temel operatörler.
(function (root) {
  var YUNAN = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ",
    kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", phi: "φ", chi: "χ",
    psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Omega: "Ω"
  };
  var OPER = {
    cdot: "·", times: "×", div: "÷", pm: "±", leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", approx: "≈", to: "→",
    sum: "∑", prod: "∏", int: "∫", infty: "∞", partial: "∂", nabla: "∇", circ: "°", degree: "°", ldots: "…", backslash: "\\"
  };

  // \text{...} içinde \backslash gerçek ters bölü olarak gösterilir
  function duzMetin(t) { return t.replace(/\\backslash\s?/g, "\\"); }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function bosluk(s, st) { while (st.i < s.length && /\s/.test(s.charAt(st.i))) st.i++; }

  // { ... } grubu ya da tek simge
  function arguman(s, st) {
    bosluk(s, st);
    if (s.charAt(st.i) === "{") {
      st.i++;
      var ic = dizi(s, st, "}");
      st.i++;
      return "<mrow>" + ic + "</mrow>";
    }
    return atom(s, st);
  }

  // Süslü parantez içindeki ham metin (\text{...} için)
  function hamGrup(s, st) {
    bosluk(s, st);
    if (s.charAt(st.i) !== "{") { return s.charAt(st.i++); }
    var d = 1, j = st.i + 1, out = "";
    while (j < s.length && d > 0) {
      var c = s.charAt(j);
      if (c === "{") d++;
      else if (c === "}") { d--; if (d === 0) break; }
      out += c; j++;
    }
    st.i = j + 1;
    return out;
  }

  function atom(s, st) {
    bosluk(s, st);
    var c = s.charAt(st.i);
    if (c === "") return "";
    if (c === "{") return arguman(s, st);
    if (c === "\\") {
      var m = /^[A-Za-z]+/.exec(s.slice(st.i + 1));
      if (!m) { // \, \; \{ \} gibi tek karakterli komutlar
        var k = s.charAt(st.i + 1); st.i += 2;
        if (k === "," || k === ";" || k === " " || k === ":") return "<mspace width=\"0.2em\"></mspace>";
        return "<mo>" + esc(k) + "</mo>";
      }
      var ad = m[0]; st.i += 1 + ad.length;
      if (ad === "frac" || ad === "dfrac" || ad === "tfrac") { var a = arguman(s, st), b = arguman(s, st); return "<mfrac>" + a + b + "</mfrac>"; }
      if (ad === "sqrt") return "<msqrt>" + arguman(s, st) + "</msqrt>";
      if (ad === "text" || ad === "mathrm" || ad === "textrm") return "<mtext>" + esc(duzMetin(hamGrup(s, st))) + "</mtext>";
      if (ad === "texttt" || ad === "mathtt") return "<mtext mathvariant=\"monospace\">" + esc(duzMetin(hamGrup(s, st))) + "</mtext>";
      if (ad === "left" || ad === "right") { var d = s.charAt(st.i++); return d === "." ? "" : "<mo>" + esc(d) + "</mo>"; }
      if (YUNAN[ad]) return "<mi>" + YUNAN[ad] + "</mi>";
      if (OPER[ad]) return "<mo>" + esc(OPER[ad]) + "</mo>";
      return "<mtext>" + esc(ad) + "</mtext>";
    }
    var sayi = /^\d+(\.\d+)?/.exec(s.slice(st.i));
    if (sayi) { st.i += sayi[0].length; return "<mn>" + sayi[0] + "</mn>"; }
    st.i++;
    if (/[A-Za-z]/.test(c)) return "<mi>" + c + "</mi>";
    return "<mo>" + esc(c) + "</mo>";
  }

  // taban + üst/alt simge
  function simgeli(s, st) {
    var taban = atom(s, st), alt = "", ust = "";
    for (;;) {
      bosluk(s, st);
      var c = s.charAt(st.i);
      if (c === "^") { st.i++; ust = arguman(s, st); }
      else if (c === "_") { st.i++; alt = arguman(s, st); }
      else break;
    }
    if (alt && ust) return "<msubsup>" + taban + alt + ust + "</msubsup>";
    if (ust) return "<msup>" + taban + ust + "</msup>";
    if (alt) return "<msub>" + taban + alt + "</msub>";
    return taban;
  }

  function dizi(s, st, dur) {
    var out = "";
    while (st.i < s.length && s.charAt(st.i) !== dur) {
      var once = st.i;
      out += simgeli(s, st);
      if (st.i === once) st.i++; // sonsuz döngü koruması
    }
    return out;
  }

  function texToMathML(tex) {
    var st = { i: 0 };
    return "<math>" + dizi(String(tex), st, "\u0000") + "</math>";
  }

  // Metni (içindeki $...$ denklemleriyle birlikte) güvenle öğeye yazar
  function setRichText(el, metin) {
    el.textContent = "";
    var parcalar = String(metin == null ? "" : metin).split(/(\$[^$\n]+\$)/);
    parcalar.forEach(function (p) {
      if (p.length > 2 && p.charAt(0) === "$" && p.charAt(p.length - 1) === "$") {
        var span = document.createElement("span");
        try { span.innerHTML = texToMathML(p.slice(1, -1)); }
        catch (e) { span.textContent = p.slice(1, -1); }
        el.appendChild(span);
      } else if (p !== "") {
        el.appendChild(document.createTextNode(p));
      }
    });
  }

  root.texToMathML = texToMathML;
  root.setRichText = setRichText;
  if (typeof module !== "undefined" && module.exports) module.exports = { texToMathML: texToMathML };
})(typeof window !== "undefined" ? window : this);
