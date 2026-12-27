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

  var OPERATORS = [
    "Orange Travels","VRL Travels","KPN Travels","SRS Travels","APSRTC","TSRTC",
    "IntrCity SmartBus","Zingbus","Neeta Tours","Kaveri Travels","Sharma Travels",
    "KSRTC","MSRTC","RSRTC","UPSRTC","Dolphin Travels","Parveen Travels","Sugama Tourist"
  ];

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
    for (var i = 0; i < count; i++) {
      var cat = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)];
      var op = OPERATORS[Math.floor(rnd() * OPERATORS.length)];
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
        nextDay: dep + durMin >= 1440,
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

  function pointsFor(city, baseMins, kind) {
    var names = kind === "boarding"
      ? [city + " Central Bus Stand", city + " Railway Station Gate", city + " Bypass Highway Point", city + " City Centre Pickup"]
      : [city + " Central Bus Stand", city + " Railway Station Gate", city + " Bypass Drop Point", city + " City Centre Drop"];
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
    pointsFor: pointsFor, seatMap: seatMap, fmtTime: fmtTime, hashStr: hashStr
  };
})();
