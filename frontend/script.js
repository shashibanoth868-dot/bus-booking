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
  var API_BASE = load("apiBase", "http://localhost:3000");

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
    $("#mainNav").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (view === "bookings") renderBookings();
    if (view === "admin") renderAdmin();
  }
  document.addEventListener("click", function (e) {
    var nav = e.target.closest("[data-nav]");
    if (nav) show(nav.dataset.nav);
  });
  $("#menuBtn").addEventListener("click", function () { $("#mainNav").classList.toggle("open"); });

  /* ---------- home ---------- */
  function initHome() {
    $("#cityList").innerHTML = D.cities.map(function (c) {
      return '<option value="' + esc(c.name) + '">' + esc(c.state) + "</option>";
    }).join("");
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
    $("#operatorGrid").innerHTML = D.operators.slice(0, 12).map(function (o) {
      return '<div class="operator-card">' + esc(o) + "</div>";
    }).join("");
    $("#faqList").innerHTML = D.faqs.map(function (f) {
      return '<details class="glass"><summary>' + esc(f[0]) + "</summary><p>" + esc(f[1]) + "</p></details>";
    }).join("");
    renderCities("");
    renderRecent();
    updateAuthUI(); updateBookingCount();
  }
  function renderCities(q) {
    q = (q || "").toLowerCase();
    $("#cityGrid").innerHTML = D.cities.filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) >= 0 || c.state.toLowerCase().indexOf(q) >= 0;
    }).map(function (c) {
      return '<button class="city-card" data-city="' + esc(c.name) + '"><strong>' + esc(c.name) +
        '</strong><br><span class="muted">' + esc(c.state) + " · " + esc(c.code) + "</span></button>";
    }).join("");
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

  /* ---------- search & results ---------- */
  function findCity(name) {
    name = (name || "").trim().toLowerCase();
    if (name === "goa") name = "panaji";
    if (name === "bangalore") name = "bengaluru";
    if (name === "mysore") name = "mysuru";
    return D.cities.filter(function (c) { return c.name.toLowerCase() === name; })[0] ||
      D.cities.filter(function (c) { return c.name.toLowerCase().indexOf(name) === 0; })[0] || null;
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
    var maxPrice = Number($("#fPrice").value);
    var minRating = Number($("#fRating").value);
    $("#priceVal").textContent = "· up to " + money(maxPrice);

    var list = routeBuses(state.search.from, state.search.to).filter(function (b) {
      return true &&
        (!acVals.length || acVals.indexOf(b.ac ? "ac" : "nonac") >= 0) &&
        (!layoutVals.length || layoutVals.indexOf(b.layout) >= 0) &&
        (!timeVals.length || timeVals.indexOf(timeBucket(b.departureMins)) >= 0) &&
        (!opVals.length || opVals.indexOf(b.operator) >= 0) &&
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
        "<div><div class='op'>" + esc(b.operator) + "</div>" +
        "<div class='cat'>" + esc(b.category) + " · " + esc(b.busNumber) + "</div>" +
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
  }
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
      ? "56px 28px 56px 56px" : "56px 56px 28px 56px 56px";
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
    return '<div class="ticket"><div class="pnr">' + esc(b.id) + "</div>" +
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
      return '<article class="booking-card glass"><div>' +
        "<strong>" + esc(b.from) + " → " + esc(b.to) + "</strong> · " + prettyDate(b.date) +
        " · " + esc(b.departure) + "<br><span class='muted'>" + esc(b.operator) + " · " +
        esc(b.category) + " · Seats " + esc(b.seats.join(", ")) + " · " + esc(b.id) + "</span><br>" +
        "<span class='muted'>Boarding: " + esc(b.boarding) + "</span></div>" +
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
    $("#loginBtn").hidden = logged;
    $("#logoutBtn").hidden = !logged;
    var chip = $("#userChip");
    chip.hidden = !logged;
    if (logged) chip.textContent = "Hi, " + (state.session.name || state.session.email);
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
  $("#logoutBtn").addEventListener("click", function () {
    state.session = null; save("session", null); updateAuthUI(); toast("Logged out");
  });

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

  initHome();
  detectApi();
})();
