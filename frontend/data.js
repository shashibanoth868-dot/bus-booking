/* BUS360 demo data layer.
   Cities/operators are real names; buses, times, prices and seat availability
   are deterministic DEMO data generated locally (no live inventory). */
(function () {
  "use strict";

  var CITIES = [
    ["Hyderabad","Telangana"],["Secunderabad","Telangana"],["Warangal","Telangana"],["Nizamabad","Telangana"],["Karimnagar","Telangana"],["Khammam","Telangana"],
    ["Vijayawada","Andhra Pradesh"],["Visakhapatnam","Andhra Pradesh"],["Guntur","Andhra Pradesh"],["Tirupati","Andhra Pradesh"],["Nellore","Andhra Pradesh"],["Kurnool","Andhra Pradesh"],["Rajahmundry","Andhra Pradesh"],["Kakinada","Andhra Pradesh"],["Anantapur","Andhra Pradesh"],
    ["Bengaluru","Karnataka"],["Mysuru","Karnataka"],["Hubballi","Karnataka"],["Mangaluru","Karnataka"],["Belagavi","Karnataka"],["Kalaburagi","Karnataka"],
    ["Chennai","Tamil Nadu"],["Coimbatore","Tamil Nadu"],["Madurai","Tamil Nadu"],["Tiruchirappalli","Tamil Nadu"],["Salem","Tamil Nadu"],["Vellore","Tamil Nadu"],["Pondicherry","Puducherry"],
    ["Kochi","Kerala"],["Thiruvananthapuram","Kerala"],["Kozhikode","Kerala"],["Thrissur","Kerala"],
    ["Mumbai","Maharashtra"],["Pune","Maharashtra"],["Nagpur","Maharashtra"],["Nashik","Maharashtra"],["Aurangabad","Maharashtra"],["Kolhapur","Maharashtra"],["Solapur","Maharashtra"],
    ["Delhi","Delhi"],["Gurugram","Haryana"],["Noida","Uttar Pradesh"],["Lucknow","Uttar Pradesh"],["Kanpur","Uttar Pradesh"],["Agra","Uttar Pradesh"],["Varanasi","Uttar Pradesh"],["Prayagraj","Uttar Pradesh"],["Meerut","Uttar Pradesh"],["Ghaziabad","Uttar Pradesh"],["Gorakhpur","Uttar Pradesh"],
    ["Jaipur","Rajasthan"],["Jodhpur","Rajasthan"],["Udaipur","Rajasthan"],["Kota","Rajasthan"],["Ajmer","Rajasthan"],["Bikaner","Rajasthan"],
    ["Ahmedabad","Gujarat"],["Surat","Gujarat"],["Vadodara","Gujarat"],["Rajkot","Gujarat"],["Gandhinagar","Gujarat"],
    ["Indore","Madhya Pradesh"],["Bhopal","Madhya Pradesh"],["Jabalpur","Madhya Pradesh"],["Gwalior","Madhya Pradesh"],
    ["Kolkata","West Bengal"],["Siliguri","West Bengal"],["Durgapur","West Bengal"],["Asansol","West Bengal"],
    ["Bhubaneswar","Odisha"],["Cuttack","Odisha"],["Rourkela","Odisha"],
    ["Patna","Bihar"],["Gaya","Bihar"],["Muzaffarpur","Bihar"],
    ["Ranchi","Jharkhand"],["Jamshedpur","Jharkhand"],["Dhanbad","Jharkhand"],
    ["Raipur","Chhattisgarh"],["Bhilai","Chhattisgarh"],
    ["Guwahati","Assam"],["Dibrugarh","Assam"],["Silchar","Assam"],
    ["Shillong","Meghalaya"],["Imphal","Manipur"],["Agartala","Tripura"],["Aizawl","Mizoram"],["Kohima","Nagaland"],["Itanagar","Arunachal Pradesh"],["Gangtok","Sikkim"],
    ["Chandigarh","Chandigarh"],["Ludhiana","Punjab"],["Amritsar","Punjab"],["Jalandhar","Punjab"],["Patiala","Punjab"],
    ["Dehradun","Uttarakhand"],["Haridwar","Uttarakhand"],["Shimla","Himachal Pradesh"],["Manali","Himachal Pradesh"],["Dharamshala","Himachal Pradesh"],
    ["Jammu","Jammu and Kashmir"],["Srinagar","Jammu and Kashmir"],["Leh","Ladakh"],
    ["Panaji","Goa"],["Margao","Goa"],["Port Blair","Andaman and Nicobar"]
  ].map(function (c, i) {
    return { id: i + 1, name: c[0], state: c[1],
      code: c[0].replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() };
  });

  /* Approximate city coordinates (lat, lng) — used only to estimate
     road distance/duration/price for generated demo routes. */
  var COORDS = {
    "Hyderabad":[17.385,78.487],"Secunderabad":[17.439,78.498],"Warangal":[17.968,79.594],"Nizamabad":[18.672,78.094],"Karimnagar":[18.439,79.128],"Khammam":[17.247,80.151],
    "Vijayawada":[16.506,80.648],"Visakhapatnam":[17.686,83.218],"Guntur":[16.307,80.436],"Tirupati":[13.629,79.419],"Nellore":[14.442,79.987],"Kurnool":[15.828,78.037],"Rajahmundry":[17.005,81.778],"Kakinada":[16.989,82.247],"Anantapur":[14.681,77.600],
    "Bengaluru":[12.972,77.595],"Mysuru":[12.296,76.639],"Hubballi":[15.364,75.124],"Mangaluru":[12.914,74.856],"Belagavi":[15.850,74.497],"Kalaburagi":[17.329,76.834],
    "Chennai":[13.083,80.270],"Coimbatore":[11.017,76.956],"Madurai":[9.925,78.120],"Tiruchirappalli":[10.790,78.704],"Salem":[11.664,78.146],"Vellore":[12.917,79.132],"Pondicherry":[11.941,79.808],
    "Kochi":[9.932,76.267],"Thiruvananthapuram":[8.524,76.937],"Kozhikode":[11.258,75.780],"Thrissur":[10.528,76.214],
    "Mumbai":[19.076,72.878],"Pune":[18.520,73.857],"Nagpur":[21.146,79.088],"Nashik":[19.998,73.790],"Aurangabad":[19.876,75.343],"Kolhapur":[16.705,74.243],"Solapur":[17.660,75.906],
    "Delhi":[28.614,77.209],"Gurugram":[28.459,77.027],"Noida":[28.535,77.391],"Lucknow":[26.847,80.947],"Kanpur":[26.449,80.332],"Agra":[27.177,78.008],"Varanasi":[25.318,82.974],"Prayagraj":[25.435,81.846],"Meerut":[28.984,77.706],"Ghaziabad":[28.669,77.453],"Gorakhpur":[26.760,83.374],
    "Jaipur":[26.912,75.787],"Jodhpur":[26.239,73.024],"Udaipur":[24.585,73.712],"Kota":[25.213,75.865],"Ajmer":[26.450,74.639],"Bikaner":[28.022,73.312],
    "Ahmedabad":[23.023,72.571],"Surat":[21.170,72.831],"Vadodara":[22.307,73.181],"Rajkot":[22.303,70.802],"Gandhinagar":[23.223,72.650],
    "Indore":[22.720,75.857],"Bhopal":[23.260,77.413],"Jabalpur":[23.181,79.987],"Gwalior":[26.218,78.182],
    "Kolkata":[22.573,88.364],"Siliguri":[26.727,88.395],"Durgapur":[23.520,87.312],"Asansol":[23.674,86.952],
    "Bhubaneswar":[20.296,85.825],"Cuttack":[20.462,85.883],"Rourkela":[22.260,84.853],
    "Patna":[25.594,85.137],"Gaya":[24.796,85.000],"Muzaffarpur":[26.121,85.364],
    "Ranchi":[23.344,85.309],"Jamshedpur":[22.805,86.203],"Dhanbad":[23.795,86.430],
    "Raipur":[21.251,81.630],"Bhilai":[21.193,81.351],
    "Guwahati":[26.144,91.736],"Dibrugarh":[27.472,94.912],"Silchar":[24.833,92.778],
    "Shillong":[25.579,91.893],"Imphal":[24.817,93.937],"Agartala":[23.831,91.286],"Aizawl":[23.727,92.718],"Kohima":[25.675,94.108],"Itanagar":[27.084,93.605],"Gangtok":[27.331,88.613],
    "Chandigarh":[30.734,76.779],"Ludhiana":[30.901,75.857],"Amritsar":[31.634,74.873],"Jalandhar":[31.326,75.576],"Patiala":[30.339,76.387],
    "Dehradun":[30.316,78.032],"Haridwar":[29.946,78.164],"Shimla":[31.105,77.173],"Manali":[32.240,77.189],"Dharamshala":[32.220,76.320],
    "Jammu":[32.726,74.857],"Srinagar":[34.084,74.797],"Leh":[34.152,77.577],
    "Panaji":[15.491,73.827],"Margao":[15.283,73.986],"Port Blair":[11.624,92.727]
  };

  CITIES.forEach(function (c) {
    var xy = COORDS[c.name]; if (xy) { c.lat = xy[0]; c.lng = xy[1]; }
  });


  /* ---------- small towns & villages (places.js) ----------
     District/mandal towns across India so village routes like
     Hyderabad -> Utnoor work. Coordinates are approximate (district
     centre + small deterministic offset, explicit overrides for key
     towns) and only estimate distance/fare for demo buses. */
  (function expandPlaces() {
    var groups = window.BUS360_PLACE_GROUPS || [];
    var overrides = window.BUS360_PLACE_COORDS || {};
    function norm(x) { return String(x || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
    var byNameState = {}, nameCount = {};
    CITIES.forEach(function (c) {
      c.district = c.district || ""; c.aliases = c.aliases || []; c.display = c.name;
      byNameState[norm(c.name) + "|" + norm(c.state)] = c;
      nameCount[norm(c.name)] = (nameCount[norm(c.name)] || 0) + 1;
    });
    /* count duplicate town names first so they can be disambiguated */
    groups.forEach(function (g) {
      g[4].split(",").forEach(function (t) {
        var name = t.split("|")[0].trim();
        if (!byNameState[norm(name) + "|" + norm(g[0])])
          nameCount[norm(name)] = (nameCount[norm(name)] || 0) + 1;
      });
    });
    var nextId = CITIES.length + 1;
    groups.forEach(function (g) {
      var state = g[0], district = g[1], dLat = g[2], dLng = g[3];
      g[4].split(",").forEach(function (t, ti) {
        var parts = t.split("|").map(function (x) { return x.trim(); });
        var name = parts[0], aliases = parts.slice(1);
        var existing = byNameState[norm(name) + "|" + norm(state)];
        if (existing) {
          if (!existing.district) existing.district = district;
          aliases.forEach(function (a) {
            if (existing.aliases.indexOf(a) < 0) existing.aliases.push(a);
          });
          return;
        }
        var key = nameCount[norm(name)] > 1 ? name + " (" + district + ")" : name;
        var h = 0; var seedStr = name + district;
        for (var i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
        var xy = overrides[name] || (ti === 0 ? [dLat, dLng]
          : [dLat + (((h % 100) / 100) - 0.5) * 0.36,
             dLng + ((((h >> 8) % 100) / 100) - 0.5) * 0.36]);
        var city = { id: nextId++, name: key, display: name, state: state,
          district: district, aliases: aliases, lat: xy[0], lng: xy[1],
          code: name.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase(),
          small: true };
        CITIES.push(city);
        byNameState[norm(name) + "|" + norm(state)] = city;
      });
    });
  })();

  function normPlace(x) { return String(x || "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  /* Fast place search for autocomplete: exact/alias/prefix first, then
     substring, then district/state. Capped results. */
  function searchPlaces(query, limit) {
    var q = normPlace(query);
    limit = limit || 12;
    if (!q) {
      var popular = ["Hyderabad", "Bengaluru", "Chennai", "Vijayawada", "Mumbai",
        "Delhi", "Utnoor", "Warangal", "Pune", "Kolkata"];
      return popular.map(function (n) {
        return CITIES.filter(function (c) { return c.display === n; })[0];
      }).filter(Boolean).slice(0, limit);
    }
    var scored = [];
    for (var i = 0; i < CITIES.length; i++) {
      var c = CITIES[i], score = -1;
      var names = [c.display, c.name].concat(c.aliases || []);
      for (var j = 0; j < names.length; j++) {
        var n = normPlace(names[j]);
        if (n === q) score = Math.max(score, 100);
        else if (n.indexOf(q) === 0) score = Math.max(score, 80);
        else if (n.indexOf(q) > 0) score = Math.max(score, 55);
      }
      if (score < 0 && (normPlace(c.district).indexOf(q) === 0 ||
          normPlace(c.state).indexOf(q) === 0)) score = 30;
      if (score >= 0) scored.push({ c: c, score: score - (c.small ? 2 : 0) });
    }
    scored.sort(function (a, b) {
      return b.score - a.score || a.c.display.length - b.c.display.length ||
        a.c.display.localeCompare(b.c.display);
    });
    return scored.slice(0, limit).map(function (x) { return x.c; });
  }
  function findPlace(name) {
    var q = normPlace(name);
    if (!q) return null;
    if (q === "goa") q = "panaji";
    if (q === "bangalore") q = "bengaluru";
    if (q === "mysore") q = "mysuru";
    if (q === "tgrtc" || q === "tgsrtc") q = "hyderabad";
    var exact = CITIES.filter(function (c) {
      return normPlace(c.name) === q || normPlace(c.display) === q ||
        (c.aliases || []).some(function (a) { return normPlace(a) === q; });
    });
    if (exact.length) {
      /* prefer the non-small / capital match for duplicate names */
      exact.sort(function (a, b) { return (a.small ? 1 : 0) - (b.small ? 1 : 0); });
      return exact[0];
    }
    var hits = searchPlaces(name, 1);
    return hits.length && normPlace(hits[0].display).indexOf(q) === 0 ? hits[0] : null;
  }

  var TRAVEL = window.BUS360_TRAVEL || { govtOperators: [], govtByState: {} };
  var GOVT = TRAVEL.govtOperators || [];
  var govtByName = {};
  GOVT.forEach(function (g) { govtByName[g.name] = g; });
  var PRIVATE_OPERATORS = [
    "Orange Travels","VRL Travels","KPN Travels","SRS Travels",
    "IntrCity SmartBus","Zingbus","Neeta Tours","Kaveri Travels","Sharma Travels",
    "Dolphin Travels","Parveen Travels","Sugama Tourist"
  ];
  var OPERATORS = PRIVATE_OPERATORS.concat(GOVT.map(function (g) { return g.name; }));
  function serviceForRoute(operator, category, km) {
    var g = govtByName[operator];
    if (!g) return null;
    if (km != null && km < 150) {
      var ordinary = g.services.filter(function (sv) {
        return /Palle Velugu|Ordinary|Sarige|Venad|Lal Pari/i.test(sv);
      })[0];
      if (ordinary) return ordinary;
    }
    if (km != null && km >= 500 && category.indexOf("Sleeper") >= 0) {
      var premium = g.services.filter(function (sv) {
        return /Garuda|Ambaari|Vennela|Sleeper/i.test(sv);
      })[0];
      if (premium) return premium;
    }
    return serviceFor(operator, category);
  }
  function serviceFor(operator, category) {
    var g = govtByName[operator];
    if (!g) return null;
    var match = g.services.filter(function (sv) {
      return (category.indexOf("Sleeper") >= 0 && sv.indexOf("Sleeper") >= 0) ||
        (category.indexOf("AC") === 0 && sv.indexOf("AC") >= 0) ||
        (category.indexOf("Non-AC") === 0 && sv.indexOf("AC") < 0);
    })[0];
    return match || g.services[0];
  }

  var CATEGORIES = [
    { type: "AC Sleeper", layout: "sleeper", ac: true, priceMul: 1.55 },
    { type: "Non-AC Sleeper", layout: "sleeper", ac: false, priceMul: 1.15 },
    { type: "Volvo AC Semi-Sleeper", layout: "seater", ac: true, priceMul: 1.35 },
    { type: "AC Seater", layout: "seater", ac: true, priceMul: 1.2 },
    { type: "Non-AC Seater", layout: "seater", ac: false, priceMul: 0.85 }
  ];

  var AMENITIES = ["Wi-Fi","Charging Point","Blanket","Water Bottle","Reading Light","Live Tracking","CCTV","Pushback Seats","Emergency Contact","Snacks"];

  /* [from, to, approx km] */
  var ROUTES = [
    ["Hyderabad","Bengaluru",570],["Hyderabad","Chennai",630],["Hyderabad","Vijayawada",275],
    ["Hyderabad","Mumbai",710],["Hyderabad","Pune",560],["Hyderabad","Visakhapatnam",620],
    ["Hyderabad","Tirupati",560],["Hyderabad","Warangal",145],["Hyderabad","Nagpur",500],
    ["Hyderabad","Guntur",270],["Hyderabad","Kurnool",215],
    ["Delhi","Jaipur",280],["Mumbai","Pune",150],["Bengaluru","Chennai",350],
    ["Chennai","Coimbatore",510],["Delhi","Lucknow",555],["Kolkata","Bhubaneswar",440],
    ["Bengaluru","Mysuru",145],["Bengaluru","Hyderabad",570],["Bengaluru","Mangaluru",350],
    ["Bengaluru","Kochi",550],["Chennai","Bengaluru",350],["Chennai","Madurai",460],
    ["Chennai","Pondicherry",150],["Chennai","Tirupati",135],["Mumbai","Ahmedabad",530],
    ["Mumbai","Nagpur",815],["Mumbai","Goa",590],["Pune","Goa",450],["Pune","Nashik",210],
    ["Delhi","Agra",230],["Delhi","Chandigarh",250],["Delhi","Dehradun",250],
    ["Delhi","Amritsar",450],["Jaipur","Udaipur",395],["Jaipur","Jodhpur",335],
    ["Ahmedabad","Surat",265],["Ahmedabad","Vadodara",110],["Indore","Bhopal",195],
    ["Indore","Mumbai",590],["Lucknow","Varanasi",320],["Lucknow","Kanpur",90],
    ["Varanasi","Patna",260],["Patna","Ranchi",330],["Kolkata","Siliguri",560],
    ["Kolkata","Patna",580],["Guwahati","Shillong",100],["Guwahati","Siliguri",470],
    ["Vijayawada","Visakhapatnam",350],["Vijayawada","Chennai",455],["Vijayawada","Bengaluru",660],
    ["Visakhapatnam","Bhubaneswar",440],["Coimbatore","Kochi",190],["Kochi","Thiruvananthapuram",200],
    ["Chandigarh","Shimla",115],["Chandigarh","Manali",310],["Delhi","Manali",540],
    ["Hyderabad","Goa",660],["Bengaluru","Goa",560],["Mumbai","Indore",590],
    ["Nagpur","Raipur",290],["Raipur","Bhubaneswar",540],["Hyderabad","Raipur",780]
  ];
  /* fix Goa alias */
  ROUTES = ROUTES.map(function (r) {
    return [r[0] === "Goa" ? "Panaji" : r[0], r[1] === "Goa" ? "Panaji" : r[1], r[2]];
  });

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function fmtTime(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), m = mins % 60;
    var ap = h >= 12 ? "PM" : "AM"; var hh = h % 12; if (hh === 0) hh = 12;
    return (hh < 10 ? "0" : "") + hh + ":" + (m < 10 ? "0" : "") + m + " " + ap;
  }

  var BUSES = [];
  ROUTES.forEach(function (route, ri) {
    var from = route[0], to = route[1], km = route[2];
    var rnd = mulberry32(hashStr(from + ">" + to));
    var count = 3 + Math.floor(rnd() * 3); /* 3-5 buses per route */
    var govtHere = [];
    [from, to].forEach(function (n) {
      var c = CITIES.filter(function (x) { return x.name === n; })[0];
      if (c && TRAVEL.govtByState[c.state]) {
        TRAVEL.govtByState[c.state].forEach(function (g) {
          if (govtHere.indexOf(g.name) < 0) govtHere.push(g.name);
        });
      }
    });
    var eligibleOps = PRIVATE_OPERATORS.concat(govtHere);
    for (var i = 0; i < count; i++) {
      var cat = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)];
      var op = eligibleOps[Math.floor(rnd() * eligibleOps.length)];
      var dep = 300 + Math.floor(rnd() * 1080); /* 05:00 - 23:00 */
      var durMin = Math.round(km / (42 + rnd() * 14) * 60);
      var base = Math.round((km * 1.35 + 120) * cat.priceMul / 10) * 10;
      var price = Math.max(199, base + Math.floor(rnd() * 200) - 100);
      var amen = AMENITIES.filter(function () { return rnd() > 0.45; }).slice(0, 5);
      if (!amen.length) amen = ["Charging Point"];
      BUSES.push({
        id: "BUS" + (1000 + BUSES.length + 1),
        operator: op, from: from, to: to, km: km,
        category: cat.type, layout: cat.layout, ac: cat.ac,
        departureMins: dep, departure: fmtTime(dep),
        arrivalMins: dep + durMin, arrival: fmtTime(dep + durMin),
        nextDay: dep + durMin >= 1440, dayOffset: Math.floor((dep + durMin) / 1440),
        durationMins: durMin,
        duration: Math.floor(durMin / 60) + "h " + (durMin % 60) + "m",
        price: price,
        rating: Math.round((3.6 + rnd() * 1.3) * 10) / 10,
        ratingCount: 120 + Math.floor(rnd() * 4800),
        amenities: amen,
        busNumber: "TS" + (10 + Math.floor(rnd() * 80)) + " " + String.fromCharCode(65 + Math.floor(rnd() * 26)) + String.fromCharCode(65 + Math.floor(rnd() * 26)) + " " + (1000 + Math.floor(rnd() * 9000))
      });
    }
  });


  BUSES.forEach(function (b) {
    b.govt = !!govtByName[b.operator];
    b.service = serviceFor(b.operator, b.category);
  });

  /* ---------- all-route coverage: deterministic generated buses ----------
     Curated routes above keep their buses. For ANY other pair of supported
     cities, buses are generated deterministically from the city pair
     (seeded PRNG): same IDs, times and prices on every load, so search,
     seat map and booking always agree. Distance is estimated from city
     coordinates (haversine x road factor). Demo inventory only. */
  var cityByName = {};
  CITIES.forEach(function (c) { cityByName[c.name] = c; });
  var curatedKeys = {};
  BUSES.forEach(function (b) { curatedKeys[b.from + ">" + b.to] = true; });

  function distanceKm(from, to) {
    var a = cityByName[from], b = cityByName[to];
    if (!a || !b || a.lat == null || b.lat == null) return 400;
    var rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    var straight = 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return Math.max(15, Math.round(straight * 1.28));
  }

  var STATE_RTC = {
    "Andhra Pradesh": "APSRTC", "Telangana": "TSRTC", "Karnataka": "KSRTC",
    "Maharashtra": "MSRTC", "Rajasthan": "RSRTC", "Uttar Pradesh": "UPSRTC"
  };
  var routeCache = {};

  function generateRouteBuses(from, to) {
    var km = distanceKm(from, to);
    var seed = hashStr(from + ">" + to + "|bus360-gen");
    var rnd = mulberry32(seed);
    var count = km < 200 ? 8 : km < 700 ? 8 : km < 1300 ? 7 : 6;
    var fromCity = cityByName[from], toCity = cityByName[to];
    var govtHere = [];
    [fromCity, toCity].forEach(function (c) {
      if (c && TRAVEL.govtByState[c.state]) {
        TRAVEL.govtByState[c.state].forEach(function (g) {
          if (govtHere.indexOf(g.name) < 0) govtHere.push(g.name);
        });
      }
    });
    var eligible = PRIVATE_OPERATORS.concat(govtHere);
    /* departure slots spread across the day; long routes skew evening */
    var slots = km >= 700
      ? [360, 540, 720, 900, 1080, 1200, 1290, 1380]
      : [330, 450, 570, 720, 900, 1080, 1200, 1320];
    var catOffset = Math.floor(rnd() * CATEGORIES.length);
    var buses = [];
    for (var i = 0; i < count; i++) {
      var cat = CATEGORIES[(catOffset + i) % CATEGORIES.length];
      /* first slots are state government buses when the route touches a
         state with an RTC, so Govt filter always has bookable results */
      var op = i < Math.min(km < 300 ? 3 : 2, govtHere.length)
        ? govtHere[i % govtHere.length]
        : eligible[Math.floor(rnd() * eligible.length)];
      var dep = slots[Math.floor(i * slots.length / count)] + Math.floor(rnd() * 45);
      var speed = 42 + rnd() * 13;
      var durMin = Math.max(45, Math.round(km / speed * 60));
      var base = Math.round((km * 1.25 + 110) * cat.priceMul / 10) * 10;
      var price = Math.max(km < 80 ? 49 : 99, base + Math.floor(rnd() * 160) - 80);
      var amen = AMENITIES.filter(function () { return rnd() > 0.45; }).slice(0, 5);
      if (!amen.length) amen = ["Charging Point"];
      var arr = dep + durMin;
      buses.push({
        id: "GEN" + seed.toString(36).toUpperCase() + "-" + (i + 1),
        operator: op, govt: !!govtByName[op], service: serviceForRoute(op, cat.type, km),
        from: from, to: to, km: km, generated: true,
        category: cat.type, layout: cat.layout, ac: cat.ac,
        departureMins: dep, departure: fmtTime(dep),
        arrivalMins: arr, arrival: fmtTime(arr),
        nextDay: arr >= 1440, dayOffset: Math.floor(arr / 1440),
        durationMins: durMin,
        duration: Math.floor(durMin / 60) + "h " + (durMin % 60) + "m",
        price: price,
        rating: Math.round((3.6 + rnd() * 1.3) * 10) / 10,
        ratingCount: 120 + Math.floor(rnd() * 4800),
        amenities: amen,
        busNumber: (fromCity ? fromCity.code : "BUS") + " " +
          String.fromCharCode(65 + Math.floor(rnd() * 26)) +
          String.fromCharCode(65 + Math.floor(rnd() * 26)) + " " +
          (1000 + Math.floor(rnd() * 9000))
      });
    }
    return buses.sort(function (a, b) { return a.departureMins - b.departureMins; });
  }

  /* Buses for any supported city pair: curated if present, else generated. */
  function busesForRoute(from, to) {
    if (!cityByName[from] || !cityByName[to] || from === to) return [];
    var key = from + ">" + to;
    if (!routeCache[key]) {
      var list = curatedKeys[key]
        ? BUSES.filter(function (b) { return b.from === from && b.to === to; })
        : generateRouteBuses(from, to);
      var hasGovt = list.some(function (b) { return b.govt; });
      var govtAvailable = [cityByName[from].state, cityByName[to].state]
        .some(function (st) { return TRAVEL.govtByState[st]; });
      if (!hasGovt && govtAvailable) {
        list = list.concat(generateRouteBuses(from, to)
          .filter(function (b) { return b.govt; }).slice(0, 2));
        list.sort(function (a, b) { return a.departureMins - b.departureMins; });
      }
      routeCache[key] = list;
    }
    return routeCache[key];
  }

  /* Nearest supported city to a lat/lng (haversine). Returns
     { city, state, km } or null for invalid input. */
  function haversineKm(lat1, lng1, lat2, lng2) {
    var rad = Math.PI / 180;
    var dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function nearestCity(lat, lng) {
    if (typeof lat !== "number" || typeof lng !== "number" ||
        !isFinite(lat) || !isFinite(lng) ||
        lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    var best = null;
    CITIES.forEach(function (c) {
      if (c.lat == null || c.lng == null) return;
      var km = haversineKm(lat, lng, c.lat, c.lng);
      if (!best || km < best.km) best = { city: c.name, state: c.state, km: Math.round(km * 10) / 10 };
    });
    return best;
  }

  function pointsFor(city, baseMins, kind) {
    var info = cityByName[city];
    var label = info && info.display ? info.display : city;
    var names;
    if (info && info.small) {
      names = kind === "boarding"
        ? [label + " Bus Stand (RTC)", label + " Main Road Pickup",
           label + " Bypass Point", (info.district || label) + " Road Junction Pickup"]
        : [label + " Bus Stand (RTC)", label + " Main Road Drop",
           label + " Bypass Drop Point", (info.district || label) + " Road Junction Drop"];
    } else {
      names = kind === "boarding"
        ? [label + " Central Bus Stand", label + " Railway Station Gate", label + " Bypass Highway Point", label + " City Centre Pickup"]
        : [label + " Central Bus Stand", label + " Railway Station Gate", label + " Bypass Drop Point", label + " City Centre Drop"];
    }
    return names.map(function (n, i) {
      return { name: n, time: fmtTime(baseMins + i * 20), landmark: i === 0 ? "Main terminal" : i === 1 ? "Near station entrance" : i === 2 ? "Highway service road" : "Near city centre" };
    });
  }

  /* Seat map: deterministic booked seats per bus+date */
  function seatMap(bus, dateStr) {
    var rnd = mulberry32(hashStr(bus.id + "|" + (dateStr || "")));
    var seats = [];
    if (bus.layout === "sleeper") {
      ["Lower", "Upper"].forEach(function (deck) {
        for (var i = 1; i <= 15; i++) {
          var id = (deck === "Lower" ? "L" : "U") + i;
          seats.push({ id: id, deck: deck, row: Math.ceil(i / 3), col: (i - 1) % 3,
            booked: rnd() < 0.34, ladies: i % 7 === 0,
            fare: bus.price + (deck === "Lower" ? 100 : 0) });
        }
      });
    } else {
      for (var r = 1; r <= 10; r++) {
        ["A", "B", "C", "D"].forEach(function (colLetter, ci) {
          var id = r + colLetter;
          seats.push({ id: id, deck: "Seater", row: r, col: ci,
            booked: rnd() < 0.36, ladies: r === 1 && ci < 2,
            fare: bus.price + (r <= 2 ? 50 : 0) });
        });
      }
    }
    return seats;
  }

  var OFFERS = [
    { code: "BUS360FIRST", title: "Flat ₹150 off", desc: "On your first BUS360 booking above ₹999", discount: 150, minFare: 999 },
    { code: "WEEKEND10", title: "10% off up to ₹200", desc: "Weekend getaways, all routes", discountPct: 10, maxDiscount: 200, minFare: 499 },
    { code: "STUDENT20", title: "Student saver ₹100 off", desc: "For students on bookings above ₹699", discount: 100, minFare: 699 },
    { code: "FAMILY4", title: "Family pack ₹300 off", desc: "Book 4 or more seats together", discount: 300, minFare: 1999, minSeats: 4 }
  ];

  var POPULAR_ROUTES = [
    ["Hyderabad","Bengaluru"],["Hyderabad","Chennai"],["Hyderabad","Vijayawada"],["Hyderabad","Mumbai"],
    ["Delhi","Jaipur"],["Mumbai","Pune"],["Bengaluru","Chennai"],["Chennai","Coimbatore"],
    ["Delhi","Lucknow"],["Kolkata","Bhubaneswar"]
  ];
  var POPULAR_DESTINATIONS = ["Hyderabad","Bengaluru","Chennai","Mumbai","Delhi","Jaipur","Goa","Vijayawada","Pune","Kolkata"]
    .map(function (n) { return n === "Goa" ? "Panaji" : n; });

  var FAQS = [
    ["How do I book a bus ticket on BUS360?", "Search your route and date, pick a bus, choose seats in the 3D/2D seat view, select boarding and dropping points, enter passenger details and complete the demo payment. You get a booking ID instantly."],
    ["Can I cancel my booking?", "Yes. Open My Bookings and tap Cancel. In this demo build the cancellation is instant and the seats are released."],
    ["Is the payment real?", "No. This is a demo payment flow built for the project — no real money moves and no card details are collected or stored. The backend payment module is structured for a Razorpay-style gateway when real keys are added."],
    ["Are the buses and prices live?", "No. BUS360 currently runs on realistic demo data (operators, routes, times, prices) so the full flow can be tested. It is not connected to live operator inventory."],
    ["What is a ladies seat?", "Seats marked in pink are reserved for women passengers, as on many Indian bus services."],
    ["How do I reach support?", "Use the Help & Support section, or write to support@bus360.example. For a real journey, always confirm with the operator."]
  ];

  window.BUS360_DATA = {
    cities: CITIES, operators: OPERATORS, categories: CATEGORIES, buses: BUSES,
    offers: OFFERS, popularRoutes: POPULAR_ROUTES,
    popularDestinations: POPULAR_DESTINATIONS, faqs: FAQS,
    pointsFor: pointsFor, seatMap: seatMap, fmtTime: fmtTime, hashStr: hashStr,
    busesForRoute: busesForRoute, distanceKm: distanceKm,
    searchPlaces: searchPlaces, findPlace: findPlace,
    nearestCity: nearestCity, haversineKm: haversineKm,
    govtOperators: GOVT, privateOperators: PRIVATE_OPERATORS,
    coverage: { cities: CITIES.length,
      routes: CITIES.length * (CITIES.length - 1),
      curatedBuses: BUSES.length,
      curatedRoutes: Object.keys(curatedKeys).length }
  };
})();
