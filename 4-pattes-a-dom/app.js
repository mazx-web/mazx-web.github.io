(function(){
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function(id){ return document.getElementById(id); };

  /* nav */
  var nav = $("nav");
  function onScroll(){ nav.classList.toggle("solid", window.scrollY > 20); }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll();


  /* transition entre les pages */
  var wipe = document.querySelector(".wipe");
  if (wipe && !reduce){
    document.addEventListener("click", function(e){
      var a = e.target.closest("a[href]"); if (!a) return;
      var h = a.getAttribute("href");
      if (!/^(index|services)\.html/.test(h) || e.metaKey || e.ctrlKey) return;
      var samePage = h.split("#")[0] === (location.pathname.split("/").pop() || "index.html");
      if (samePage) return;
      e.preventDefault();
      wipe.classList.remove("in"); void wipe.offsetWidth; wipe.style.animation = "none"; wipe.style.transform = "translateY(100%)"; void wipe.offsetWidth;
      wipe.style.animation = ""; wipe.classList.add("in");
      setTimeout(function(){ location.href = h; }, 430);
    });
    window.addEventListener("pageshow", function(ev){ if (ev.persisted){ wipe.classList.remove("in"); wipe.style.transform = "translateY(-100%)"; wipe.style.animation = "none"; } });
  } else if (wipe) wipe.remove();

  /* apparitions */
  var rvs = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window){
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("on"); io.unobserve(e.target); } }); }, {threshold:.12});
    rvs.forEach(function(r){ io.observe(r); });
  } else rvs.forEach(function(r){ r.classList.add("on"); });

  /* empreinte de patte */
  function pawSVG(fill){
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="9" ry="7.5" fill="'+fill+'"/><ellipse cx="9" cy="16" rx="3.6" ry="4.6" fill="'+fill+'"/><ellipse cx="16" cy="10" rx="3.6" ry="4.8" fill="'+fill+'"/><ellipse cx="24" cy="10" rx="3.6" ry="4.8" fill="'+fill+'"/><ellipse cx="31" cy="16" rx="3.6" ry="4.6" fill="'+fill+'"/></svg>';
  }
  var COLS = ["#9b2aa3","#ff8fb3","#e0566a","#1f7a5a"], ci = 0;
  if (!reduce) document.addEventListener("pointerdown", function(e){
    if (e.target.closest("a,button,input,textarea,label,.trust")) return;
    var p = document.createElement("span"); p.className = "pawprint";
    p.style.left = e.clientX + "px"; p.style.top = e.clientY + "px";
    p.style.setProperty("--rot", (Math.random()*50 - 25).toFixed(0) + "deg");
    p.innerHTML = pawSVG(COLS[ci++ % COLS.length]);
    document.body.appendChild(p);
    setTimeout(function(){ p.remove(); }, 1300);
  });


  /* pile de photos */
  var pile = document.getElementById("pile");
  if (pile){
    var phs = [].slice.call(pile.querySelectorAll(".ph")), order = [0,1,2], busy = false;
    function place(){ order.forEach(function(idx, pos){ phs[idx].setAttribute("data-pos", pos); }); }
    place();
    pile.addEventListener("click", function(){
      if (busy) return; busy = true;
      var top = phs[order[0]];
      if (reduce){ order.push(order.shift()); place(); busy = false; return; }
      top.classList.add("out");
      setTimeout(function(){ order.push(order.shift()); place(); top.classList.remove("out"); setTimeout(function(){ busy = false; }, 350); }, 330);
    });
  }

  /* zoom balade : le chien, puis Isabelle */
  var zoom = document.getElementById("zoom");
  if (zoom && !reduce){
    var zimg = zoom.querySelector(".zoom-img img");
    function zt(){
      var r = zoom.getBoundingClientRect(), total = zoom.offsetHeight - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      var e = 1 - Math.pow(1 - p, 2);
      zimg.style.setProperty("--zs", (1.9 - .9*e).toFixed(3));
      zoom.classList.toggle("second", p > .55);
    }
    window.addEventListener("scroll", zt, {passive:true}); window.addEventListener("resize", zt); zt();
  }

  /* « Il vient quand il est prêt » : rester immobile fait approcher le chien */
  var trust = $("trust");
  if (trust){
    var msg = $("trustMsg"), meter = trust.querySelector(".meter i"), NEED = 2600, still = 0, last = performance.now(), visible = false, done = false;
    function setP(p){
      var e = 1 - Math.pow(1 - p, 3);
      trust.style.setProperty("--b", (10 - 10*e).toFixed(2) + "px");
      trust.style.setProperty("--z", (1 + .08*e).toFixed(3));
      trust.style.setProperty("--o", (.55 + .45*e).toFixed(3));
      trust.style.setProperty("--s", (.4 + .6*e).toFixed(3));
      meter.style.width = (p*100).toFixed(1) + "%";
    }
    function reset(){
      if (done) return;
      still = 0; setP(0);
    }
    function finish(){
      done = true; setP(1); trust.classList.add("ok");
      msg.innerHTML = "Il est venu tout seul.<small>C'est exactement comme ça que je travaille.</small>";
    }
    if (reduce){ finish(); }
    else {
      if ("IntersectionObserver" in window) new IntersectionObserver(function(es){ visible = es[0].intersectionRatio > .6; if (!visible) reset(); }, {threshold:[0,.6,1]}).observe(trust);
      window.addEventListener("scroll", reset, {passive:true});
      trust.addEventListener("pointermove", function(e){ if (e.pointerType === "mouse" && (Math.abs(e.movementX) + Math.abs(e.movementY)) > 6) reset(); });
      (function loop(now){
        var dt = now - last; last = now;
        if (visible && !done){ still += dt; var p = Math.min(1, still / NEED); setP(p); if (p >= 1) finish(); }
        requestAnimationFrame(loop);
      })(performance.now());
    }
  }

  /* Qui je garde : onglets */
  var paws = $("paws"), panel = $("panel");
  if (paws){
    var A = [
      {k:"chiens", t:"Les chiens", s:"Petits peureux ou grands sportifs", c:"#ffb3c9", ic:"#e0566a", img:"img/chien-blond.webp", alt:"Un chien blond assis en laisse", pos:"50% 30%",
       p:"Ceux qui ont besoin de se dépenser comme ceux qui ont besoin d'être rassurés. J'en ai quatre à la maison, je connais.",
       l:["Promenades à leur rythme","Garde et garderie","Patience avec les chiens craintifs"]},
      {k:"chats", t:"Les chats", s:"Indépendants mais pas tant", c:"#ffd0dc", ic:"#9b2aa3",
       p:"Un chat préfère rester chez lui. Je respecte son territoire et ses habitudes, et je le laisse décider s'il veut des câlins.",
       l:["Repas et eau fraîche","Présence et attention","Jamais forcé, toujours respecté"]},
      {k:"nac", t:"Les NAC", s:"Lapins, cobayes et compagnie", c:"#8ff2c6", ic:"#1f7a5a",
       p:"Lapins, cobayes et autres petits compagnons ont aussi droit à une vraie attention pendant votre absence.",
       l:["Soins du quotidien","Une présence douce","Leurs habitudes respectées"]}
    ];
    function show(i, focus){
      var a = A[i];
      paws.querySelectorAll(".paw").forEach(function(b, j){ b.setAttribute("aria-selected", j === i ? "true" : "false"); b.tabIndex = j === i ? 0 : -1; if (j === i && focus) b.focus(); });
      panel.style.setProperty("--c", a.c);
      panel.setAttribute("aria-labelledby", "paw-" + a.k);
      panel.innerHTML = '<div class="swap">' + (a.img ? '<figure class="pic"><img src="' + a.img + '" alt="' + a.alt + '" style="object-position:' + a.pos + '"></figure>' : '') + '<h3></h3><p></p><ul></ul><p style="margin-top:22px"><a class="btn main" href="services.html#garde">Faire garder ' + (a.k === "nac" ? "mes NAC" : "mes " + a.k) + '</a></p></div>';
      panel.querySelector("h3").textContent = a.t; panel.querySelector("p").textContent = a.p;
      var ul = panel.querySelector("ul"); a.l.forEach(function(x){ var li = document.createElement("li"); li.textContent = x; ul.appendChild(li); });
    }
    A.forEach(function(a, i){
      var b = document.createElement("button"); b.type = "button"; b.className = "paw"; b.id = "paw-" + a.k; b.setAttribute("role","tab"); b.style.setProperty("--c", a.c);
      b.innerHTML = pawSVG(a.ic) + '<span>' + a.t + '<small>' + a.s + '</small></span>';
      b.addEventListener("click", function(){ show(i); });
      b.addEventListener("keydown", function(e){ if (e.key === "ArrowDown" || e.key === "ArrowRight"){ e.preventDefault(); show((i+1) % A.length, true); } if (e.key === "ArrowUp" || e.key === "ArrowLeft"){ e.preventDefault(); show((i+A.length-1) % A.length, true); } });
      paws.appendChild(b);
    });
    show(0);
  }

  /* Composer ma garde */
  var animals = $("animals");
  if (animals){
    var AN = [["Chien","chien(s)"],["Chat","chat(s)"],["NAC","NAC"]], counts = [0,0,0];
    var SV = ["Garde","Promenades","Garderie pour chien"], SVP = {"Garde":"une garde","Promenades":"des promenades","Garderie pour chien":"la garderie pour chien"}, chosen = {};
    AN.forEach(function(a, i){
      var w = document.createElement("div"); w.className = "count"; w.setAttribute("role","group"); w.setAttribute("aria-label", a[0]);
      w.innerHTML = '<button type="button" aria-label="Retirer un ' + a[0].toLowerCase() + '">−</button><output id="cnt-' + i + '">0</output><button type="button" aria-label="Ajouter un ' + a[0].toLowerCase() + '">+</button>';
      var lab = document.createElement("span"); lab.style.cssText = "font-weight:800;margin-right:4px;align-self:center"; lab.textContent = a[0];
      var box = document.createElement("div"); box.style.cssText = "display:flex;gap:10px;align-items:center";
      box.appendChild(lab); box.appendChild(w); animals.appendChild(box);
      var bs = w.querySelectorAll("button");
      bs[0].addEventListener("click", function(){ counts[i] = Math.max(0, counts[i]-1); upd(); });
      bs[1].addEventListener("click", function(){ counts[i] = Math.min(9, counts[i]+1); upd(); });
    });
    var services = $("services");
    SV.forEach(function(s, i){
      var b = document.createElement("button"); b.type = "button"; b.className = "opt"; b.id = "svc-" + i; b.textContent = s; b.setAttribute("aria-pressed","false");
      b.addEventListener("click", function(){ chosen[s] = !chosen[s]; b.setAttribute("aria-pressed", chosen[s] ? "true" : "false"); upd(); });
      services.appendChild(b);
    });
    var from = $("from"), to = $("to"), name = $("name"), note = $("note");
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    from.min = to.min = today.toISOString().slice(0,10);
    [from,to,name,note].forEach(function(el){ el.addEventListener("input", upd); });
    function fd(v){ if (!v) return ""; var p = v.split("-"); return p[2] + "/" + p[1]; }
    function upd(){
      counts.forEach(function(c, i){ $("cnt-" + i).value = c; $("cnt-" + i).textContent = c; });
      if (from.value && (!to.value || to.value < from.value)) { to.min = from.value; }
      var an = counts.map(function(c, i){ return c ? c + " " + AN[i][1].replace("(s)", c > 1 ? "s" : "") : null; }).filter(Boolean).join(", ");
      var sv = SV.filter(function(s){ return chosen[s]; }).join(", ");
      var dt = from.value ? (to.value && to.value !== from.value ? "du " + fd(from.value) + " au " + fd(to.value) : "le " + fd(from.value)) : "";
      var tk = $("ticket"); if (tk) tk.classList.toggle("ready", !!(an && sv && dt));
      $("tAnimals").textContent = an || "À choisir"; $("tService").textContent = sv || "À choisir"; $("tDates").textContent = dt || "À choisir";
      var txt = "Bonjour Isabelle, " + (name.value.trim() ? "c'est " + name.value.trim() + ". " : "") +
        "Je souhaiterais " + (sv ? SV.filter(function(s){ return chosen[s]; }).map(function(s){ return SVP[s]; }).join(" et ") : "faire garder mes animaux") + (an ? " pour " + an : "") + (dt ? ", " + dt : "") + ". " +
        (note.value.trim() ? note.value.trim() + " " : "") + "Êtes-vous disponible ? Merci !";
      $("sendSms").href = "sms:+33665552691?&body=" + encodeURIComponent(txt);
      $("sendMail").href = "mailto:4pattesadom@gmail.com?subject=" + encodeURIComponent("Demande de garde" + (dt ? " " + dt : "")) + "&body=" + encodeURIComponent(txt);
    }
    upd();
  }
})();
