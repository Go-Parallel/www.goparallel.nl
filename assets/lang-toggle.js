// NL/EN-knop: schakelt alle elementen met een data-en-attribuut tussen de
// (standaard aanwezige) Nederlandse tekst en de Engelse vertaling erin. De
// keuze wordt onthouden in localStorage en werkt op elke pagina die dit
// bestand en de knop (.gp-lang-toggle) laadt.
(function () {
  var KEY = "gp-lang";
  var ATTR_LIST = ["alt", "placeholder", "aria-label", "title"];

  function getLang() {
    try {
      return localStorage.getItem(KEY) === "en" ? "en" : "nl";
    } catch (e) {
      return "nl";
    }
  }

  function apply(lang) {
    document.documentElement.lang = lang;

    var nodes = document.querySelectorAll("[data-en]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.hasAttribute("data-nl")) {
        el.setAttribute("data-nl", el.innerHTML);
      }
      el.innerHTML = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-nl");
    }

    for (var a = 0; a < ATTR_LIST.length; a++) {
      var attr = ATTR_LIST[a];
      var enKey = "data-en-" + attr;
      var nlKey = "data-nl-" + attr;
      var attrNodes = document.querySelectorAll("[" + enKey + "]");
      for (var j = 0; j < attrNodes.length; j++) {
        var node = attrNodes[j];
        if (!node.hasAttribute(nlKey)) {
          node.setAttribute(nlKey, node.getAttribute(attr) || "");
        }
        node.setAttribute(attr, lang === "en" ? node.getAttribute(enKey) : node.getAttribute(nlKey));
      }
    }

    var buttons = document.querySelectorAll(".gp-lang-toggle");
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].textContent = lang === "en" ? "NL" : "EN";
      buttons[b].setAttribute("aria-label", lang === "en" ? "Schakel over naar Nederlands" : "Switch to English");
    }
  }

  function setLang(lang) {
    try {
      localStorage.setItem(KEY, lang);
    } catch (e) {}
    apply(lang);
  }

  function init() {
    apply(getLang());
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".gp-lang-toggle");
      if (btn) setLang(getLang() === "en" ? "nl" : "en");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Zelfde kanttekening als bij de andere scripts op deze site: support.js
  // kan de paginainhoud na het laden nog vervangen, dus herhaal de
  // toepassing een tijdlang periodiek.
  var pollStart = Date.now();
  var poll = setInterval(function () {
    apply(getLang());
    if (Date.now() - pollStart > 10000) clearInterval(poll);
  }, 300);
})();
