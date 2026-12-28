/* BUS360 frontend — works standalone (GitHub Pages / file) with localStorage.
   If the local Express backend is running, bookings/payments are also synced
   to it on a best-effort basis. Demo data & demo payments throughout. */
(function () {
  "use strict";
  var D = window.BUS360_DATA;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var money = function (n) { return "₹" + Number(n).toLocaleString("en-IN"); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  function load(key, fallback) {
    try { var v = localStorage.getItem("bus360_" + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem("bus360_" + key, JSON.stringify(val)); } catch (e) {} }

  var state = {
    view: "home", search: null, results: [], bus: null, date: null,
    seats: [], selected: [], deck: "Lower", mode: "3d",
    pendingBooking: null, offer: null, authMode: "login",
    bookings: load("bookings", []), users: load("users", []),
    session: load("session", null), recent: load("recent", []),
    customBuses: load("customBuses", []), apiOk: false
  };
  var API_BASE = load("apiBase", "https://bus360-backend-gold.vercel.app");
  if (API_BASE === "http://localhost:3000") API_BASE = "https://bus360-backend-gold.vercel.app";

  function routeBuses(from, to) {
    return D.busesForRoute(from, to).concat(state.customBuses.filter(function (b) {
      return b.from === from && b.to === to;
    }));
  }
  function allBuses() {
    var gen = [];
    if (state.search) gen = D.busesForRoute(state.search.from, state.search.to);
    if (state.bus && gen.indexOf(state.bus) < 0) gen = gen.concat([state.bus]);
    return D.buses.concat(state.customBuses, gen);
  }
  function heroStatsHtml() {
    return "<div><strong>" + D.coverage.cities + "</strong><span>Cities</span></div>" +
      "<div><strong>" + D.coverage.routes.toLocaleString("en-IN") + "</strong><span>Routes with buses</span></div>" +
      "<div><strong>" + D.operators.length + "</strong><span>Operators</span></div>" +
      "<div><strong>3D</strong><span>Seat selection</span></div>";
  }
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    setTimeout(function () { t.hidden = true; }, 2600);
  }
  function todayStr(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.toISOString().slice(0, 10);
  }
  function prettyDate(s) {
    if (!s) return "";
    return new Date(s + "T00:00:00").toLocaleDateString("en-IN",
      { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  /* ---------- navigation ---------- */
  function show(view) {
    state.view = view;
    $$(".view").forEach(function (v) { v.classList.toggle("active", v.id === "view-" + view); });
    $$(".nav-btn").forEach(function (b) { b.classList.toggle("active", b.dataset.nav === view); });
    $$(".bottom-btn[data-nav]").forEach(function (b) { b.classList.toggle("active", b.dataset.nav === view); });
    closeDrawer(); closeAccountMenu();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (view === "bookings") renderBookings();
    if (view === "admin") renderAdmin();
  }
  document.addEventListener("click", function (e) {
    var nav = e.target.closest("[data-nav]");
    if (nav) show(nav.dataset.nav);
  });
  function setDrawer(open) {
    var nav = $("#mainNav"), overlay = $("#navOverlay"), btn = $("#menuBtn");
    if (nav) nav.classList.toggle("open", !!open);
    if (overlay) overlay.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", !!open);
  }
  function closeDrawer() { setDrawer(false); }
  function closeAccountMenu() {
    var menu = $("#accountMenu"), btn = $("#profileBtn");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  window.BUS360_NAV = { openDrawer: function () { setDrawer(true); },
    closeDrawer: closeDrawer, closeAccountMenu: closeAccountMenu };
  $("#menuBtn").addEventListener("click", function () {
    setDrawer(!$("#mainNav").classList.contains("open"));
  });
  var drawerClose = $("#drawerCloseBtn");
  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  var navOverlay = $("#navOverlay");
  if (navOverlay) navOverlay.addEventListener("click", function () { closeDrawer(); closeAccountMenu(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDrawer(); closeAccountMenu(); }
  });
  document.addEventListener("click", function (e) {
    var wrap = $("#accountWrap");
    if (wrap && !wrap.contains(e.target)) closeAccountMenu();
  });
  var profileBtn = $("#profileBtn");
  if (profileBtn) profileBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var menu = $("#accountMenu");
    var open = menu.hidden;
    menu.hidden = !open;
    profileBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* ---------- home ---------- */
  function initHome() {
    $("#cityList").innerHTML = D.cities.filter(function (c) { return !c.small; })
      .map(function (c) {
        return '<option value="' + esc(c.name) + '">' + esc(c.state) + "</option>";
      }).join("");
    wirePlaceAutocomplete($("#fromCity"));
    wirePlaceAutocomplete($("#toCity"));
    $$(".date-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        $("#travelDate").value = todayStr(Number(chip.dataset.dateOffset));
        $$(".date-chip").forEach(function (c) { c.classList.toggle("active", c === chip); });
      });
    });
    var dateEl = $("#travelDate");
    dateEl.min = todayStr(0); dateEl.value = todayStr(1);
    $("#returnDate").min = todayStr(0);
    $("#fromCity").value = "Hyderabad"; $("#toCity").value = "Bengaluru";

    $("#heroStats").innerHTML = heroStatsHtml();

    $("#destGrid").innerHTML = D.popularDestinations.map(function (name) {
      var city = D.cities.filter(function (c) { return c.name === name; })[0];
      return '<button class="dest-card" data-dest="' + esc(name) + '">' + esc(name) +
        "<span>" + esc(city ? city.state : "") + "</span></button>";
    }).join("");
    $$("#destGrid [data-dest]").forEach(function (b) {
      b.addEventListener("click", function () {
        $("#toCity").value = b.dataset.dest;
        if ($("#fromCity").value === b.dataset.dest) $("#fromCity").value = "Hyderabad";
        doSearch();
      });
    });

    var routeCard = function (r) {
      var buses = routeBuses(r[0], r[1]);
      var min = buses.length ? Math.min.apply(null, buses.map(function (b) { return b.price; })) : null;
      return '<button class="route-card" data-route="' + esc(r[0]) + "|" + esc(r[1]) + '">' +
        "<strong>" + esc(r[0]) + " → " + esc(r[1]) + "</strong><br>" +
        '<span class="muted">' + buses.length + " buses" +
        (min ? ' · from <span class="price">' + money(min) + "</span>" : "") + "</span></button>";
    };
    $("#routeGrid").innerHTML = D.popularRoutes.map(routeCard).join("");
    $("#routeGrid2").innerHTML = D.popularRoutes.map(routeCard).join("");
    $$("[data-route]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.dataset.route.split("|");
        $("#fromCity").value = p[0]; $("#toCity").value = p[1];
        if (!$("#travelDate").value) $("#travelDate").value = todayStr(1);
        doSearch();
      });
    });

    var offerCard = function (o) {
      return '<div class="offer-card"><span class="code">' + esc(o.code) + "</span>" +
        "<h3>" + esc(o.title) + "</h3><p class='muted'>" + esc(o.desc) + "</p></div>";
    };
    $("#offerGrid").innerHTML = D.offers.map(offerCard).join("");
    $("#offerGrid2").innerHTML = D.offers.map(offerCard).join("");
    $("#operatorGrid").innerHTML = D.privateOperators.slice(0, 6).concat(D.govtOperators.slice(0, 6).map(function (g) { return g.name; })).map(function (o) {
      return '<div class="operator-card">' + esc(o) + "</div>";
    }).join("");
    $("#faqList").innerHTML = D.faqs.map(function (f) {
      return '<details class="glass"><summary>' + esc(f[0]) + "</summary><p>" + esc(f[1]) + "</p></details>";
    }).join("");
    renderCities("");
    renderRecent();
    wireLocationButton();
    wireInstall();
    updateAuthUI(); updateBookingCount();
  }
  function renderCities(q) {
    q = (q || "").trim();
    var list = q ? D.searchPlaces(q, 120)
      : D.cities.filter(function (c) { return !c.small; });
    $("#cityGrid").innerHTML = list.map(function (c) {
      return '<button class="city-card" data-city="' + esc(c.name) + '"><strong>' +
        esc(c.display || c.name) + '</strong><br><span class="muted">' +
        esc([c.district, c.state].filter(Boolean).join(", ")) + "</span></button>";
    }).join("") || '<p class="empty">No place found. Try another spelling.</p>';
    $$("#cityGrid [data-city]").forEach(function (b) {
      b.addEventListener("click", function () {
        $("#toCity").value = b.dataset.city; show("home");
        toast("Destination set to " + b.dataset.city);
      });
    });
  }
  $("#citySearch").addEventListener("input", function () { renderCities(this.value); });

  function renderRecent() {
    var wrap = $("#recentWrap");
    if (!state.recent.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    $("#recentList").innerHTML = state.recent.map(function (r, i) {
      return '<button data-recent="' + i + '">' + esc(r.from) + " → " + esc(r.to) + "</button>";
    }).join(" ");
    $$("#recentList [data-recent]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = state.recent[Number(b.dataset.recent)];
        $("#fromCity").value = r.from; $("#toCity").value = r.to; doSearch();
      });
    });
  }
  $("#swapBtn").addEventListener("click", function () {
    var f = $("#fromCity"), t = $("#toCity"), tmp = f.value; f.value = t.value; t.value = tmp;
  });
  /* ---------- current location ---------- */
  var lastLocation = load("lastLocation", null);
  function nearestOf(list, lat, lng, getLat, getLng) {
    var best = null;
    list.forEach(function (item) {
      var km = D.haversineKm(lat, lng, getLat(item), getLng(item));
      if (!best || km < best.km) best = { item: item, km: Math.round(km * 10) / 10 };
    });
    return best;
  }
  function renderNear(loc) {
    if (!loc || !loc.city) return;
    var wrap = $("#nearWrap"); if (!wrap) return;
    wrap.hidden = false;
    $("#nearTitle").textContent = "Near you · " + loc.city;
    var pts = D.pointsFor(loc.city, 9 * 60, "boarding");
    $("#nearBoarding").innerHTML = "<strong>Nearby boarding points:</strong> " +
      pts.map(function (pt) { return esc(pt.name); }).join(" · ");
    var dests = D.popularDestinations.filter(function (d) { return d !== loc.city; }).slice(0, 4);
    $("#nearRoutes").innerHTML = dests.map(function (d) {
      var buses = routeBuses(loc.city, d);
      var min = buses.length ? Math.min.apply(null, buses.map(function (b) { return b.price; })) : null;
      return '<button class="route-card" data-near-route="' + esc(loc.city) + "|" + esc(d) + '">' +
        "<strong>" + esc(loc.city) + " → " + esc(d) + "</strong><br>" +
        '<span class="muted">' + buses.length + " buses" +
        (min ? ' · from <span class="price">' + money(min) + "</span>" : "") + "</span></button>";
    }).join("");
    $$("#nearRoutes [data-near-route]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.dataset.nearRoute.split("|");
        $("#fromCity").value = parts[0]; $("#toCity").value = parts[1];
        if (!$("#travelDate").value) $("#travelDate").value = todayStr(1);
        doSearch();
      });
    });
  }
  function applyLocation(loc, opts) {
    opts = opts || {};
    lastLocation = loc; save("lastLocation", loc);
    if (opts.fillFrom !== false) {
      $("#fromCity").value = loc.city;
      if ($("#toCity").value === loc.city) {
        $("#toCity").value = loc.city === "Bengaluru" ? "Hyderabad" : "Bengaluru";
      }
    }
    var bits = ["📍 " + (loc.area ? loc.area + ", " : "") + loc.city + ", " + loc.state];
    if (loc.km != null && loc.km > 1) bits.push("nearest BUS360 city ~" + loc.km + " km away");
    if (loc.accuracy != null) bits.push("±" + Math.round(loc.accuracy) + " m");
    var status = $("#locStatus");
    if (status) status.textContent = bits.join(" · ") +
      (loc.accuracy != null && loc.accuracy > 1000
        ? " · Low accuracy — on iPhone enable Settings → Privacy → Location Services → Precise Location for exact area."
        : "");
    var btn = $("#locBtn");
    if (btn) btn.innerHTML = "📍 Refresh my location";
    renderNear(loc);
    try { document.dispatchEvent(new CustomEvent("bus360:location", { detail: loc })); } catch (e) {}
  }
  function reverseGeocodeArea(lat, lng) {
    if (!window.fetch) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 4000) : null;
    return fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" +
      lat + "&longitude=" + lng + "&localityLanguage=en",
      ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (timer) clearTimeout(timer);
        if (!j) return null;
        return j.locality || j.city || null;
      })
      .catch(function () { if (timer) clearTimeout(timer); return null; });
  }
  /* cb(loc|null, errorMessage|null). Never blocks manual search. */
  function detectLocation(cb) {
    if (!navigator.geolocation) {
      cb(null, "Location is not supported in this browser — please type your city manually.");
      return;
    }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lng = pos.coords.longitude;
      var near = D.nearestCity(lat, lng);
      if (!near) { cb(null, "Could not match your location to a BUS360 city — please type it manually."); return; }
      reverseGeocodeArea(lat, lng).then(function (area) {
        cb({ city: near.city, state: near.state, km: near.km, area: area,
             lat: lat, lng: lng, accuracy: pos.coords.accuracy, at: Date.now() }, null);
      });
    }, function (err) {
      var msg = err && err.code === 1
        ? "Location permission denied — no problem, type your city manually, or allow location in browser settings and tap again."
        : "Could not detect your location — please type your city manually.";
      cb(null, msg);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }
  function wireLocationButton() {
    var btn = $("#locBtn"); if (!btn) return;
    if (lastLocation && lastLocation.city) {
      applyLocation(lastLocation, { fillFrom: true });
      var status = $("#locStatus");
      if (status) status.textContent = "Last location: " + status.textContent.replace(/^📍 /, "");
    }
    btn.addEventListener("click", function () {
      btn.disabled = true; btn.textContent = "📍 Detecting location…";
      detectLocation(function (loc, errMsg) {
        btn.disabled = false;
        if (!loc) {
          btn.innerHTML = "📍 Use my current location";
          var status = $("#locStatus");
          if (status) status.textContent = errMsg;
          try { document.dispatchEvent(new CustomEvent("bus360:location-denied", { detail: errMsg })); } catch (e) {}
          toast("Location not detected — manual search still works");
          return;
        }
        applyLocation(loc);
        toast("From city set to " + loc.city);
      });
    });
  }
  window.BUS360_LOCATION = { detect: detectLocation, nearestCity: D.nearestCity,
    apply: applyLocation, last: function () { return lastLocation; } };

  /* ---------- PWA install (app) ---------- */
  var deferredInstall = null;
  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent || ""); }
  function updateInstallUI() {
    var btn = $("#installBtn");
    if (btn) btn.hidden = isStandalone();
  }
  function showInstallHelp() {
    var modal = $("#installModal"), steps = $("#installSteps");
    if (!modal || !steps) return;
    steps.innerHTML = isIOS()
      ? "<p><strong>iPhone / iPad (Safari):</strong></p><ol class='install-steps'>" +
        "<li>Tap the <strong>Share</strong> button (square with arrow) in Safari</li>" +
        "<li>Scroll and tap <strong>Add to Home Screen</strong></li>" +
        "<li>Tap <strong>Add</strong> — BUS360 app icon appears on your home screen</li></ol>" +
        "<p class='muted'>Note: use Safari; Chrome on iPhone cannot install apps.</p>"
      : "<p><strong>Android / Chrome:</strong></p><ol class='install-steps'>" +
        "<li>Tap the browser <strong>⋮ menu</strong></li>" +
        "<li>Tap <strong>Install app</strong> / <strong>Add to Home screen</strong></li>" +
        "<li>Tap <strong>Install</strong> — BUS360 opens like a real app, full screen</li></ol>";
    modal.hidden = false;
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferredInstall = e; updateInstallUI();
  });
  window.addEventListener("appinstalled", function () {
    deferredInstall = null; updateInstallUI(); toast("BUS360 app installed 🎉");
  });
  function wireInstall() {
    updateInstallUI();
    var btn = $("#installBtn");
    if (btn) btn.addEventListener("click", function () {
      if (deferredInstall) {
        deferredInstall.prompt();
        deferredInstall.userChoice.then(function () { deferredInstall = null; updateInstallUI(); });
      } else showInstallHelp();
    });
    var close = $("#installCloseBtn");
    if (close) close.addEventListener("click", function () { $("#installModal").hidden = true; });
    var modal = $("#installModal");
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) modal.hidden = true; });
    var more = $("#moreBtn");
    if (more) more.addEventListener("click", function () { setDrawer(true); });
    setTimeout(function () {
      var splash = $("#splash");
      if (splash) { splash.classList.add("hide"); setTimeout(function () { splash.remove(); }, 450); }
    }, 650);
    /* Manifest shortcut deep-links: ?view=search|bookings|hotels-near */
    try {
      var view = new URLSearchParams(location.search).get("view");
      if (view === "hotels-near") {
        show("home");
        setTimeout(function () { var b = $("#locBtn"); if (b) b.click(); }, 400);
      } else if (view && $("#view-" + view)) show(view);
    } catch (e) {}
  }
  window.BUS360_PWA = { isStandalone: isStandalone, isIOS: isIOS,
    showInstallHelp: showInstallHelp, updateInstallUI: updateInstallUI };
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }


  /* ---------- search & results ---------- */
  function findCity(name) {
    if (D.findPlace) return D.findPlace(name);
    name = (name || "").trim().toLowerCase();
    return D.cities.filter(function (c) { return c.name.toLowerCase() === name; })[0] || null;
  }
  /* AbhiBus-style place autocomplete: place + district/state, capped list */
  function wirePlaceAutocomplete(input) {
    if (!input || input.dataset.acWired) return;
    input.dataset.acWired = "1";
    input.removeAttribute("list");
    input.setAttribute("autocomplete", "off");
    var field = input.closest(".field") || input.parentNode;
    field.classList.add("ac-field");
    var box = document.createElement("div");
    box.className = "ac-box"; box.hidden = true; box.setAttribute("role", "listbox");
    field.appendChild(box);
    var items = [], active = -1;
    function close() { box.hidden = true; active = -1; }
    function render(list, heading) {
      items = list; active = -1;
      if (!list.length) {
        box.innerHTML = '<div class="ac-empty">No place found — try a nearby town name</div>';
        box.hidden = false; return;
      }
      box.innerHTML = (heading ? '<div class="ac-head">' + esc(heading) + "</div>" : "") +
        list.map(function (c, i) {
          return '<button type="button" class="ac-item" role="option" data-ac="' + i + '">' +
            '<span class="ac-pin">📍</span><span class="ac-text"><strong>' + esc(c.display || c.name) +
            "</strong><small>" + esc([c.district, c.state].filter(Boolean).join(", ")) +
            "</small></span></button>";
        }).join("");
      box.hidden = false;
      Array.prototype.slice.call(box.querySelectorAll(".ac-item")).forEach(function (btn) {
        btn.addEventListener("mousedown", function (e) {
          e.preventDefault(); pick(items[Number(btn.dataset.ac)]);
        });
      });
    }
    function pick(c) {
      if (!c) return;
      input.value = c.name; close();
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function refresh() {
      var q = input.value.trim();
      if (q.length < 2) {
        var recent = state.recent.map(function (r) { return D.findPlace(r.from); }).filter(Boolean);
        render(D.searchPlaces("", 10), recent.length ? "Popular places" : "Popular places");
        return;
      }
      render(D.searchPlaces(q, 12), "");
    }
    input.addEventListener("focus", refresh);
    input.addEventListener("input", refresh);
    input.addEventListener("blur", function () { setTimeout(close, 150); });
    input.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = e.key === "ArrowDown"
          ? Math.min(items.length - 1, active + 1) : Math.max(0, active - 1);
        Array.prototype.slice.call(box.querySelectorAll(".ac-item")).forEach(function (b, i) {
          b.classList.toggle("active", i === active);
        });
      } else if (e.key === "Enter" && active >= 0) {
        e.preventDefault(); pick(items[active]);
      } else if (e.key === "Escape") close();
    });
  }
  $("#searchForm").addEventListener("submit", function (e) { e.preventDefault(); doSearch(); });

  function doSearch() {
    var err = $("#searchError"); err.hidden = true;
    var from = findCity($("#fromCity").value), to = findCity($("#toCity").value);
    var date = $("#travelDate").value;
    if (!from || !to) { err.textContent = "Please pick cities from the list."; err.hidden = false; return; }
    if (from.name === to.name) { err.textContent = "Source and destination cannot be the same."; err.hidden = false; return; }
    if (!date) { err.textContent = "Please choose a journey date."; err.hidden = false; return; }
    $("#fromCity").value = from.name; $("#toCity").value = to.name;
    state.search = { from: from.name, to: to.name, date: date,
      returnDate: $("#returnDate").value || null,
      passengers: Number($("#passengers").value) };
    state.recent = [{ from: from.name, to: to.name }].concat(
      state.recent.filter(function (r) { return !(r.from === from.name && r.to === to.name); })).slice(0, 4);
    save("recent", state.recent); renderRecent();
    buildOperatorFilters();
    applyFilters();
    show("search");
  }
  function buildOperatorFilters() {
    var ops = {};
    routeBuses(state.search.from, state.search.to).forEach(function (b) { ops[b.operator] = true; });
    $("#fOperators").innerHTML = Object.keys(ops).sort().map(function (o) {
      return '<label><input type="checkbox" class="f-op" value="' + esc(o) + '"> ' + esc(o) + "</label>";
    }).join("") || '<span class="muted">No operators</span>';
    $$("#filters input, #filters select").forEach(function (el) {
      el.onchange = applyFilters; el.oninput = applyFilters;
    });
  }
  function timeBucket(mins) {
    var h = Math.floor((mins % 1440) / 60);
    if (h >= 5 && h < 12) return "morning";
    if (h >= 12 && h < 17) return "afternoon";
    if (h >= 17 && h < 22) return "evening";
    return "night";
  }
  function seatsLeft(bus, date) {
    var bookedLocal = {};
    state.bookings.forEach(function (bk) {
      if (bk.busId === bus.id && bk.date === date && bk.status === "confirmed")
        bk.seats.forEach(function (s) { bookedLocal[s] = true; });
    });
    return D.seatMap(bus, date).filter(function (s) { return !s.booked && !bookedLocal[s.id]; }).length;
  }
  function applyFilters() {
    if (!state.search) return;
    var acVals = $$(".f-ac:checked").map(function (e) { return e.value; });
    var layoutVals = $$(".f-layout:checked").map(function (e) { return e.value; });
    var timeVals = $$(".f-time:checked").map(function (e) { return e.value; });
    var opVals = $$(".f-op:checked").map(function (e) { return e.value; });
    var govtVals = $$(".f-govt:checked").map(function (e) { return e.value; });
    var maxPrice = Number($("#fPrice").value);
    var minRating = Number($("#fRating").value);
    $("#priceVal").textContent = "· up to " + money(maxPrice);

    var list = routeBuses(state.search.from, state.search.to).filter(function (b) {
      return true &&
        (!acVals.length || acVals.indexOf(b.ac ? "ac" : "nonac") >= 0) &&
        (!layoutVals.length || layoutVals.indexOf(b.layout) >= 0) &&
        (!timeVals.length || timeVals.indexOf(timeBucket(b.departureMins)) >= 0) &&
        (!opVals.length || opVals.indexOf(b.operator) >= 0) &&
        (!govtVals.length || govtVals.indexOf(b.govt ? "govt" : "private") >= 0) &&
        b.price <= maxPrice && b.rating >= minRating;
    });
    var sort = $("#sortBy").value;
    list.sort(function (a, b) {
      if (sort === "priceLow") return a.price - b.price;
      if (sort === "priceHigh") return b.price - a.price;
      if (sort === "duration") return a.durationMins - b.durationMins;
      if (sort === "rating") return b.rating - a.rating;
      return a.departureMins - b.departureMins;
    });
    state.results = list;
    $("#resultsTitle").textContent = state.search.from + " → " + state.search.to;
    $("#resultsSub").textContent = prettyDate(state.search.date) + " · " +
      state.search.passengers + " passenger(s)" +
      (state.search.returnDate ? " · Return " + prettyDate(state.search.returnDate) : "") +
      " · Demo inventory";
    $("#resultCount").textContent = list.length + " bus(es) found";
    $("#noResults").hidden = list.length > 0;
    $("#results").innerHTML = list.map(function (b) {
      var left = seatsLeft(b, state.search.date);
      return '<article class="bus-card glass">' +
        "<div><div class='op'>" + esc(b.operator) + (b.govt ? " <span class='govt-badge'>GOVT</span>" : "") + "</div>" +
        "<div class='cat'>" + (b.service ? esc(b.service) + " · " : "") + esc(b.category) + " · " + esc(b.busNumber) + "</div>" +
        "<span class='rating'>★ " + b.rating.toFixed(1) + "</span> " +
        "<span class='muted'>" + b.ratingCount.toLocaleString("en-IN") + " ratings</span>" +
        "<div class='amenities'>" + b.amenities.map(function (a) { return "<span>" + esc(a) + "</span>"; }).join("") + "</div></div>" +
        "<div class='times'><div><strong>" + b.departure + "</strong><span>" + esc(b.from) + "</span></div>" +
        "<div class='line'></div><div class='dur'>" + b.duration + "<br>" + b.km + " km</div><div class='line'></div>" +
        "<div><strong>" + b.arrival + ((b.dayOffset || (b.nextDay ? 1 : 0)) ? " +" + (b.dayOffset || 1) + "d" : "") + "</strong><span>" + esc(b.to) + "</span></div></div>" +
        "<div class='fare-box'><div class='fare'>" + money(b.price) + "</div>" +
        "<div class='per'>per seat</div>" +
        (left <= 8 ? "<div class='seats-left'>" + left + " seats left</div>" : "<div class='muted'>" + left + " seats available</div>") +
        "<button class='btn primary' data-select-bus='" + b.id + "' style='margin-top:10px'>Select Seats</button></div>" +
        "</article>";
    }).join("");
    $$("[data-select-bus]").forEach(function (btn) {
      btn.addEventListener("click", function () { openSeats(btn.dataset.selectBus); });
    });
    renderActiveFilterChips(list.length);
  }
  function activeFilterItems() {
    var items = [];
    $$("#filters input[type=checkbox]:checked").forEach(function (el) {
      var lab = el.closest("label");
      items.push({ label: lab ? lab.textContent.trim() : el.value, el: el });
    });
    if (Number($("#fPrice").value) < 8000)
      items.push({ label: "Up to " + money(Number($("#fPrice").value)), el: $("#fPrice"), reset: "8000" });
    if (Number($("#fRating").value) > 0)
      items.push({ label: "Rating " + $("#fRating").value + "+", el: $("#fRating"), reset: "0" });
    return items;
  }
  function renderActiveFilterChips(count) {
    var items = activeFilterItems();
    var badge = $("#activeFilterCount");
    if (badge) { badge.hidden = !items.length; badge.textContent = items.length; }
    var apply = $("#filtersApplyBtn");
    if (apply && typeof count === "number") apply.textContent = "Show " + count + " bus(es)";
    var wrap = $("#activeFilterChips");
    if (!wrap) return;
    wrap.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="filter-chip" data-chip="' + i + '">' +
        esc(it.label) + ' <span aria-hidden="true">✕</span></button>';
    }).join("");
    $$("#activeFilterChips .filter-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var it = items[Number(btn.dataset.chip)];
        if (!it) return;
        if (it.el.type === "checkbox") it.el.checked = false; else it.el.value = it.reset;
        applyFilters();
      });
    });
  }
  function setFiltersSheet(open) {
    var sheet = $("#filters"), overlay = $("#filtersOverlay"), btn = $("#filtersOpenBtn");
    if (!sheet) return;
    sheet.classList.toggle("open", !!open);
    if (overlay) overlay.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("filters-open", !!open);
  }
  (function wireFiltersSheet() {
    var openBtn = $("#filtersOpenBtn"), closeBtn = $("#filtersCloseBtn"),
        applyBtn = $("#filtersApplyBtn"), overlay = $("#filtersOverlay");
    if (openBtn) openBtn.addEventListener("click", function () { setFiltersSheet(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setFiltersSheet(false); });
    if (applyBtn) applyBtn.addEventListener("click", function () { setFiltersSheet(false); });
    if (overlay) overlay.addEventListener("click", function () { setFiltersSheet(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setFiltersSheet(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024) setFiltersSheet(false);
    });
  })();
  $("#sortBy").addEventListener("change", applyFilters);
  $("#clearFilters").addEventListener("click", function () {
    $$("#filters input[type=checkbox]").forEach(function (e) { e.checked = false; });
    $("#fPrice").value = 8000; $("#fRating").value = "0"; applyFilters();
  });

  /* ---------- seat selection (3D + 2D) ---------- */
  function openSeats(busId) {
    var bus = allBuses().filter(function (b) { return b.id === busId; })[0];
    if (!bus || !state.search) return;
    state.bus = bus; state.date = state.search.date; state.selected = [];
    state.deck = "Lower"; state.offer = null;
    var bookedLocal = {};
    state.bookings.forEach(function (bk) {
      if (bk.busId === bus.id && bk.date === state.date && bk.status === "confirmed")
        bk.seats.forEach(function (s) { bookedLocal[s] = true; });
    });
    state.seats = D.seatMap(bus, state.date).map(function (s) {
      if (bookedLocal[s.id]) s.booked = true;
      return s;
    });
    $("#seatTitle").textContent = bus.operator + " · " + bus.category;
    $("#seatSub").textContent = bus.from + " → " + bus.to + " · " + prettyDate(state.date) +
      " · " + bus.departure + " – " + bus.arrival + ((bus.dayOffset || (bus.nextDay ? 1 : 0)) ? " (+" + (bus.dayOffset || 1) + " day)" : "") +
      " · " + bus.busNumber;
    $("#deckToggle").hidden = bus.layout !== "sleeper";
    $$("#deckToggle .toggle").forEach(function (t) {
      t.classList.toggle("active", t.dataset.deck === "Lower");
    });
    var bp = D.pointsFor(bus.from, bus.departureMins, "boarding");
    var dp = D.pointsFor(bus.to, bus.arrivalMins, "dropping");
    $("#boardingPoint").innerHTML = bp.map(function (p) {
      return "<option>" + esc(p.name) + " — " + p.time + "</option>";
    }).join("");
    $("#droppingPoint").innerHTML = dp.map(function (p) {
      return "<option>" + esc(p.name) + " — " + p.time + "</option>";
    }).join("");
    setMode("3d");
    renderSeats(); renderPassengerFields(); updateFare();
    show("seats");
  }
  $("#backToResults").addEventListener("click", function () { show("search"); });
  $("#backToSeats").addEventListener("click", function () { show("seats"); });
  $$("#deckToggle .toggle").forEach(function (t) {
    t.addEventListener("click", function () {
      state.deck = t.dataset.deck;
      $$("#deckToggle .toggle").forEach(function (x) { x.classList.toggle("active", x === t); });
      renderSeats();
    });
  });
  function setMode(mode) {
    state.mode = mode;
    $("#mode3d").classList.toggle("active", mode === "3d");
    $("#mode2d").classList.toggle("active", mode === "2d");
    $("#bus3dWrap").hidden = mode !== "3d";
    $("#bus2dWrap").hidden = mode !== "2d";
  }
  $("#mode3d").addEventListener("click", function () { setMode("3d"); });
  $("#mode2d").addEventListener("click", function () { setMode("2d"); });

  function visibleSeats() {
    if (!state.bus) return [];
    if (state.bus.layout === "sleeper")
      return state.seats.filter(function (s) { return s.deck === state.deck; });
    return state.seats;
  }
  function seatClass(s) {
    return (s.booked ? " booked" : "") +
      (state.selected.indexOf(s.id) >= 0 ? " selected" : "") +
      (s.ladies ? " ladies" : "");
  }
  var dragMovedAt = 0;
  function toggleSeat(id) {
    if (Date.now() - dragMovedAt < 180) return;
    var seat = state.seats.filter(function (s) { return s.id === id; })[0];
    if (!seat || seat.booked) return;
    var i = state.selected.indexOf(id);
    if (i >= 0) state.selected.splice(i, 1);
    else {
      if (state.selected.length >= 6) { toast("Maximum 6 seats per booking"); return; }
      state.selected.push(id);
    }
    renderSeats(); renderPassengerFields(); updateFare();
  }
  function renderSeats() {
    var seats = visibleSeats();
    /* 3D interior */
    var wrap = $("#bus3d");
    var rows = state.bus.layout === "sleeper" ? 5 : 10;
    wrap.style.minHeight = (rows * 62 + 90) + "px";
    var html = '<div class="bus-floor"></div><div class="bus-nose">BUS360 · FRONT</div>';
    seats.forEach(function (s) {
      var x, y;
      if (state.bus.layout === "sleeper") {
        x = [7, 56, 79][s.col]; y = 74 + (s.row - 1) * 62;
      } else {
        x = [3, 26, 57, 80][s.col]; y = 74 + (s.row - 1) * 58;
      }
      html += '<button type="button" class="seat3d' + seatClass(s) + '" data-seat="' + s.id +
        '" style="left:' + x + "%;top:" + y + 'px" ' + (s.booked ? "disabled" : "") +
        ' aria-label="Seat ' + s.id + '">' + s.id +
        "<small>" + (s.booked ? "Booked" : money(s.fare)) + "</small></button>";
    });
    wrap.innerHTML = html;
    applyTilt();
    /* 2D map */
    var grid = $("#seatGrid");
    grid.style.gridTemplateColumns = state.bus.layout === "sleeper"
      ? "1fr .5fr 1fr 1fr" : "1fr 1fr .5fr 1fr 1fr";
    var cells = [];
    if (state.bus.layout === "sleeper") {
      for (var r = 1; r <= 5; r++) {
        var rowSeats = seats.filter(function (s) { return s.row === r; });
        cells.push(rowSeats[0], null, rowSeats[1], rowSeats[2]);
      }
    } else {
      for (var r2 = 1; r2 <= 10; r2++) {
        var rs = seats.filter(function (s) { return s.row === r2; });
        cells.push(rs[0], rs[1], null, rs[2], rs[3]);
      }
    }
    grid.innerHTML = cells.map(function (s) {
      if (!s) return '<span class="seat2d aisle"></span>';
      return '<button type="button" class="seat2d' + seatClass(s) + '" data-seat="' + s.id + '" ' +
        (s.booked ? "disabled" : "") + ">" + s.id +
        "<small>" + (s.booked ? "Booked" : money(s.fare)) + "</small></button>";
    }).join("");
    $$("[data-seat]").forEach(function (b) {
      b.addEventListener("click", function () { toggleSeat(b.dataset.seat); });
    });
  }
  /* drag to rotate the 3D interior (mouse + touch) */
  var tilt = { x: 42, y: 0 }, dragging = null;
  function applyTilt() {
    $("#bus3d").style.transform = "rotateX(" + tilt.x + "deg) rotateY(" + tilt.y + "deg)";
  }
  (function initDrag() {
    var wrap = $("#bus3dWrap");
    wrap.addEventListener("pointerdown", function (e) {
      dragging = { x: e.clientX, y: e.clientY, tx: tilt.x, ty: tilt.y, moved: false };
    });
    wrap.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - dragging.x, dy = e.clientY - dragging.y;
      if (Math.abs(dx) + Math.abs(dy) > 7) dragging.moved = true;
      if (!dragging.moved) return;
      tilt.y = Math.max(-30, Math.min(30, dragging.ty + dx * 0.22));
      tilt.x = Math.max(24, Math.min(64, dragging.tx - dy * 0.18));
      applyTilt();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
      wrap.addEventListener(ev, function () {
        if (dragging && dragging.moved) dragMovedAt = Date.now();
        dragging = null;
      });
    });
  })();

  function selectedSeatObjs() {
    return state.selected.map(function (id) {
      return state.seats.filter(function (s) { return s.id === id; })[0];
    }).filter(Boolean);
  }
  function fareBreakdown() {
    var seats = selectedSeatObjs();
    var base = seats.reduce(function (a, s) { return a + s.fare; }, 0);
    var fee = seats.length * 30;
    var discount = 0;
    if (state.offer && base + fee >= (state.offer.minFare || 0) &&
        seats.length >= (state.offer.minSeats || 1)) {
      discount = state.offer.discount ||
        Math.min(state.offer.maxDiscount || 0, Math.round((base + fee) * (state.offer.discountPct || 0) / 100));
    }
    return { base: base, fee: fee, discount: discount, total: Math.max(0, base + fee - discount) };
  }
  function updateFare() {
    var f = fareBreakdown();
    $("#selSeats").textContent = state.selected.length ? state.selected.join(", ") : "None";
    $("#totalFare").textContent = money(f.total);
  }
  function renderPassengerFields() {
    var old = $$("#passengerFields .p-name").map(function (e) { return e.value; });
    var oldAge = $$("#passengerFields .p-age").map(function (e) { return e.value; });
    var oldGen = $$("#passengerFields .p-gender").map(function (e) { return e.value; });
    var n = Math.max(1, state.selected.length);
    $("#passengerFields").innerHTML = "";
    for (var i = 0; i < n; i++) {
      var div = document.createElement("div");
      div.className = "passenger-row";
      div.innerHTML =
        "<label>Passenger " + (i + 1) + (state.selected[i] ? " · Seat " + state.selected[i] : "") +
        ' <input class="p-name" placeholder="Full name" value="' + esc(old[i] || "") + '"></label>' +
        '<label>Age <input class="p-age" type="number" min="1" max="110" placeholder="Age" value="' + esc(oldAge[i] || "") + '"></label>' +
        '<label>Gender <select class="p-gender"><option value="">Select</option>' +
        ["Male", "Female", "Other"].map(function (g) {
          return "<option" + (oldGen[i] === g ? " selected" : "") + ">" + g + "</option>";
        }).join("") + "</select></label>";
      $("#passengerFields").appendChild(div);
    }
  }

  /* ---------- booking -> payment ---------- */
  $("#bookingForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("#bookingError"); err.hidden = true;
    function fail(m) { err.textContent = m; err.hidden = false; }
    if (!state.selected.length) return fail("Please select at least one seat.");
    var names = $$("#passengerFields .p-name"), ages = $$("#passengerFields .p-age"),
        gens = $$("#passengerFields .p-gender"), passengers = [];
    for (var i = 0; i < names.length; i++) {
      if (!names[i].value.trim()) return fail("Enter passenger " + (i + 1) + " name.");
      var age = Number(ages[i].value);
      if (!age || age < 1 || age > 110) return fail("Enter a valid age for passenger " + (i + 1) + ".");
      if (!gens[i].value) return fail("Select gender for passenger " + (i + 1) + ".");
      passengers.push({ name: names[i].value.trim(), age: age, gender: gens[i].value,
        seat: state.selected[i] });
    }
    var phone = $("#pPhone").value.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(phone)) return fail("Enter a valid 10-digit Indian mobile number.");
    var email = $("#pEmail").value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");

    state.pendingBooking = {
      busId: state.bus.id, operator: state.bus.operator, category: state.bus.category,
      busNumber: state.bus.busNumber, from: state.bus.from, to: state.bus.to,
      date: state.date, departure: state.bus.departure, arrival: state.bus.arrival,
      nextDay: state.bus.nextDay, seats: state.selected.slice(),
      boarding: $("#boardingPoint").value, dropping: $("#droppingPoint").value,
      passengers: passengers, phone: phone, email: email
    };
    renderPayment();
    show("payment");
  });

  function renderPayment() {
    var f = fareBreakdown(), b = state.pendingBooking;
    $("#fareSummary").innerHTML =
      "<div><span>" + esc(b.operator) + " · " + esc(b.from) + " → " + esc(b.to) + "</span><strong>" + prettyDate(b.date) + "</strong></div>" +
      "<div><span>Seats " + esc(b.seats.join(", ")) + "</span><strong>" + money(f.base) + "</strong></div>" +
      "<div><span>Convenience fee</span><strong>" + money(f.fee) + "</strong></div>" +
      (f.discount ? "<div><span>Offer " + esc(state.offer.code) + "</span><strong>-" + money(f.discount) + "</strong></div>" : "") +
      "<div class='grand'><span>Total payable (demo)</span><strong>" + money(f.total) + "</strong></div>";
    $("#payBtn").textContent = "Pay " + money(f.total) + " (Demo)";
    renderPayDetail();
  }
  function renderPayDetail() {
    var m = document.querySelector("input[name=payMethod]:checked").value;
    var html = {
      upi: "<label>UPI ID (demo) <input id='upiId' placeholder='yourname@okbank'></label><p>Demo only — no collect request is sent.</p>",
      card: "<p>Card payments are disabled in this demo build. No card number is asked for, collected or stored. Choose UPI / Net Banking / Wallet to complete the demo flow.</p>",
      netbanking: "<label>Bank <select id='bankSel'><option>SBI</option><option>HDFC Bank</option><option>ICICI Bank</option><option>Axis Bank</option><option>Other</option></select></label><p>Demo only — you will not be redirected to a bank.</p>",
      wallet: "<label>Wallet <select id='walletSel'><option>Paytm Wallet</option><option>PhonePe Wallet</option><option>Amazon Pay</option></select></label><p>Demo only — no wallet is debited.</p>"
    };
    $("#payDetail").innerHTML = html[m];
  }
  $$("input[name=payMethod]").forEach(function (r) { r.addEventListener("change", renderPayDetail); });
  $("#applyOffer").addEventListener("click", function () {
    var code = $("#offerCode").value.trim().toUpperCase();
    var offer = D.offers.filter(function (o) { return o.code === code; })[0];
    var msg = $("#offerMsg");
    if (!offer) { state.offer = null; msg.textContent = "Invalid offer code."; }
    else {
      var f0 = fareBreakdown();
      if (f0.base + f0.fee < (offer.minFare || 0))
        msg.textContent = offer.code + " needs a fare of at least " + money(offer.minFare) + ".";
      else if (state.selected.length < (offer.minSeats || 1))
        msg.textContent = offer.code + " needs at least " + offer.minSeats + " seats.";
      else { state.offer = offer; msg.textContent = offer.code + " applied: " + offer.title; }
      if (msg.textContent.indexOf("applied") < 0) state.offer = null;
    }
    renderPayment();
  });

  function makePnr() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    var seed = Date.now() ^ D.hashStr(state.pendingBooking.phone + state.selected.join());
    for (var i = 0; i < 6; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; s += chars[seed % chars.length]; }
    return "BUS360" + s;
  }
  function apiPost(path, body) {
    if (!state.apiOk) return Promise.resolve(null);
    return fetch(API_BASE + path, { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  $("#payBtn").addEventListener("click", function () {
    var err = $("#payError"); err.hidden = true;
    var method = document.querySelector("input[name=payMethod]:checked").value;
    if (method === "card") {
      err.textContent = "Card payment is disabled in demo. Please choose UPI, Net Banking or Wallet.";
      err.hidden = false; return;
    }
    if (method === "upi") {
      var upi = ($("#upiId") || {}).value || "";
      if (upi && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(upi.trim())) {
        err.textContent = "Enter a valid UPI ID like yourname@okbank, or leave it blank for demo.";
        err.hidden = false; return;
      }
    }
    var btn = $("#payBtn"); btn.disabled = true; btn.textContent = "Processing demo payment…";
    var f = fareBreakdown();
    var booking = Object.assign({}, state.pendingBooking, {
      id: makePnr(), status: "confirmed", fare: f, total: f.total,
      paymentMethod: method, paymentStatus: "demo-paid",
      txnId: "DEMO" + Date.now().toString(36).toUpperCase(),
      bookedAt: new Date().toISOString(),
      userEmail: state.session ? state.session.email : (state.pendingBooking.email || "")
    });
    setTimeout(function () {
      state.bookings.unshift(booking);
      save("bookings", state.bookings);
      updateBookingCount();
      apiPost("/api/payments/demo", { bookingId: booking.id, method: method, amount: f.total });
      apiPost("/api/bookings", booking);
      btn.disabled = false;
      renderTicket(booking);
      show("success");
      toast("Booking confirmed · " + booking.id);
    }, 900);
  });

  /* ---------- ticket & my bookings ---------- */
  function ticketHtml(b) {
    if (b.type && b.type !== "bus" && window.BUS360_TRAVEL_UI) return window.BUS360_TRAVEL_UI.ticketHtml(b);
    return '<div class="ticket"><div class="ticket-brand"><img src="logo.svg" alt="" width="34" height="34">' +
      "<strong>BUS<em>360</em></strong></div>" +
      '<div class="pnr">' + esc(b.id) + "</div>" +
      "<p class='muted'>" + esc(b.operator) + " · " + esc(b.category) + " · " + esc(b.busNumber) + "</p>" +
      '<div class="ticket-grid">' +
      "<div><span>Route</span><strong>" + esc(b.from) + " → " + esc(b.to) + "</strong></div>" +
      "<div><span>Date</span><strong>" + prettyDate(b.date) + "</strong></div>" +
      "<div><span>Departure</span><strong>" + esc(b.departure) + "</strong></div>" +
      "<div><span>Arrival</span><strong>" + esc(b.arrival) + ((b.dayOffset || (b.nextDay ? 1 : 0)) ? " (+" + (b.dayOffset || 1) + " day)" : "") + "</strong></div>" +
      "<div><span>Boarding</span><strong>" + esc(b.boarding) + "</strong></div>" +
      "<div><span>Dropping</span><strong>" + esc(b.dropping) + "</strong></div>" +
      "<div><span>Seats</span><strong>" + esc(b.seats.join(", ")) + "</strong></div>" +
      "<div><span>Passengers</span><strong>" + b.passengers.map(function (p) {
        return esc(p.name) + " (" + p.age + ", " + esc(p.gender) + ", " + esc(p.seat) + ")";
      }).join("<br>") + "</strong></div>" +
      "<div><span>Total paid (demo)</span><strong>" + money(b.total) + " · " + esc(b.paymentMethod.toUpperCase()) + "</strong></div>" +
      "<div><span>Transaction</span><strong>" + esc(b.txnId) + "</strong></div>" +
      "</div></div>";
  }
  var lastBooking = null;
  function renderTicket(b) { lastBooking = b; $("#ticket").innerHTML = ticketHtml(b); }
  $("#goBookings").addEventListener("click", function () { show("bookings"); });
  $("#printTicket").addEventListener("click", function () {
    if (!lastBooking) return;
    var w = window.open("", "_blank");
    if (!w) { window.print(); return; }
    w.document.write("<html><head><title>BUS360 Ticket " + esc(lastBooking.id) + "</title>" +
      "<style>body{font-family:system-ui;padding:32px}h1{color:#C94B1C}.pnr{font-size:28px;font-weight:900}" +
      "td{padding:7px 18px 7px 0}span{color:#666}</style></head><body>" +
      "<h1>BUS360 Ticket</h1><p>Your Journey, Your Seat, Your Experience.</p>" +
      ticketHtml(lastBooking).replace(/class="[^"]*"/g, "") +
      "<p>Demo ticket — not valid for travel.</p></body></html>");
    w.document.close(); w.focus(); w.print();
  });
  function updateBookingCount() {
    $("#bookingCount").textContent = state.bookings.filter(function (b) {
      return b.status === "confirmed";
    }).length;
  }
  function renderBookings() {
    var list = state.bookings;
    $("#noBookings").hidden = list.length > 0;
    $("#myBookings").innerHTML = list.map(function (b) {
      var type = b.type || "bus";
      var title = b.title || (b.from + " \u2192 " + b.to);
      var meta = b.meta || (b.operator + " \u00b7 " + b.category + " \u00b7 Seats " + (b.seats || []).join(", ") + " \u00b7 " + b.id);
      var sub = b.sub || ("Boarding: " + (b.boarding || ""));
      return '<article class="booking-card glass"><div>' +
        "<span class='type-badge type-" + esc(type) + "'>" + esc(type.toUpperCase()) + "</span> " +
        "<strong>" + esc(title) + "</strong> \u00b7 " + prettyDate(b.date) +
        (b.departure ? " \u00b7 " + esc(b.departure) : "") +
        "<br><span class='muted'>" + esc(meta) + "</span><br>" +
        "<span class='muted'>" + esc(sub) + "</span></div>" +
        "<div style='text-align:right'><span class='status " + b.status + "'>" +
        (b.status === "confirmed" ? "Confirmed" : "Cancelled") + "</span>" +
        "<div style='margin:10px 0'><strong>" + money(b.total) + "</strong></div>" +
        '<button class="btn ghost small" data-view-ticket="' + b.id + '">Ticket</button> ' +
        (b.status === "confirmed"
          ? '<button class="btn ghost small" data-cancel="' + b.id + '">Cancel</button>' : "") +
        "</div></article>";
    }).join("");
    $$("[data-cancel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm("Cancel booking " + btn.dataset.cancel + "?")) return;
        state.bookings.forEach(function (b) {
          if (b.id === btn.dataset.cancel) b.status = "cancelled";
        });
        save("bookings", state.bookings);
        apiPost("/api/bookings/" + btn.dataset.cancel + "/cancel", {});
        updateBookingCount(); renderBookings();
        toast("Booking cancelled · seats released");
      });
    });
    $$("[data-view-ticket]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var b = state.bookings.filter(function (x) { return x.id === btn.dataset.viewTicket; })[0];
        if (b) { renderTicket(b); show("success"); }
      });
    });
  }

  /* ---------- auth (demo, browser-local) ---------- */
  function simpleHash(s) { return String(D.hashStr("bus360$" + s)); }
  function updateAuthUI() {
    var logged = !!state.session;
    var name = logged ? (state.session.name || "Traveller") : "";
    var first = logged ? String(name).trim().split(/\s+/)[0] : "";
    var initial = logged ? (first.charAt(0) || "T").toUpperCase() : "👤";
    var sub = logged ? (state.session.email || state.session.phone || "") : "";
    $("#loginBtn").hidden = logged;
    $("#accountWrap").hidden = !logged;
    var drawerLogin = $("#drawerLoginBtn");
    if (drawerLogin) drawerLogin.hidden = logged;
    ["#profileAvatar", "#accountAvatar", "#drawerAvatar", "#profilePageAvatar"].forEach(function (id) {
      var el = $(id); if (el) el.textContent = initial;
    });
    var pn = $("#profileName"); if (pn) pn.textContent = first || "Account";
    var an = $("#accountName"); if (an) an.textContent = logged ? "Hi, " + first : "Hi, traveller";
    var as = $("#accountSub"); if (as) as.textContent = sub;
    var dn = $("#drawerName"); if (dn) dn.textContent = logged ? "Hi, " + first : "Welcome to BUS360";
    var ds = $("#drawerSub"); if (ds) ds.textContent = logged ? sub : "Login for faster bookings";
    var wl = $("#welcomeLine");
    if (wl) { wl.hidden = !logged; wl.textContent = logged ? "Hi, " + first + " 👋" : ""; }
    var ppn = $("#profilePageName"); if (ppn) ppn.textContent = logged ? name : "Guest";
    var pps = $("#profilePageSub"); if (pps) pps.textContent = logged ? sub : "Login to see your details";
    var summary = $("#profileSummary");
    if (summary) summary.innerHTML = logged
      ? "<div><span>Name</span><strong>" + esc(name) + "</strong></div>" +
        "<div><span>Email</span><strong>" + esc(state.session.email || "—") + "</strong></div>" +
        "<div><span>Phone</span><strong>" + esc(state.session.phone || "Not added") + "</strong></div>" +
        "<div><span>Bookings</span><strong>" + state.bookings.length + "</strong></div>"
      : "<div><span>Status</span><strong>Not logged in</strong></div>";
    var plo = $("#profileLogoutBtn"); if (plo) plo.hidden = !logged;
    var pli = $("#profileLoginBtn"); if (pli) pli.hidden = logged;
    if (!logged) closeAccountMenu();
  }
  $("#authToggle").addEventListener("click", function () {
    state.authMode = state.authMode === "login" ? "register" : "login";
    var reg = state.authMode === "register";
    $("#authTitle").textContent = reg ? "Create BUS360 account" : "Login to BUS360";
    $("#authSubmit").textContent = reg ? "Register" : "Login";
    $("#authNameWrap").hidden = !reg;
    $("#authToggle").textContent = reg ? "Already have an account? Login" : "New here? Create an account";
  });
  $("#authForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("#authError"); err.hidden = true;
    var email = $("#authEmail").value.trim().toLowerCase();
    var pass = $("#authPassword").value;
    function fail(m) { err.textContent = m; err.hidden = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email.");
    if (pass.length < 6) return fail("Password must be at least 6 characters.");
    if (state.authMode === "register") {
      var name = $("#authName").value.trim();
      if (!name) return fail("Enter your name.");
      if (state.users.some(function (u) { return u.email === email; }))
        return fail("Account already exists. Please login.");
      state.users.push({ name: name, email: email, passHash: simpleHash(pass) });
      save("users", state.users);
      state.session = { name: name, email: email };
      apiPost("/api/auth/register", { name: name, email: email, password: pass });
    } else {
      var user = state.users.filter(function (u) { return u.email === email; })[0];
      if (!user) return fail("No account with this email. Please register first.");
      if (user.passHash !== simpleHash(pass)) return fail("Incorrect password.");
      state.session = { name: user.name, email: email };
      apiPost("/api/auth/login", { email: email, password: pass });
    }
    save("session", state.session);
    state.authMode = "login";
    $("#authTitle").textContent = "Login to BUS360";
    $("#authSubmit").textContent = "Login";
    $("#authNameWrap").hidden = true;
    $("#authToggle").textContent = "New here? Create an account";
    updateAuthUI();
    toast("Welcome to BUS360, " + state.session.name);
    show("home");
  });
  function doLogout() {
    state.session = null; save("session", null);
    closeAccountMenu(); closeDrawer(); updateAuthUI(); toast("Logged out"); show("home");
  }
  $("#logoutBtn").addEventListener("click", doLogout);
  var profileLogout = $("#profileLogoutBtn");
  if (profileLogout) profileLogout.addEventListener("click", doLogout);

  /* ---------- admin (demo) ---------- */
  function renderAdmin() {
    var confirmed = state.bookings.filter(function (b) { return b.status === "confirmed"; });
    var revenue = confirmed.reduce(function (a, b) { return a + b.total; }, 0);
    var seatsSold = confirmed.reduce(function (a, b) { return a + b.seats.length; }, 0);
    $("#adminStats").innerHTML = [
      [money(revenue), "Demo revenue"], [confirmed.length, "Confirmed bookings"],
      [seatsSold, "Seats sold"], [D.coverage.routes.toLocaleString("en-IN"), "Routes with buses"],
      [D.cities.length, "Cities"], [D.operators.length, "Operators"]
    ].map(function (s) {
      return '<div class="stat-card glass"><strong>' + s[0] + "</strong><span>" + s[1] + "</span></div>";
    }).join("");
    drawRevenueChart(confirmed);
    $("#adminBookings").innerHTML = state.bookings.length ? state.bookings.map(function (b) {
      return '<article class="booking-card glass"><div><strong>' + esc(b.id) + "</strong> · " +
        esc(b.from) + " → " + esc(b.to) + " · " + prettyDate(b.date) +
        "<br><span class='muted'>" + b.passengers.map(function (p) { return esc(p.name); }).join(", ") +
        " · Seats " + esc(b.seats.join(", ")) + " · " + esc(b.phone) + "</span></div>" +
        "<div style='text-align:right'><span class='status " + b.status + "'>" + b.status +
        "</span><div style='margin-top:8px'><strong>" + money(b.total) + "</strong></div></div></article>";
    }).join("") : '<p class="empty">No bookings yet.</p>';
    $("#adminBuses").innerHTML = allBuses().slice(0, 30).map(function (b) {
      var custom = state.customBuses.some(function (c) { return c.id === b.id; });
      return '<article class="booking-card glass"><div><strong>' + esc(b.operator) + "</strong> · " +
        esc(b.category) + "<br><span class='muted'>" + esc(b.from) + " → " + esc(b.to) + " · " +
        b.departure + " · " + money(b.price) + " · ★ " + b.rating.toFixed(1) + "</span></div>" +
        (custom
          ? "<div><button class='btn ghost small' data-edit-bus='" + b.id + "'>Edit price</button> " +
            "<button class='btn ghost small' data-del-bus='" + b.id + "'>Delete</button></div>"
          : "<span class='muted'>seed bus</span>") + "</article>";
    }).join("");
    $$("[data-del-bus]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.customBuses = state.customBuses.filter(function (b) { return b.id !== btn.dataset.delBus; });
        save("customBuses", state.customBuses); renderAdmin(); toast("Bus deleted");
      });
    });
    $$("[data-edit-bus]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var bus = state.customBuses.filter(function (b) { return b.id === btn.dataset.editBus; })[0];
        if (!bus) return;
        var price = prompt("New price (₹) for " + bus.operator + " " + bus.from + " → " + bus.to, bus.price);
        if (price && Number(price) >= 99) {
          bus.price = Math.round(Number(price));
          save("customBuses", state.customBuses); renderAdmin(); toast("Bus updated");
        }
      });
    });
  }
  function drawRevenueChart(confirmed) {
    var canvas = $("#revenueChart"); if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var days = [], labels = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var key = d.toISOString().slice(0, 10);
      labels.push(d.toLocaleDateString("en-IN", { weekday: "short" }));
      days.push(confirmed.filter(function (b) { return (b.bookedAt || "").slice(0, 10) === key; })
        .reduce(function (a, b) { return a + b.total; }, 0));
    }
    var max = Math.max.apply(null, days.concat([100]));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var bw = canvas.width / 7;
    days.forEach(function (v, i) {
      var h = (v / max) * (canvas.height - 56);
      var grad = ctx.createLinearGradient(0, canvas.height - h, 0, canvas.height);
      grad.addColorStop(0, "#E85D26"); grad.addColorStop(1, "#D6A84B");
      ctx.fillStyle = grad;
      ctx.fillRect(i * bw + 14, canvas.height - 34 - h, bw - 28, h);
      ctx.fillStyle = "#77736F"; ctx.font = "13px system-ui"; ctx.textAlign = "center";
      ctx.fillText(labels[i], i * bw + bw / 2, canvas.height - 12);
      ctx.fillStyle = "#252525";
      ctx.fillText(v ? "₹" + v : "₹0", i * bw + bw / 2, canvas.height - 42 - h);
    });
  }
  $("#adminBusForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var from = findCity($("#abFrom").value), to = findCity($("#abTo").value);
    var msg = $("#adminBusMsg");
    if (!from || !to || from.name === to.name) { msg.textContent = "Pick two different cities from the list."; return; }
    var cat = D.categories.filter(function (c) { return c.type === $("#abCategory").value; })[0];
    var depParts = $("#abDep").value.split(":");
    var dep = Number(depParts[0]) * 60 + Number(depParts[1]);
    var dur = 360;
    var bus = {
      id: "BUSC" + Date.now().toString(36).toUpperCase(),
      operator: $("#abOperator").value.trim(), from: from.name, to: to.name, km: 300,
      category: cat.type, layout: cat.layout, ac: cat.ac,
      departureMins: dep, departure: D.fmtTime(dep),
      arrivalMins: dep + dur, arrival: D.fmtTime(dep + dur), nextDay: dep + dur >= 1440,
      durationMins: dur, duration: "6h 0m",
      price: Math.max(99, Math.round(Number($("#abPrice").value))),
      rating: 4.2, ratingCount: 10, amenities: ["Charging Point", "Live Tracking"],
      busNumber: "TS09 BUS 360"
    };
    state.customBuses.unshift(bus);
    save("customBuses", state.customBuses);
    apiPost("/api/admin/buses", bus);
    msg.textContent = "Added: " + bus.operator + " " + bus.from + " → " + bus.to + " at " + money(bus.price);
    renderAdmin(); initHomeStatsOnly();
    toast("Bus added");
  });
  function initHomeStatsOnly() { $("#heroStats").innerHTML = heroStatsHtml(); }

  /* ---------- backend detection (best effort) ---------- */
  function detectApi() {
    if (location.protocol === "file:") return;
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 900) : null;
    fetch(API_BASE + "/api/health", ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { if (timer) clearTimeout(timer); state.apiOk = r.ok; })
      .catch(function () { state.apiOk = false; });
  }

  window.BUS360_APP = { show: show, state: state, save: save, toast: toast, money: money,
    esc: esc, prettyDate: prettyDate, todayStr: todayStr, renderBookings: renderBookings,
    updateBookingCount: updateBookingCount, apiPost: apiPost, renderTicket: renderTicket,
    doSearch: doSearch, applyFilters: applyFilters, apiBase: API_BASE };
  initHome();
  detectApi();
})();

