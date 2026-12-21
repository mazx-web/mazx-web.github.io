/* EIRL NUGUET Pierre – Entreprise de bâtiment, Chaleins | Mazx web
   Sans dépendance. Chaque bloc ne s'active que si la page en a besoin. */
(function () {
  "use strict";
  var doc = document.documentElement, body = document.body;
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(.23,1,.32,1)";
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }

  /* 1. Entrée du héros ------------------------------------------------ */
  var lance = false;
  function lancer() {
    if (lance) return; lance = true;
    requestAnimationFrame(function () { body.classList.add("charge"); dessinerEpure(); });
  }
  if (reduit) lancer();
  else if (document.readyState === "complete") lancer();
  else {
    var heroImg = $(".heros-img img");
    if (heroImg && !heroImg.complete) heroImg.addEventListener("load", lancer, { once: true });
    window.addEventListener("load", lancer, { once: true });
    setTimeout(lancer, 1400);
  }

  /* Épure : la ferme de charpente se trace, pièce après pièce */
  function dessinerEpure() {
    var epure = $(".heros .epure"); if (!epure) return;
    var traits = $$("[data-trace]", epure), textes = $$("text", epure);
    traits.forEach(function (t, i) {
      t.setAttribute("pathLength", "1");
      if (!reduit) t.style.transition = "stroke-dashoffset " + (t.dataset.duree || 1.4) + "s cubic-bezier(.65,0,.35,1) " + (0.3 + i * 0.13) + "s";
    });
    textes.forEach(function (t, i) { if (!reduit) t.style.transitionDelay = (1.9 + i * 0.15) + "s"; });
    requestAnimationFrame(function () {
      traits.forEach(function (t) { t.style.strokeDashoffset = 0; });
      textes.forEach(function (t) { t.style.opacity = 1; });
    });
  }

  /* 2. En-tête : fond plein après le haut de page, s'efface en descendant */
  var entete = $(".entete"), dernierY = window.scrollY, tic = false;
  function majEntete() {
    tic = false;
    var y = window.scrollY;
    entete.classList.toggle("plein", y > 40);
    var ouvert = body.classList.contains("menu-ouvert") || entete.contains(document.activeElement);
    if (Math.abs(y - dernierY) > 6) { entete.classList.toggle("cache", y > dernierY && y > 480 && !ouvert); dernierY = y; }
  }
  if (entete) {
    window.addEventListener("scroll", function () { if (!tic) { tic = true; requestAnimationFrame(majEntete); } }, { passive: true });
    majEntete();
  }

  /* 3. Menu mobile ---------------------------------------------------- */
  var burger = $(".burger"), nav = $("#nav");
  function menu(ouvrir) {
    body.classList.toggle("menu-ouvert", ouvrir);
    burger.setAttribute("aria-expanded", ouvrir ? "true" : "false");
    burger.setAttribute("aria-label", ouvrir ? "Fermer le menu" : "Ouvrir le menu");
    if (ouvrir) { var a = $("a", nav); if (a) setTimeout(function () { a.focus({ preventScroll: true }); }, 60); }
  }
  if (burger && nav) {
    burger.addEventListener("click", function () { menu(!body.classList.contains("menu-ouvert")); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
    document.addEventListener("keydown", function (e) {
      if (!body.classList.contains("menu-ouvert")) return;
      if (e.key === "Escape") { menu(false); burger.focus(); }
      if (e.key === "Tab") { /* le focus reste dans le menu ouvert */
        var f = [burger].concat($$("a", nav)), i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    window.matchMedia("(min-width:1101px)").addEventListener("change", function (m) { if (m.matches) menu(false); });
  }

  /* 4. Apparitions au défilement -------------------------------------
     Les éléments qui entrent ensemble apparaissent en vague, avec des écarts
     qui raccourcissent (jamais un métronome), plafonnés à 320 ms. */
  var ECARTS = [0, 70, 55, 45, 38, 32, 28, 26, 24];
  var cibles = $$(".monte, .revele");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entrees) {
      var vues = entrees.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      vues.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      var d = 0;
      vues.forEach(function (el, i) {
        d = Math.min(320, d + (ECARTS[i] || 22));
        if (!reduit) el.style.setProperty("--d", (i ? d : 0) + "ms");
        el.classList.add("vu"); io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.01 });
    cibles.forEach(function (c) { io.observe(c); });
  } else cibles.forEach(function (c) { c.classList.add("vu"); });

  /* 5. Compteurs ------------------------------------------------------- */
  var compteurs = $$("[data-compte]");
  if (compteurs.length && "IntersectionObserver" in window && !reduit) {
    compteurs.forEach(function (el) { el.textContent = "0" + (el.dataset.suffixe || ""); });
    var ioc = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; ioc.unobserve(e.target);
        var el = e.target, fin = +el.dataset.compte, suf = el.dataset.suffixe || "", t0 = null;
        function pas(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 1400);
          el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 4))) + suf;
          if (k < 1) requestAnimationFrame(pas);
        }
        requestAnimationFrame(pas);
      });
    }, { threshold: 0.6 });
    compteurs.forEach(function (c) { ioc.observe(c); });
  }

  /* 6. Bandeaux photo : parallaxe douce (sans détourner le défilement) */
  var bandeaux = $$(".bandeau-img img");
  if (bandeaux.length && !reduit) {
    var ticB = false;
    var majB = function () {
      ticB = false;
      bandeaux.forEach(function (im) {
        var r = im.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        im.style.transform = "translate3d(0," + (p * -7).toFixed(2) + "%,0)";
      });
    };
    window.addEventListener("scroll", function () { if (!ticB) { ticB = true; requestAnimationFrame(majB); } }, { passive: true });
    majB();
  }

  /* 7. Avant / après ---------------------------------------------------- */
  $$(".aa").forEach(function (aa) {
    var input = $("input", aa);
    var maj = function () { aa.style.setProperty("--pos", input.value + "%"); };
    input.addEventListener("input", maj); maj();
    if (reduit || !("IntersectionObserver" in window)) return;
    /* Une petite invitation, une seule fois : la poignée fait un aller-retour */
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; o.disconnect();
      var t0 = null, touche = false;
      input.addEventListener("pointerdown", function () { touche = true; }, { once: true });
      function anim(ts) {
        if (touche) return;
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / 1600);
        input.value = 50 - Math.sin(k * Math.PI * 2) * 18 * (1 - k); maj();
        if (k < 1) requestAnimationFrame(anim);
      }
      setTimeout(function () { requestAnimationFrame(anim); }, 300);
    }, { threshold: 0.7 });
    o.observe(aa);
  });

  /* 8. Vidéo YouTube : chargée seulement au clic ------------------------ */
  $$(".video[data-yt]").forEach(function (v) {
    v.addEventListener("click", function () {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + v.dataset.yt + "?autoplay=1&rel=0";
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"; f.allowFullscreen = true;
      f.title = v.getAttribute("aria-label") || "Vidéo";
      var box = document.createElement("div"); box.className = "video lancee"; box.appendChild(f);
      v.replaceWith(box); f.focus();
    }, { once: true });
  });

  /* 9. Galerie : filtres --------------------------------------------- */
  var galerie = $(".galerie"), etat = $(".galerie-etat");
  if (galerie) {
    var photos = $$(":scope > a", galerie), boutons = $$(".filtres button");
    var ECARTS_G = [0, 40, 75, 105, 130, 150, 168, 184, 198];
    boutons.forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-pressed") === "true") return;
        boutons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        var f = b.dataset.filtre, n = 0;
        photos.forEach(function (p) {
          var ok = f === "tout" || p.dataset.cat.split(" ").indexOf(f) > -1;
          p.hidden = !ok; p.classList.remove("entre");
          if (ok && !reduit) { p.style.setProperty("--d", (ECARTS_G[n] != null ? ECARTS_G[n] : 210) + "ms"); }
          if (ok) n++;
        });
        void galerie.offsetWidth;
        photos.forEach(function (p) { if (!p.hidden) p.classList.add("entre"); });
        if (etat) etat.textContent = n + " photos affichées : " + b.firstChild.textContent.trim();
      });
    });
  }

  /* 10. Visionneuse photo ------------------------------------------------
     Tout lien vers une image .webp placé dans un bloc [data-galerie] s'ouvre ici.
     Ouverture depuis la vignette, flèches, clavier, glisser du doigt. */
  var vis = $(".visionneuse");
  if (vis && typeof vis.showModal === "function") {
    var scene = $(".v-scene", vis), vImg = $(".v-scene img", vis), vTitre = $(".v-titre", vis), vCompte = $(".v-compte", vis);
    var groupe = [], courant = 0, source = null, occupe = false;

    function liensDe(bloc) { return $$('a[href$=".webp"]', bloc).filter(function (a) { return !a.hidden && a.offsetParent !== null; }); }
    function remplir(i) {
      courant = (i + groupe.length) % groupe.length;
      var a = groupe[courant], vignette = $("img", a);
      vImg.src = vignette.currentSrc || vignette.src; /* la vignette tout de suite… */
      vImg.alt = vignette.alt;
      var grande = new Image(); grande.src = a.href; /* …puis la grande dès qu'elle est prête */
      grande.decode().then(function () { if (groupe[courant] === a) vImg.src = a.href; }).catch(function () {});
      vTitre.textContent = a.dataset.titre || vignette.alt;
      vCompte.textContent = groupe.length > 1 ? (courant + 1) + " / " + groupe.length : "";
      $(".v-prec", vis).hidden = $(".v-suiv", vis).hidden = groupe.length < 2;
      [1, -1].forEach(function (d) { var v = groupe[(courant + d + groupe.length) % groupe.length]; if (v) (new Image()).src = v.href; });
    }
    function depuis(a) { /* transformation qui ramène la grande image sur la vignette */
      var r1 = $("img", a).getBoundingClientRect(), r2 = vImg.getBoundingClientRect();
      if (!r2.width || r1.bottom < 0 || r1.top > innerHeight) return null;
      var s = Math.max(r1.width / r2.width, r1.height / r2.height);
      return "translate(" + (r1.left + r1.width / 2 - (r2.left + r2.width / 2)) + "px," + (r1.top + r1.height / 2 - (r2.top + r2.height / 2)) + "px) scale(" + s + ")";
    }
    function ouvrir(a) {
      var bloc = a.closest("[data-galerie]"); groupe = liensDe(bloc); source = a;
      remplir(groupe.indexOf(a));
      body.classList.add("fige"); vis.showModal();
      requestAnimationFrame(function () {
        vis.classList.add("ouverte");
        var t = reduit ? null : depuis(a);
        vImg.animate(t ? [{ transform: t, opacity: .6 }, { transform: "none", opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }],
          { duration: t ? 440 : 200, easing: EASE });
      });
    }
    function fermer() {
      if (occupe || !vis.open) return; occupe = true;
      var a = groupe[courant], t = reduit ? null : depuis(a);
      vis.classList.remove("ouverte");
      var anim = vImg.animate(t ? [{ transform: "none", opacity: 1 }, { transform: t, opacity: .4 }] : [{ opacity: 1 }, { opacity: 0 }],
        { duration: t ? 300 : 160, easing: EASE, fill: "forwards" });
      anim.onfinish = function () { vis.close(); anim.cancel(); body.classList.remove("fige"); occupe = false; if (a) a.focus({ preventScroll: true }); };
    }
    function aller(dir) {
      if (occupe || groupe.length < 2) return; occupe = true;
      var dx = reduit ? 0 : 48 * dir;
      var sortie = vImg.animate([{ transform: vImg.style.transform || "none", opacity: 1 }, { transform: "translateX(" + (-dx) + "px)", opacity: 0 }], { duration: 140, easing: "ease-in", fill: "forwards" });
      sortie.onfinish = function () {
        remplir(courant + dir); vImg.style.transform = "";
        sortie.cancel();
        vImg.animate([{ transform: "translateX(" + dx + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 280, easing: EASE });
        occupe = false;
      };
    }

    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('[data-galerie] a[href$=".webp"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); ouvrir(a);
    });
    $(".v-fermer", vis).addEventListener("click", fermer);
    $(".v-prec", vis).addEventListener("click", function () { aller(-1); });
    $(".v-suiv", vis).addEventListener("click", function () { aller(1); });
    vis.addEventListener("cancel", function (e) { e.preventDefault(); fermer(); });
    vis.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); aller(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); aller(1); }
    });

    /* Glisser : à gauche ou à droite pour changer, vers le bas pour fermer.
       Un geste rapide suffit (vitesse), pas besoin d'aller loin. */
    var g = null;
    scene.addEventListener("pointerdown", function (e) {
      if (occupe || e.button > 0) return;
      g = { x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, dy: 0, axe: null, id: e.pointerId };
    });
    scene.addEventListener("pointermove", function (e) {
      if (!g || e.pointerId !== g.id) return;
      g.dx = e.clientX - g.x; g.dy = e.clientY - g.y;
      if (!g.axe && Math.abs(g.dx) + Math.abs(g.dy) > 8) { g.axe = Math.abs(g.dx) > Math.abs(g.dy) ? "x" : "y"; scene.setPointerCapture(g.id); }
      if (g.axe === "x" && groupe.length > 1) vImg.style.transform = "translateX(" + g.dx + "px)";
      if (g.axe === "y" && g.dy > 0) { vImg.style.transform = "translateY(" + g.dy + "px) scale(" + Math.max(.85, 1 - g.dy / 1200) + ")"; vImg.style.opacity = Math.max(.4, 1 - g.dy / 500); }
    });
    function finGeste(e) {
      if (!g || e.pointerId !== g.id) return;
      var dt = Math.max(1, Date.now() - g.t), axe = g.axe, dx = g.dx, dy = g.dy; g = null;
      if (!axe) { if (e.type === "pointerup" && e.target === scene) fermer(); return; }
      var vite = Math.abs(axe === "x" ? dx : dy) / dt > 0.11;
      if (axe === "x" && groupe.length > 1 && (Math.abs(dx) > 70 || vite)) { aller(dx < 0 ? 1 : -1); return; }
      if (axe === "y" && dy > 0 && (dy > 110 || vite)) { vImg.style.opacity = ""; vImg.style.transform = ""; fermer(); return; }
      var depart = vImg.style.transform; vImg.style.transform = ""; vImg.style.opacity = "";
      if (depart) vImg.animate([{ transform: depart }, { transform: "none" }], { duration: 240, easing: EASE });
    }
    scene.addEventListener("pointerup", finGeste);
    scene.addEventListener("pointercancel", finGeste);
  }

  /* 11. Formulaire : vérifie les champs puis prépare l'e-mail ------------- */
  var form = $("#form-devis");
  if (form) {
    var nom = $("#nom", form), msg = $(".form-msg", form);
    var MESSAGES = { prenom: "Indiquez votre prénom.", nom: "Indiquez votre NOM.", tel: "Indiquez un numéro de téléphone pour être rappelé.", projet: "Décrivez votre projet en quelques mots." };
    nom.addEventListener("blur", function () { nom.value = nom.value.toUpperCase(); });
    function verifier(champ) {
      var err = $("#err-" + champ.id), vide = !champ.value.trim();
      var faux = vide || (champ.id === "tel" && champ.value.replace(/\D/g, "").length < 9);
      champ.setAttribute("aria-invalid", faux ? "true" : "false");
      if (err) err.textContent = faux ? (vide ? MESSAGES[champ.id] : "Ce numéro semble incomplet : vérifiez-le.") : "";
      return !faux;
    }
    $$("[required]", form).forEach(function (c) {
      c.addEventListener("blur", function () { if (c.value.trim()) verifier(c); });
      c.addEventListener("input", function () { if (c.getAttribute("aria-invalid") === "true") verifier(c); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var invalides = $$("[required]", form).filter(function (c) { return !verifier(c); });
      if (invalides.length) { msg.textContent = ""; invalides[0].focus(); return; }
      nom.value = nom.value.toUpperCase();
      var d = new FormData(form);
      var corps = "Prénom : " + d.get("prenom") + "\nNOM : " + d.get("nom") + "\nTéléphone : " + d.get("tel") +
        "\nNuméro et nom de rue : " + (d.get("rue") || "") + "\nCommune : " + (d.get("commune") || "") +
        "\nType de travaux : " + d.get("type") + "\n\nProjet :\n" + d.get("projet");
      window.location.href = "mailto:nuguet.bat@hotmail.com?subject=" + encodeURIComponent("Demande de devis – " + d.get("type")) + "&body=" + encodeURIComponent(corps);
      msg.textContent = "Votre messagerie s'ouvre avec la demande prête à envoyer. Il ne reste qu'à cliquer sur Envoyer.";
    });
  }

  /* 12. Bouton d'appel mobile : s'efface quand un autre bouton d'appel est à l'écran */
  var appel = $(".appel-mobile"), zones = $$("[data-retire-appel]");
  if (appel && zones.length && "IntersectionObserver" in window) {
    var visibles = new Set();
    var ioa = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target); });
      appel.classList.toggle("retire", visibles.size > 0);
    }, { rootMargin: "0px 0px -15% 0px" });
    zones.forEach(function (z) { ioa.observe(z); });
  }

  var an = $("[data-annee]"); if (an) an.textContent = new Date().getFullYear();
})();