/* BUS360 travel modules: flights, trains, hotels, metro, govt RTC.
   Demo inventory until provider API keys are connected (see README).
   Bookings share the unified My Bookings store. */
(function () {
  "use strict";
  var T = window.BUS360_TRAVEL, A = window.BUS360_APP;
  if (!T || !A) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = A.esc, money = A.money;
  var DEMO = '<p class="demo-note">Demo inventory &amp; demo payment — no real ticket or money. ' +
    'Connect provider API keys to go live (README: “Make it real”).</p>';

  function pnr(prefix) {
    return prefix + Date.now().toString(36).toUpperCase().slice(-6) +
      Math.floor(Math.random() * 90 + 10);
  }
  function validPhone(v) { return /^[6-9]\d{9}$/.test(String(v || "").replace(/\s/g, "")); }
  function validEmail(v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function payBox(idPrefix, total) {
    return '<h3>Payment (demo)</h3><div class="pay-methods">' +
      ["upi", "netbanking", "wallet"].map(function (m, i) {
        return '<label><input type="radio" name="' + idPrefix + 'Pay" value="' + m + '"' +
          (i === 0 ? " checked" : "") + "> " + m.toUpperCase() + "</label>";
      }).join("") +
      '<label><input type="radio" name="' + idPrefix + 'Pay" value="card"> Card (disabled in demo)</label></div>' +
      '<p class="error" id="' + idPrefix + 'Error" hidden></p>' +
      '<button class="btn primary big" id="' + idPrefix + 'PayBtn">Pay ' + money(total) + " (Demo)</button>";
  }
  function finishBooking(booking) {
    A.state.bookings.unshift(booking);
    A.save("bookings", A.state.bookings);
    A.updateBookingCount();
    A.apiPost("/api/bookings", booking);
    A.apiPost("/api/payments/demo", { bookingId: booking.id, method: booking.paymentMethod, amount: booking.total });
    A.renderTicket(booking);
    A.show("success");
    A.toast("Booking confirmed · " + booking.id);
  }
  function wirePay(idPrefix, build) {
    $("#" + idPrefix + "PayBtn").addEventListener("click", function () {
      var err = $("#" + idPrefix + "Error"); err.hidden = true;
      var method = (document.querySelector("input[name=" + idPrefix + "Pay]:checked") || {}).value;
      if (method === "card") {
        err.textContent = "Card payment is disabled in demo. Choose UPI, Net Banking or Wallet.";
        err.hidden = false; return;
      }
      var booking = build(err);
      if (!booking) { err.hidden = false; return; }
      booking.paymentMethod = method;
      booking.paymentStatus = "demo-paid";
      booking.txnId = "DEMO" + Date.now().toString(36).toUpperCase();
      booking.bookedAt = new Date().toISOString();
      booking.status = "confirmed";
      finishBooking(booking);
    });
  }
  function passengerFields(prefix, count, withAgeGender) {
    var html = "";
    for (var i = 0; i < count; i++) {
      html += '<div class="pax-row"><label>Passenger ' + (i + 1) + ' name <input id="' + prefix +
        "Name" + i + '" placeholder="Full name"></label>';
      if (withAgeGender) {
        html += '<label>Age <input id="' + prefix + "Age" + i + '" type="number" min="1" max="120"></label>' +
          '<label>Gender <select id="' + prefix + "Gender" + i +
          '"><option>Male</option><option>Female</option><option>Other</option></select></label>';
      }
      html += "</div>";
    }
    return html;
  }
  function readPassengers(prefix, count, withAgeGender, err) {
    var list = [];
    for (var i = 0; i < count; i++) {
      var name = $("#" + prefix + "Name" + i).value.trim();
      if (name.length < 2) { err.textContent = "Enter passenger " + (i + 1) + " name."; return null; }
      var p = { name: name };
      if (withAgeGender) {
        var age = Number($("#" + prefix + "Age" + i).value);
        if (!(age >= 1 && age <= 120)) { err.textContent = "Enter valid age for passenger " + (i + 1) + "."; return null; }
        p.age = age; p.gender = $("#" + prefix + "Gender" + i).value;
      }
      list.push(p);
    }
    return list;
  }
  function contactFields(prefix) {
    return '<label>Phone <input id="' + prefix + 'Phone" inputmode="tel" placeholder="10-digit mobile"></label>' +
      '<label>Email <input id="' + prefix + 'Email" type="email" placeholder="you@example.com"></label>';
  }
  function readContact(prefix, err) {
    var phone = $("#" + prefix + "Phone").value.trim();
    var email = $("#" + prefix + "Email").value.trim();
    if (!validPhone(phone)) { err.textContent = "Enter a valid 10-digit Indian mobile number."; return null; }
    if (!validEmail(email)) { err.textContent = "Enter a valid email or leave it blank."; return null; }
    return { phone: phone, email: email };
  }
  function searchCard(title, sub, inner) {
    return "<h2>" + title + '</h2><p class="muted">' + sub + "</p>" + DEMO +
      '<form class="search-card glass travel-search">' + inner + "</form>";
  }

  /* ================= FLIGHTS ================= */
  var flState = { results: [], flight: null, seats: [], pax: 1, date: null, cls: "Economy" };
  function airportOptions() {
    return T.airports.map(function (a) {
      return '<option value="' + esc(a.city + " (" + a.code + ")") + '">' + esc(a.name) + "</option>";
    }).join("");
  }
  function findAirport(v) {
    v = (v || "").trim().toLowerCase();
    return T.airports.filter(function (a) {
      return (a.city + " (" + a.code + ")").toLowerCase() === v || a.code.toLowerCase() === v ||
        a.city.toLowerCase() === v;
    })[0] || null;
  }
  function renderFlights() {
    $("#flightsApp").innerHTML = searchCard("Flights", T.airports.length +
      " airports · " + T.airlines.length + " airlines · demo fares by distance",
      '<div class="field grow"><label>From</label><input id="flFrom" list="airportList" value="Hyderabad (HYD)"></div>' +
      '<div class="field grow"><label>To</label><input id="flTo" list="airportList" value="Delhi (DEL)"></div>' +
      '<datalist id="airportList">' + airportOptions() + "</datalist>" +
      '<div class="field"><label>Date</label><input type="date" id="flDate" value="' + A.todayStr(1) + '"></div>' +
      '<div class="field small-field"><label>Passengers</label><select id="flPax">' +
      [1,2,3,4,5,6].map(function (n) { return "<option>" + n + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label>Class</label><select id="flClass"><option>Economy</option>' +
      "<option>Premium Economy</option><option>Business</option></select></div>" +
      '<button type="submit" class="btn primary big" id="flSearchBtn">Search Flights</button>') +
      '<p class="error" id="flSearchError" hidden></p>' +
      '<div class="sort-bar glass" id="flBar" hidden><span id="flCount"></span>' +
      '<label>Stops <select id="flStops"><option value="">Any</option><option value="0">Non-stop</option>' +
      '<option value="1">1 stop</option></select></label>' +
      '<label>Airline <select id="flAirline"><option value="">All airlines</option>' +
      T.airlines.map(function (a) { return "<option>" + esc(a.name) + "</option>"; }).join("") + "</select></label>" +
      '<label>Sort <select id="flSort"><option value="price">Cheapest</option>' +
      '<option value="departure">Departure</option><option value="duration">Fastest</option></select></label></div>' +
      '<div id="flResults" class="results"></div><div id="flDetail"></div>';
    $("#flightsApp form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#flSearchError"); err.hidden = true;
      var from = findAirport($("#flFrom").value), to = findAirport($("#flTo").value);
      if (!from || !to) { err.textContent = "Pick airports from the list."; err.hidden = false; return; }
      if (from.code === to.code) { err.textContent = "From and To cannot be the same."; err.hidden = false; return; }
      if (!$("#flDate").value) { err.textContent = "Choose a date."; err.hidden = false; return; }
      flState.pax = Number($("#flPax").value); flState.date = $("#flDate").value;
      flState.cls = $("#flClass").value;
      var mult = flState.cls === "Business" ? 2.6 : flState.cls === "Premium Economy" ? 1.5 : 1;
      flState.results = T.flightsForRoute(from.code, to.code).map(function (f) {
        return Object.assign({}, f, { price: Math.round(f.price * mult) });
      });
      $("#flBar").hidden = false; $("#flDetail").innerHTML = "";
      renderFlightResults();
    });
    ["flStops", "flAirline", "flSort"].forEach(function (id) {
      document.addEventListener("change", function (e) {
        if (e.target.id === id && flState.results.length) renderFlightResults();
      });
    });
  }
  function renderFlightResults() {
    var stops = $("#flStops").value, airline = $("#flAirline").value, sort = $("#flSort").value;
    var list = flState.results.filter(function (f) {
      return (stops === "" || f.stops === Number(stops)) && (!airline || f.airline === airline);
    }).sort(function (a, b) {
      return sort === "departure" ? a.departureMins - b.departureMins
        : sort === "duration" ? a.durationMins - b.durationMins : a.price - b.price;
    });
    $("#flCount").textContent = list.length + " flight(s) · " + flState.cls + " · demo";
    $("#flResults").innerHTML = list.map(function (f) {
      return '<article class="bus-card glass"><div><div class="op">' + esc(f.airline) + "</div>" +
        '<div class="cat">' + esc(f.flightNo) + " · " + esc(f.fromAirport) + " → " + esc(f.toAirport) + "</div>" +
        '<span class="muted">' + esc(f.baggage) + " · " + (f.refundable ? "Refundable" : "Non-refundable") + "</span></div>" +
        '<div class="times"><div><strong>' + f.departure + "</strong><span>" + f.from + " " + esc(f.fromCity) + "</span></div>" +
        '<div class="line"></div><div class="dur">' + f.duration + "<br>" +
        (f.stops ? "1 stop · " + esc(f.stopCity) : "Non-stop") + '</div><div class="line"></div>' +
        "<div><strong>" + f.arrival + (f.dayOffset ? " +" + f.dayOffset + "d" : "") + "</strong><span>" +
        f.toCode + " " + esc(f.to) + "</span></div></div>" +
        '<div class="fare-box"><div class="fare">' + money(f.price) + '</div><div class="per">per passenger</div>' +
        '<button class="btn primary" data-fl-select="' + f.id + '" style="margin-top:10px">Select</button></div></article>';
    }).join("") || '<p class="empty">No flights match filters.</p>';
    $$("[data-fl-select]").forEach(function (btn) {
      btn.addEventListener("click", function () { openFlight(btn.dataset.flSelect); });
    });
  }
  function openFlight(id) {
    var f = flState.results.filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    flState.flight = f; flState.seats = [];
    var seats = T.flightSeats(f, flState.date);
    function total() {
      var extra = flState.seats.reduce(function (sum, sid) {
        var s = seats.filter(function (x) { return x.id === sid; })[0];
        return sum + (s ? Math.max(0, s.fare - f.price) : 0);
      }, 0);
      return f.price * flState.pax + extra + Math.round(f.price * flState.pax * 0.05);
    }
    $("#flDetail").innerHTML = '<div class="glass card-pad mt"><h3>' + esc(f.airline) + " " +
      esc(f.flightNo) + " · " + esc(f.from) + " → " + esc(f.to) + " · " +
      A.prettyDate(flState.date) + "</h3>" +
      '<p class="muted">Select ' + flState.pax + ' seat(s). Front/extra-legroom seats cost extra.</p>' +
      '<div class="flight-seats" id="flSeatMap">' + seats.map(function (s) {
        return '<button type="button" class="fseat' + (s.booked ? " booked" : "") +
          (s.col === "C" ? " aisle" : "") + '" data-fl-seat="' + s.id + '"' +
          (s.booked ? " disabled" : "") + ' title="' + s.id + (s.fare > f.price ? " +" + money(s.fare - f.price) : "") + '">' +
          s.id + "</button>";
      }).join("") + "</div>" +
      '<p>Selected: <strong id="flSelSeats">None</strong> · Total (incl. 5% taxes/fees): <strong id="flTotal">' +
      money(total()) + "</strong></p>" +
      passengerFields("fl", flState.pax, true) + contactFields("fl") +
      '<div id="flPayBox">' + payBox("fl", total()) + "</div></div>";
    $$("[data-fl-seat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sid = btn.dataset.flSeat, i = flState.seats.indexOf(sid);
        if (i >= 0) { flState.seats.splice(i, 1); btn.classList.remove("selected"); }
        else if (flState.seats.length < flState.pax) { flState.seats.push(sid); btn.classList.add("selected"); }
        else { A.toast("Select only " + flState.pax + " seat(s)"); return; }
        $("#flSelSeats").textContent = flState.seats.join(", ") || "None";
        $("#flTotal").textContent = money(total());
        $("#flPayBtn").textContent = "Pay " + money(total()) + " (Demo)";
      });
    });
    wirePay("fl", function (err) {
      if (flState.seats.length !== flState.pax) { err.textContent = "Select " + flState.pax + " seat(s)."; return null; }
      var pax = readPassengers("fl", flState.pax, true, err); if (!pax) return null;
      var contact = readContact("fl", err); if (!contact) return null;
      pax.forEach(function (p, i) { p.seat = flState.seats[i]; });
      return { id: pnr("BUS360FLT"), type: "flight",
        title: f.from + " → " + f.to,
        meta: f.airline + " " + f.flightNo + " · " + flState.cls + " · Seats " + flState.seats.join(", "),
        sub: f.fromCode + " → " + f.toCode + (f.stops ? " via " + f.stopCity : " non-stop"),
        date: flState.date, departure: f.departure, arrival: f.arrival, dayOffset: f.dayOffset,
        from: f.from, to: f.to, operator: f.airline, category: flState.cls,
        seats: flState.seats.slice(), passengers: pax, phone: contact.phone, email: contact.email,
        total: total(), details: { flightNo: f.flightNo, baggage: f.baggage } };
    });
    $("#flDetail").scrollIntoView({ behavior: "smooth" });
  }

  /* ================= TRAINS ================= */
  var trState = { results: [], train: null, cls: "3A", pax: 1, date: null };
  function stationOptions() {
    return T.stations.map(function (s) {
      return '<option value="' + esc(s.name + " (" + s.code + ")") + '">' + esc(s.city) + "</option>";
    }).join("");
  }
  function findStation(v) {
    v = (v || "").trim().toLowerCase();
    return T.stations.filter(function (s) {
      return (s.name + " (" + s.code + ")").toLowerCase() === v || s.code.toLowerCase() === v ||
        s.city.toLowerCase() === v;
    })[0] || null;
  }
  function renderTrains() {
    $("#trainsApp").innerHTML = searchCard("Trains", T.stations.length +
      " stations · classes SL/3A/2A/1A/CC/EC · demo availability (not IRCTC)",
      '<div class="field grow"><label>From</label><input id="trFrom" list="stationList" value="Secunderabad Jn (SC)"></div>' +
      '<div class="field grow"><label>To</label><input id="trTo" list="stationList" value="New Delhi (NDLS)"></div>' +
      '<datalist id="stationList">' + stationOptions() + "</datalist>" +
      '<div class="field"><label>Date</label><input type="date" id="trDate" value="' + A.todayStr(1) + '"></div>' +
      '<div class="field"><label>Class</label><select id="trClass">' +
      T.trainClasses.map(function (c) {
        return '<option value="' + c.code + '"' + (c.code === "3A" ? " selected" : "") + ">" +
          c.code + " · " + esc(c.name) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field small-field"><label>Passengers</label><select id="trPax">' +
      [1,2,3,4,5,6].map(function (n) { return "<option>" + n + "</option>"; }).join("") + "</select></div>" +
      '<button type="submit" class="btn primary big" id="trSearchBtn">Search Trains</button>') +
      '<p class="error" id="trSearchError" hidden></p><div id="trResults" class="results"></div><div id="trDetail"></div>';
    $("#trainsApp form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#trSearchError"); err.hidden = true;
      var from = findStation($("#trFrom").value), to = findStation($("#trTo").value);
      if (!from || !to) { err.textContent = "Pick stations from the list."; err.hidden = false; return; }
      if (from.code === to.code) { err.textContent = "From and To cannot be the same."; err.hidden = false; return; }
      if (!$("#trDate").value) { err.textContent = "Choose a date."; err.hidden = false; return; }
      trState.cls = $("#trClass").value; trState.pax = Number($("#trPax").value);
      trState.date = $("#trDate").value;
      trState.results = T.trainsForRoute(from.code, to.code);
      $("#trDetail").innerHTML = "";
      $("#trResults").innerHTML = trState.results.map(function (t) {
        var clsObj = t.classes.filter(function (c) { return c.code === trState.cls; })[0];
        var fare = clsObj ? clsObj.fare : null;
        var avail = T.trainAvailability(t, trState.cls, trState.date);
        return '<article class="bus-card glass"><div><div class="op">' + t.number + " " + esc(t.name) + "</div>" +
          '<div class="cat">' + esc(t.kind) + " · runs " + esc(t.runsOn) + (t.pantry ? " · Pantry" : "") + "</div>" +
          '<div class="amenities">' + t.classes.map(function (c) {
            return "<span>" + c.code + " " + money(c.fare) + "</span>";
          }).join("") + "</div></div>" +
          '<div class="times"><div><strong>' + t.departure + "</strong><span>" + t.from + " " + esc(t.fromCity) + "</span></div>" +
          '<div class="line"></div><div class="dur">' + t.duration + "<br>" + t.km + ' km</div><div class="line"></div>' +
          "<div><strong>" + t.arrival + (t.dayOffset ? " +" + t.dayOffset + "d" : "") + "</strong><span>" +
          t.toCode + " " + esc(t.toStation) + "</span></div></div>" +
          '<div class="fare-box">' + (fare
            ? '<div class="fare">' + money(fare) + '</div><div class="per">' + trState.cls +
              ' per passenger</div><div class="avail ' + avail.status.toLowerCase() + '">' +
              avail.label + ' (demo)</div><button class="btn primary" data-tr-select="' + t.id +
              '" style="margin-top:10px">Book ' + trState.cls + "</button>"
            : '<div class="muted">' + trState.cls + " not available on this train</div>") +
          "</div></article>";
      }).join("");
      $$("[data-tr-select]").forEach(function (btn) {
        btn.addEventListener("click", function () { openTrain(btn.dataset.trSelect); });
      });
    });
  }
  function openTrain(id) {
    var t = trState.results.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    trState.train = t;
    var fare = t.classes.filter(function (c) { return c.code === trState.cls; })[0].fare;
    var total = fare * trState.pax + 20 * trState.pax;
    var avail = T.trainAvailability(t, trState.cls, trState.date);
    $("#trDetail").innerHTML = '<div class="glass card-pad mt"><h3>' + t.number + " " + esc(t.name) +
      " · " + esc(t.from) + " → " + esc(t.to) + " · " + A.prettyDate(trState.date) + "</h3>" +
      '<p class="muted">Class ' + trState.cls + " · " + avail.label + " (demo) · " + money(fare) +
      " + ₹20 service charge per passenger · Total <strong>" + money(total) + "</strong></p>" +
      passengerFields("tr", trState.pax, true) + contactFields("tr") + payBox("tr", total) + "</div>";
    wirePay("tr", function (err) {
      var pax = readPassengers("tr", trState.pax, true, err); if (!pax) return null;
      var contact = readContact("tr", err); if (!contact) return null;
      return { id: pnr("BUS360TRN"), type: "train",
        title: t.from + " → " + t.to,
        meta: t.number + " " + t.name + " · " + trState.cls + " · " + avail.label,
        sub: t.fromCode + " → " + t.toCode + " · " + t.duration,
        date: trState.date, departure: t.departure, arrival: t.arrival, dayOffset: t.dayOffset,
        from: t.from, to: t.to, operator: "Indian Railways (demo)", category: trState.cls,
        seats: [], passengers: pax, phone: contact.phone, email: contact.email, total: total,
        details: { trainNumber: t.number, trainName: t.name, availability: avail.label } };
    });
    $("#trDetail").scrollIntoView({ behavior: "smooth" });
  }

  /* ================= HOTELS ================= */
  var htState = { results: [], hotel: null, city: null, checkin: null, checkout: null, guests: 2, rooms: 1, nights: 1, nearMode: false };
  var userLoc = (window.BUS360_LOCATION && window.BUS360_LOCATION.last()) || null;
  function hotelArt(h) {
    return '<svg class="hotel-art" viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      esc(h.name) + '"><rect width="320" height="150" fill="hsl(' + h.hue + ',45%,88%)"/>' +
      '<circle cx="268" cy="34" r="20" fill="#E85D26"/>' +
      '<rect x="96" y="38" width="128" height="96" rx="8" fill="#FFFFFF" stroke="#E8E1D8"/>' +
      '<rect x="96" y="38" width="128" height="18" rx="8" fill="#E85D26"/>' +
      [0,1,2].map(function (r) {
        return [0,1,2,3].map(function (c) {
          return '<rect x="' + (110 + c * 28) + '" y="' + (66 + r * 22) + '" width="16" height="12" rx="2" fill="#D6A84B"/>';
        }).join("");
      }).join("") +
      '<rect x="148" y="112" width="24" height="22" fill="#252525"/>' +
      '<rect y="134" width="320" height="16" fill="#39845B" opacity=".55"/></svg>';
  }
  /* Generated SVG photo scenes (no external hotlinks to break). */
  function hotelPhoto(h, idx) {
    var labels = h.photos || ["Exterior", "Lobby", "Deluxe Room", "Restaurant", "Pool & Deck"];
    var label = labels[idx % labels.length];
    var sky = "hsl(" + ((h.hue + idx * 9) % 60 + 14) + ",55%," + (86 - idx * 3) + "%)";
    var scenes = [
      '<rect x="96" y="38" width="128" height="96" rx="8" fill="#FFFFFF" stroke="#E8E1D8"/><rect x="96" y="38" width="128" height="18" rx="8" fill="#E85D26"/><rect x="148" y="112" width="24" height="22" fill="#252525"/>',
      '<rect x="40" y="60" width="240" height="74" rx="10" fill="#FFFFFF" stroke="#E8E1D8"/><rect x="70" y="92" width="180" height="16" rx="8" fill="#C94B1C"/><circle cx="160" cy="52" r="16" fill="#D6A84B"/>',
      '<rect x="52" y="78" width="216" height="42" rx="10" fill="#FFFFFF" stroke="#E8E1D8"/><rect x="52" y="66" width="70" height="30" rx="10" fill="#FDF0E7" stroke="#E8E1D8"/><rect x="52" y="104" width="216" height="16" fill="#E85D26"/>',
      '<circle cx="110" cy="96" r="34" fill="#FFFFFF" stroke="#E8E1D8"/><circle cx="210" cy="96" r="34" fill="#FFFFFF" stroke="#E8E1D8"/><rect x="104" y="52" width="12" height="26" fill="#D6A84B"/><rect x="204" y="52" width="12" height="26" fill="#D6A84B"/>',
      '<rect x="36" y="88" width="248" height="42" rx="20" fill="#39845B" opacity=".65"/><path d="M36 104 Q90 88 140 104 T244 104 T284 100" stroke="#FFFFFF" stroke-width="5" fill="none"/><circle cx="262" cy="36" r="18" fill="#E85D26"/>'
    ];
    return '<svg class="hotel-photo" viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      esc(h.name + " — " + label) + '"><rect width="320" height="150" fill="' + sky + '"/>' +
      scenes[idx % scenes.length] +
      '<rect y="134" width="320" height="16" fill="#39845B" opacity=".45"/></svg>';
  }
  function hotelGalleryHtml(h) {
    var labels = h.photos || ["Exterior", "Lobby", "Deluxe Room", "Restaurant", "Pool & Deck"];
    return '<div class="hotel-gallery"><div id="htPhotoMain">' + hotelPhoto(h, 0) +
      '<span class="photo-label" id="htPhotoLabel">' + esc(labels[0]) + " · demo photo</span></div>" +
      '<div class="photo-thumbs">' + labels.map(function (label, i) {
        return '<button type="button" class="photo-thumb' + (i === 0 ? " active" : "") +
          '" data-ht-photo="' + i + '" aria-label="View ' + esc(label) + ' photo">' +
          hotelPhoto(h, i) + "<span>" + esc(label) + "</span></button>";
      }).join("") + "</div></div>";
  }
  function hotelMapsQuery(h) { return encodeURIComponent(h.name + ", " + h.area + ", " + h.city); }
  function hotelLocationHtml(h) {
    var q = hotelMapsQuery(h);
    var html = '<div class="hotel-location"><h4>📍 Location</h4><p>' + esc(h.address || (h.area + ", " + h.city)) +
      (h.distKm != null ? ' · <span class="dist-badge">~' + h.distKm + " km from you</span>" : "") + "</p>" +
      '<div class="map-preview" aria-hidden="true"><span class="map-pin">📍</span><span>' +
      esc(h.area) + " · " + esc(h.city) + '</span><span class="muted">Preview only — open Google Maps for the live map</span></div>' +
      '<p class="hotel-actions"><a class="btn primary" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
      q + '">View on Google Maps</a> ';
    if (userLoc && userLoc.lat != null) {
      html += '<a class="btn outline" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=' +
        userLoc.lat + "," + userLoc.lng + "&destination=" + q + '">Directions from my location</a> ';
    }
    html += '<a class="btn outline" href="tel:' + esc(String(h.phone || "").replace(/\s/g, "")) +
      '">📞 Call property: ' + esc(h.phone || "") + "</a></p>" +
      '<p class="muted">Demo property number — this is a demo listing, not a real hotel.</p></div>';
    return html;
  }
  function renderHotels() {
    $("#hotelsApp").innerHTML = searchCard("Hotels", T.hotelCities.length +
      " cities · demo listings with room types & amenities",
      '<div class="field grow"><label>City</label><input id="htCity" list="hotelCityList" value="Hyderabad"></div>' +
      '<datalist id="hotelCityList">' + T.hotelCities.map(function (c) {
        return '<option value="' + esc(c) + '">';
      }).join("") + "</datalist>" +
      '<div class="field"><label>Check-in</label><input type="date" id="htIn" value="' + A.todayStr(1) + '"></div>' +
      '<div class="field"><label>Check-out</label><input type="date" id="htOut" value="' + A.todayStr(2) + '"></div>' +
      '<div class="field small-field"><label>Guests</label><select id="htGuests">' +
      [1,2,3,4,5,6].map(function (n) { return "<option" + (n === 2 ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></div>" +
      '<div class="field small-field"><label>Rooms</label><select id="htRooms">' +
      [1,2,3,4].map(function (n) { return "<option>" + n + "</option>"; }).join("") + "</select></div>" +
      '<button type="submit" class="btn primary big" id="htSearchBtn">Search Hotels</button>') +
      '<p class="error" id="htSearchError" hidden></p>' +
      '<div class="sort-bar glass" id="htBar" hidden><span id="htCount"></span>' +
      '<label>Max price/night <select id="htMax"><option value="99999">Any</option><option value="2000">₹2,000</option>' +
      '<option value="3500">₹3,500</option><option value="6000">₹6,000</option></select></label>' +
      '<label>Min rating <select id="htRating"><option value="0">Any</option><option value="4">4.0+</option>' +
      '<option value="4.5">4.5+</option></select></label>' +
      '<label>Sort <select id="htSort"><option value="price">Cheapest</option>' +
      '<option value="rating">Top rated</option>' +
      '<option value="distance">Nearest first</option></select></label></div>' +
      '<div id="htResults" class="results"></div><div id="htDetail"></div>';
    $("#hotelsApp form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#htSearchError"); err.hidden = true;
      var city = $("#htCity").value.trim();
      var match = T.hotelCities.filter(function (c) { return c.toLowerCase() === city.toLowerCase(); })[0];
      if (!match) { err.textContent = "Pick a city from the list."; err.hidden = false; return; }
      var ci = $("#htIn").value, co = $("#htOut").value;
      if (!ci || !co || co <= ci) { err.textContent = "Check-out must be after check-in."; err.hidden = false; return; }
      htState.city = match; htState.checkin = ci; htState.checkout = co;
      htState.guests = Number($("#htGuests").value); htState.rooms = Number($("#htRooms").value);
      htState.nights = Math.round((new Date(co) - new Date(ci)) / 86400000);
      htState.nearMode = false;
      htState.results = annotateHotelDistances(T.hotelsForCity(match));
      $("#htBar").hidden = false; $("#htDetail").innerHTML = "";
      renderHotelResults();
    });
    ["htMax", "htRating", "htSort"].forEach(function (id) {
      document.addEventListener("change", function (e) {
        if (e.target.id === id && htState.results.length) renderHotelResults();
      });
    });
  }
  function renderHotelResults() {
    var max = Number($("#htMax").value), minR = Number($("#htRating").value), sort = $("#htSort").value;
    var list = htState.results.filter(function (h) { return h.pricePerNight <= max && h.rating >= minR; })
      .sort(function (a, b) {
        if (sort === "rating") return b.rating - a.rating;
        if (sort === "distance") return (a.distKm == null ? 1e9 : a.distKm) - (b.distKm == null ? 1e9 : b.distKm) || b.rating - a.rating;
        return a.pricePerNight - b.pricePerNight;
      });
    $("#htCount").textContent = list.length + " hotel(s) " +
      (htState.nearMode ? "near you" : "in " + htState.city) + " · " +
      htState.nights + " night(s) · demo";
    $("#htResults").innerHTML = list.map(function (h) {
      return '<article class="hotel-card glass">' + hotelArt(h) + "<div><div class='op'>" + esc(h.name) +
        "</div><div class='cat'>" + "★".repeat(h.stars) + " · " + esc(h.area) + ", " + esc(h.city) + "</div>" +
        "<span class='rating'>★ " + h.rating.toFixed(1) + "</span> <span class='muted'>" +
        h.ratingCount.toLocaleString("en-IN") + " reviews</span>" +
        (h.distKm != null ? " <span class='dist-badge'>📍 ~" + h.distKm + " km from you</span>" : "") +
        "<div class='amenities'>" + h.amenities.map(function (a) { return "<span>" + esc(a) + "</span>"; }).join("") + "</div></div>" +
        '<div class="fare-box"><div class="fare">' + money(h.pricePerNight) + '</div><div class="per">per night · ' +
        money(h.pricePerNight * htState.nights * htState.rooms) + " total</div>" +
        '<button class="btn primary" data-ht-select="' + h.id + '" style="margin-top:10px">View Rooms</button></div></article>';
    }).join("") || '<p class="empty">No hotels match filters.</p>';
    $$("[data-ht-select]").forEach(function (btn) {
      btn.addEventListener("click", function () { openHotel(btn.dataset.htSelect); });
    });
  }
  function openHotel(id) {
    var h = htState.results.filter(function (x) { return x.id === id; })[0];
    if (!h) return;
    htState.hotel = h;
    function total() {
      var room = h.rooms[Number((document.querySelector("input[name=htRoom]:checked") || {}).value || 0)];
      var base = room.price * htState.nights * htState.rooms;
      return base + Math.round(base * 0.12);
    }
    if (h.distKm == null) h.distKm = hotelCityDistanceKm(h.city, userLoc);
    $("#htDetail").innerHTML = '<div class="glass card-pad mt"><h3>' + esc(h.name) + " · " +
      esc(h.area) + ", " + esc(h.city) + "</h3>" +
      '<p><span class="rating">★ ' + h.rating.toFixed(1) + "</span> <span class='muted'>" +
      h.ratingCount.toLocaleString("en-IN") + " reviews · " + "★".repeat(h.stars) + " property</span>" +
      (h.distKm != null ? ' <span class="dist-badge">📍 ~' + h.distKm + " km from you</span>" : "") + "</p>" +
      hotelGalleryHtml(h) +
      "<p>" + esc(h.description || "") + "</p>" +
      "<h4>Amenities</h4><div class='amenities'>" + h.amenities.map(function (a) {
        return "<span>" + esc(a) + "</span>"; }).join("") + "</div>" +
      hotelLocationHtml(h) +
      "<h4>Policies</h4><ul class='hotel-policies'>" + (h.policies || []).map(function (p) {
        return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
      '<p class="muted">' + A.prettyDate(htState.checkin) + " → " + A.prettyDate(htState.checkout) +
      " · " + htState.nights + " night(s) · " + htState.guests + " guest(s) · " + htState.rooms +
      " room(s) · Check-in " + esc(h.checkInTime || "12:00 PM") + ", check-out " +
      esc(h.checkOutTime || "11:00 AM") + "</p><h4>Choose your room</h4>" +
      h.rooms.map(function (r, i) {
        return '<label class="room-option"><input type="radio" name="htRoom" value="' + i + '"' +
          (i === 0 ? " checked" : "") + "> <strong>" + esc(r.type) + "</strong> · " + esc(r.size) +
          " · " + esc(r.bed) + " · " + (r.breakfast ? "Breakfast included" : "Room only") + " · " +
          (r.refundable ? "Free cancellation (demo)" : "Non-refundable") + " · <strong>" +
          money(r.price) + "/night</strong></label>";
      }).join("") +
      '<label>Guest name <input id="htGuestName" placeholder="Full name"></label>' +
      contactFields("ht") +
      '<p>Total incl. 12% taxes: <strong id="htTotal">' + money(total()) + "</strong></p>" +
      '<div id="htPayBox">' + payBox("ht", total()) + "</div></div>";
    $$("[data-ht-photo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.dataset.htPhoto);
        $("#htPhotoMain").innerHTML = hotelPhoto(h, i) +
          '<span class="photo-label" id="htPhotoLabel">' + esc((h.photos || [])[i] || "") + " · demo photo</span>";
        $$("[data-ht-photo]").forEach(function (b) { b.classList.toggle("active", b === btn); });
      });
    });
    $$("input[name=htRoom]").forEach(function (r) {
      r.addEventListener("change", function () {
        $("#htTotal").textContent = money(total());
        $("#htPayBtn").textContent = "Pay " + money(total()) + " (Demo)";
      });
    });
    wirePay("ht", function (err) {
      var name = $("#htGuestName").value.trim();
      if (name.length < 2) { err.textContent = "Enter guest name."; return null; }
      var contact = readContact("ht", err); if (!contact) return null;
      var room = h.rooms[Number(document.querySelector("input[name=htRoom]:checked").value)];
      return { id: pnr("BUS360HTL"), type: "hotel",
        title: h.name + ", " + h.city,
        meta: room.type + " · " + htState.rooms + " room(s) · " + htState.guests + " guest(s)",
        sub: "Check-in " + htState.checkin + " · Check-out " + htState.checkout,
        date: htState.checkin, departure: "12:00 PM check-in", arrival: "11:00 AM check-out",
        from: h.city, to: h.city, operator: h.name, category: room.type, seats: [],
        passengers: [{ name: name }], phone: contact.phone, email: contact.email, total: total(),
        details: { area: h.area, nights: htState.nights, checkout: htState.checkout, breakfast: room.breakfast } };
    });
    $("#htDetail").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- hotels near current location ---------- */
  function hotelCityDistanceKm(cityName, loc) {
    if (!loc || loc.lat == null || loc.lng == null) return null;
    var c = window.BUS360_DATA.cities.filter(function (x) { return x.name === cityName; })[0];
    if (!c) return null;
    return Math.round(window.BUS360_DATA.haversineKm(loc.lat, loc.lng, c.lat, c.lng));
  }
  function annotateHotelDistances(hotels) {
    hotels.forEach(function (h) { h.distKm = hotelCityDistanceKm(h.city, userLoc); });
    return hotels;
  }
  /* Nearest hotel cities first; hotels sorted by distance, then rating. */
  function nearestHotels(loc, limit) {
    if (!loc || loc.lat == null) return [];
    var cities = T.hotelCities.map(function (name) {
      return { name: name, km: hotelCityDistanceKm(name, loc) };
    }).filter(function (c) { return c.km != null; })
      .sort(function (a, b) { return a.km - b.km; }).slice(0, 4);
    var out = [];
    cities.forEach(function (c) {
      T.hotelsForCity(c.name).forEach(function (h) { h.distKm = c.km; out.push(h); });
    });
    out.sort(function (a, b) { return a.distKm - b.distKm || b.rating - a.rating; });
    return limit ? out.slice(0, limit) : out;
  }
  function bookNearHotel(city, id) {
    htState.city = city; htState.nearMode = false;
    htState.checkin = A.todayStr(0); htState.checkout = A.todayStr(1);
    htState.guests = 2; htState.rooms = 1; htState.nights = 1;
    htState.results = annotateHotelDistances(T.hotelsForCity(city));
    A.show("hotels");
    if ($("#htCity")) $("#htCity").value = city;
    if ($("#htIn")) $("#htIn").value = htState.checkin;
    if ($("#htOut")) $("#htOut").value = htState.checkout;
    if ($("#htGuests")) $("#htGuests").value = "2";
    if ($("#htRooms")) $("#htRooms").value = "1";
    $("#htBar").hidden = false;
    renderHotelResults();
    openHotel(id);
  }
  function viewAllNearHotels() {
    if (!userLoc) return;
    var hotels = nearestHotels(userLoc, 40);
    if (!hotels.length) return;
    htState.city = hotels[0].city; htState.nearMode = true;
    htState.checkin = A.todayStr(0); htState.checkout = A.todayStr(1);
    htState.guests = 2; htState.rooms = 1; htState.nights = 1;
    htState.results = hotels;
    A.show("hotels");
    if ($("#htCity")) $("#htCity").value = htState.city;
    if ($("#htIn")) $("#htIn").value = htState.checkin;
    if ($("#htOut")) $("#htOut").value = htState.checkout;
    $("#htBar").hidden = false; $("#htDetail").innerHTML = "";
    if ($("#htSort")) $("#htSort").value = "distance";
    renderHotelResults();
  }
  function renderNearHotels(loc, deniedMsg, hotelsOverride) {
    var wrap = $("#nearHotelsWrap"); if (!wrap) return;
    if (!loc || loc.lat == null) {
      wrap.innerHTML = '<div class="near-hotels glass"><h3>🏨 Hotels near you</h3>' +
        '<p class="muted">' + esc(deniedMsg ||
          "Fetch your current location to see the nearest hotels here and book them directly — or search any city manually in Hotels.") +
        '</p><button type="button" class="btn primary" id="nearHotelsLocBtn">📍 Fetch my location</button> ' +
        '<button type="button" class="btn outline" data-nav="hotels">Search hotels manually</button></div>';
      var b = $("#nearHotelsLocBtn");
      if (b) b.addEventListener("click", function () {
        var main = $("#locBtn"); if (main) main.click();
      });
      return;
    }
    var hotels = hotelsOverride || nearestHotels(loc, 6);
    if (!hotels.length) { wrap.innerHTML = ""; return; }
    /* Backend when running locally (localhost:3000); standalone fallback above. */
    if (!hotelsOverride && A.state.apiOk && window.fetch) {
      fetch(A.apiBase + "/api/hotels/near?lat=" + loc.lat + "&lng=" + loc.lng + "&limit=6")
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.hotels && j.hotels.length) {
            j.hotels.forEach(function (h) { h.distKm = h.distanceKm; });
            renderNearHotels(loc, null, j.hotels);
          }
        }).catch(function () {});
    }
    wrap.innerHTML = '<div class="near-hotels glass"><div class="near-hotels-head">' +
      "<h3>🏨 Hotels near you · " + esc(hotels[0].city) + "</h3>" +
      '<button type="button" class="btn outline" id="nearHotelsAllBtn">View all hotels near me</button></div>' +
      '<p class="muted">Nearest first · approx. distance from you · demo listings &amp; demo payment</p>' +
      '<div class="near-hotel-grid">' + hotels.map(function (h) {
        return '<article class="near-hotel-card">' + hotelArt(h) +
          '<div class="op">' + esc(h.name) + "</div>" +
          '<div class="cat">' + "★".repeat(h.stars) + " · " + esc(h.area) + ", " + esc(h.city) + "</div>" +
          "<span class='rating'>★ " + h.rating.toFixed(1) + "</span> " +
          "<span class='dist-badge'>📍 ~" + h.distKm + " km from you</span>" +
          '<div class="amenities">' + h.amenities.slice(0, 4).map(function (a) {
            return "<span>" + esc(a) + "</span>"; }).join("") + "</div>" +
          '<div class="near-hotel-foot"><span><strong class="price">' + money(h.pricePerNight) +
          '</strong> <span class="muted">/ night · ' + h.rooms.length + ' room types</span></span>' +
          '<span class="near-hotel-btns"><button type="button" class="btn outline" data-near-hotel="' +
          esc(h.city) + "|" + h.id + '">View details</button>' +
          '<button type="button" class="btn primary" data-near-hotel="' + esc(h.city) + "|" + h.id +
          '">Book</button></span></div>' +
          '<p class="near-hotel-links"><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
          hotelMapsQuery(h) + '">📍 View on Google Maps</a> · <a href="tel:' +
          esc(String(h.phone || "").replace(/\s/g, "")) + '">📞 ' + esc(h.phone || "") + " (demo)</a></p></article>";
      }).join("") + "</div></div>";
    $$("#nearHotelsWrap [data-near-hotel]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.dataset.nearHotel.split("|");
        bookNearHotel(parts[0], parts[1]);
      });
    });
    var all = $("#nearHotelsAllBtn");
    if (all) all.addEventListener("click", viewAllNearHotels);
  }
  document.addEventListener("bus360:location", function (e) {
    userLoc = e.detail; renderNearHotels(userLoc);
  });
  document.addEventListener("bus360:location-denied", function (e) {
    if (!userLoc) renderNearHotels(null, e.detail +
      " Hotels near you will appear here once location is fetched.");
  });
  window.BUS360_NEAR_HOTELS = { nearest: nearestHotels, render: renderNearHotels,
    book: bookNearHotel, viewAll: viewAllNearHotels,
    setLocation: function (loc) { userLoc = loc; renderNearHotels(loc); } };

  /* ================= METRO ================= */
  var mtState = { system: T.metros[0], route: null, from: null, to: null };
  function stationList(system) {
    var seen = {}, out = [];
    system.lines.forEach(function (l) { l.stations.forEach(function (s) {
      if (!seen[s]) { seen[s] = true; out.push(s); }
    }); });
    return out.sort();
  }
  function renderMetro() {
    $("#metroApp").innerHTML = searchCard("Metro", T.metros.length +
      " metro systems · " + T.metros.reduce(function (n, m) { return n + stationList(m).length; }, 0) +
      " stations · demo ticket, NOT valid for travel",
      '<div class="field"><label>City / System</label><select id="mtCity">' +
      T.metros.map(function (m, i) {
        return '<option value="' + i + '">' + esc(m.city) + " · " + esc(m.name) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field grow"><label>From station</label><input id="mtFrom" list="mtStationList" value="Miyapur"></div>' +
      '<div class="field grow"><label>To station</label><input id="mtTo" list="mtStationList" value="LB Nagar"></div>' +
      '<datalist id="mtStationList"></datalist>' +
      '<div class="field"><label>Date</label><input type="date" id="mtDate" value="' + A.todayStr(0) + '"></div>' +
      '<div class="field small-field"><label>Passengers</label><select id="mtPax">' +
      [1,2,3,4,5,6].map(function (n) { return "<option>" + n + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label>Ticket type</label><select id="mtType">' +
      '<option value="single">Single journey</option><option value="return">Return</option>' +
      '<option value="daypass">Day pass</option><option value="smartcard">Smart-card recharge</option></select></div>' +
      '<button type="submit" class="btn primary big" id="mtSearchBtn">Find Route &amp; Fare</button>') +
      '<p class="error" id="mtSearchError" hidden></p><div id="mtLines"></div><div id="mtDetail"></div>';
    function fillStations() {
      $("#mtStationList").innerHTML = stationList(mtState.system).map(function (s) {
        return '<option value="' + esc(s) + '">';
      }).join("");
      $("#mtLines").innerHTML = '<div class="glass card-pad mt"><h3>' + esc(mtState.system.name) +
        " lines</h3>" + mtState.system.lines.map(function (l) {
          return '<p><span class="line-dot" style="background:' + l.color + '"></span><strong>' +
            esc(l.name) + "</strong> · " + esc(l.stations[0]) + " ↔ " +
            esc(l.stations[l.stations.length - 1]) + " · " + l.stations.length + " stations</p>";
        }).join("") + "</div>";
    }
    fillStations();
    $("#mtCity").addEventListener("change", function () {
      mtState.system = T.metros[Number(this.value)];
      var sts = stationList(mtState.system);
      $("#mtFrom").value = mtState.system.lines[0].stations[0];
      $("#mtTo").value = mtState.system.lines[0].stations[mtState.system.lines[0].stations.length - 1];
      fillStations();
    });
    $("#metroApp form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#mtSearchError"); err.hidden = true;
      var from = $("#mtFrom").value.trim(), to = $("#mtTo").value.trim();
      var route = T.metroRoute(mtState.system, from, to);
      if (!route) { err.textContent = "Pick two different stations from the list."; err.hidden = false; return; }
      if (!$("#mtDate").value) { err.textContent = "Choose a date."; err.hidden = false; return; }
      mtState.route = route; mtState.from = from; mtState.to = to;
      var pax = Number($("#mtPax").value), type = $("#mtType").value, date = $("#mtDate").value;
      var unit = type === "return" ? route.fare * 2 : type === "daypass" ? 150
        : type === "smartcard" ? 200 : route.fare;
      var total = unit * pax;
      var typeName = { single: "Single journey", return: "Return", daypass: "Day pass",
        smartcard: "Smart-card recharge" }[type];
      $("#mtDetail").innerHTML = '<div class="glass card-pad mt"><h3>' + esc(from) + " → " + esc(to) +
        " · " + esc(mtState.system.name) + "</h3>" +
        '<p class="muted">' + route.stops + " stop(s) · ~" + route.travelMins + " min · Lines: " +
        route.linesUsed.map(esc).join(", ") +
        (route.interchanges.length ? " · Change at " + route.interchanges.map(esc).join(", ") : " · Direct, no change") +
        "</p>" +
        '<div class="metro-path">' + route.path.map(function (s, i) {
          var cls = (i === 0 || i === route.path.length - 1) ? "endpoint"
            : route.interchanges.indexOf(s) >= 0 ? "interchange" : "";
          return '<span class="metro-stop ' + cls + '">' + esc(s) + "</span>";
        }).join('<span class="metro-arrow">→</span>') + "</div>" +
        "<p>" + typeName + " · " + money(unit) + " × " + pax + " passenger(s) = <strong>" +
        money(total) + "</strong> · " + A.prettyDate(date) + "</p>" +
        '<label>Passenger name <input id="mtName" placeholder="Full name"></label>' +
        contactFields("mt") + payBox("mt", total) + "</div>";
      wirePay("mt", function (err2) {
        var name = $("#mtName").value.trim();
        if (name.length < 2) { err2.textContent = "Enter passenger name."; return null; }
        var contact = readContact("mt", err2); if (!contact) return null;
        return { id: pnr("BUS360MTR"), type: "metro",
          title: from + " → " + to,
          meta: mtState.system.name + " · " + typeName + " · " + pax + " passenger(s)",
          sub: route.stops + " stops · ~" + route.travelMins + " min" +
            (route.interchanges.length ? " · Change at " + route.interchanges.join(", ") : ""),
          date: date, departure: "", arrival: "", from: from, to: to,
          operator: mtState.system.name, category: typeName, seats: [],
          passengers: [{ name: name }], phone: contact.phone, email: contact.email, total: total,
          details: { city: mtState.system.city, stops: route.stops, travelMins: route.travelMins,
            interchanges: route.interchanges, ticketType: type } };
      });
      $("#mtDetail").scrollIntoView({ behavior: "smooth" });
    });
  }

  /* ================= GOVT RTC ================= */
  function renderGovt() {
    $("#govtApp").innerHTML = "<h2>State Government Buses</h2>" +
      '<p class="muted">' + T.govtOperators.length +
      " state/UT transport corporations · bookable in bus search with the Government filter</p>" + DEMO +
      '<input id="gvSearch" class="search-input" placeholder="Search state or RTC… e.g. Telangana, APSRTC">' +
      '<div id="gvGrid" class="govt-grid mt"></div>';
    function draw(q) {
      q = (q || "").toLowerCase();
      $("#gvGrid").innerHTML = T.govtOperators.filter(function (g) {
        return !q || (g.name + " " + g.state).toLowerCase().indexOf(q) >= 0;
      }).map(function (g) {
        return '<article class="govt-card glass"><span class="govt-badge">GOVT</span>' +
          "<h3>" + esc(g.name) + "</h3><p class='muted'>" + esc(g.state) + " · Hub: " + esc(g.hub) + "</p>" +
          "<div class='amenities'>" + g.services.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</div>" +
          '<button class="btn primary small" data-gv-book="' + esc(g.name) + '" data-gv-hub="' +
          esc(g.hub) + '">Book ' + esc(g.name) + " buses</button></article>";
      }).join("") || '<p class="empty">No RTC matches.</p>';
      $$("[data-gv-book]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var hub = btn.dataset.gvHub;
          var dest = hub === "Hyderabad" ? "Bengaluru" : hub === "Bengaluru" ? "Hyderabad"
            : hub === "Delhi" ? "Jaipur" : "Hyderabad";
          $("#fromCity").value = hub; $("#toCity").value = dest;
          if (!$("#travelDate").value) $("#travelDate").value = A.todayStr(1);
          A.doSearch();
          var govtBox = document.querySelector('.f-govt[value="govt"]');
          if (govtBox) { govtBox.checked = true; A.applyFilters(); }
          A.toast("Showing government buses from " + hub);
        });
      });
    }
    draw("");
    $("#gvSearch").addEventListener("input", function () { draw(this.value); });
  }

  /* ================= unified ticket ================= */
  function qrPattern(seed) {
    var h = T.hashStr(seed), cells = "";
    for (var i = 0; i < 144; i++) {
      h = (h * 1103515245 + 12345) % 2147483648;
      cells += '<i class="' + (h % 2 ? "on" : "") + '"></i>';
    }
    return '<div class="qr-demo" aria-label="Demo QR pattern">' + cells + "</div>";
  }
  function ticketHtml(b) {
    var rows = [
      ["Type", (b.type || "bus").toUpperCase()], ["Journey", b.title || (b.from + " → " + b.to)],
      ["Date", A.prettyDate(b.date)],
      ["Details", b.meta || ""], ["Info", b.sub || ""],
      ["Passengers", (b.passengers || []).map(function (p) {
        return p.name + (p.age ? " (" + p.age + ", " + (p.gender || "") + ")" : "") +
          (p.seat ? " · Seat " + p.seat : "");
      }).join(", ")],
      ["Total paid (demo)", money(b.total) + " · " + String(b.paymentMethod || "").toUpperCase()],
      ["Transaction", b.txnId || ""]
    ];
    if (b.departure) rows.splice(3, 0, ["Departure", b.departure +
      (b.arrival ? " → " + b.arrival + (b.dayOffset ? " (+" + b.dayOffset + " day)" : "") : "")]);
    return '<div class="ticket"><div class="ticket-brand"><img src="logo.svg" alt="" width="34" height="34">' +
      "<strong>BUS<em>360</em></strong></div>" +
      '<div class="pnr">' + esc(b.id) + "</div>" +
      '<p class="demo-note"><strong>DEMO TICKET — NOT VALID FOR TRAVEL.</strong> ' +
      "No real booking was made.</p>" +
      '<div class="ticket-grid">' + rows.map(function (r) {
        return "<div><span>" + esc(r[0]) + "</span><strong>" + esc(r[1]) + "</strong></div>";
      }).join("") + "</div>" +
      (b.type === "metro" ? qrPattern(b.id) +
        '<p class="muted center">Demo QR-style pattern only — scanners will not accept it.</p>' : "") +
      "</div>";
  }


  /* ---- near-me buttons for travel search forms ---- */
  function nearestItem(list, lat, lng) {
    var best = null;
    list.forEach(function (it) {
      if (it.lat == null || it.lng == null) return;
      var km = window.BUS360_DATA.haversineKm(lat, lng, it.lat, it.lng);
      if (!best || km < best.km) best = { item: it, km: Math.round(km) };
    });
    return best;
  }
  function addNearButton(appSel, label, onLoc) {
    var form = $(appSel + " form"); if (!form) return;
    var bar = document.createElement("div");
    bar.className = "loc-bar";
    bar.innerHTML = '<button type="button" class="btn outline loc-btn">📍 ' + label +
      '</button><span class="loc-status" role="status"></span>';
    form.parentNode.insertBefore(bar, form.nextSibling);
    var btn = bar.querySelector("button"), status = bar.querySelector(".loc-status");
    btn.addEventListener("click", function () {
      btn.disabled = true; btn.textContent = "📍 Detecting location…";
      window.BUS360_LOCATION.detect(function (loc, errMsg) {
        btn.disabled = false; btn.innerHTML = "📍 " + label;
        if (!loc) { status.textContent = errMsg; return; }
        status.textContent = onLoc(loc) || "";
      });
    });
  }
  function addNearButtons() {
    if (!window.BUS360_LOCATION) return;
    addNearButton("#flightsApp", "Use my current location", function (loc) {
      var n = nearestItem(T.airports, loc.lat, loc.lng);
      if (!n) return "";
      $("#flFrom").value = n.item.city + " (" + n.item.code + ")";
      if ($("#flTo").value === $("#flFrom").value) $("#flTo").value = "Delhi (DEL)";
      return "📍 Nearest airport: " + n.item.city + " (" + n.item.code + ") · ~" + n.km + " km";
    });
    addNearButton("#trainsApp", "Use my current location", function (loc) {
      var n = nearestItem(T.stations, loc.lat, loc.lng);
      if (!n) return "";
      $("#trFrom").value = n.item.name + " (" + n.item.code + ")";
      if ($("#trTo").value === $("#trFrom").value) $("#trTo").value = "New Delhi (NDLS)";
      return "📍 Nearest station: " + n.item.name + " (" + n.item.code + ") · ~" + n.km + " km";
    });
    addNearButton("#hotelsApp", "Hotels near me", function (loc) {
      var cities = T.hotelCities.map(function (name) {
        return window.BUS360_DATA.cities.filter(function (c) { return c.name === name; })[0];
      }).filter(Boolean);
      var n = nearestItem(cities, loc.lat, loc.lng);
      if (!n) return "";
      userLoc = loc; renderNearHotels(loc);
      $("#htCity").value = n.item.name;
      return "📍 Nearest hotel city: " + n.item.name + " · ~" + n.km + " km · nearest hotels shown on Home";
    });
    addNearButton("#metroApp", "Metro near me", function (loc) {
      var systems = T.metros.map(function (m, i) {
        var c = window.BUS360_DATA.cities.filter(function (x) { return x.name === m.city; })[0];
        return c ? { idx: i, name: m.name, city: m.city, lat: c.lat, lng: c.lng } : null;
      }).filter(Boolean);
      var n = nearestItem(systems, loc.lat, loc.lng);
      if (!n) return "";
      var sel = $("#mtCity");
      sel.value = String(n.item.idx);
      sel.dispatchEvent(new Event("change"));
      return "📍 Nearest metro: " + n.item.name + " (" + n.item.city + ") · ~" + n.km + " km";
    });
  }

  renderGovt(); renderFlights(); renderTrains(); renderHotels(); renderMetro();
  addNearButtons();
  renderNearHotels(userLoc);
  window.BUS360_TRAVEL_UI = { ticketHtml: ticketHtml };
})();
