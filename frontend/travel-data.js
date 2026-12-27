/* BUS360 travel modules data: flights, trains, hotels, state govt buses.
   Deterministic DEMO data only — no live inventory, no real tickets. */
(function () {
  "use strict";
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
  function distKm(a, b) {
    var rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.max(80, Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))));
  }

  /* ---------- state government bus operators (every state/UT) ---------- */
  /* [operator, state, capital/hub city in BUS360 list, services] */
  var GOVT = [
    ["APSRTC","Andhra Pradesh","Vijayawada",["Garuda AC Sleeper","Indra AC Seater","Vennela AC Sleeper","Super Luxury","Express"]],
    ["TSRTC","Telangana","Hyderabad",["Garuda AC Sleeper","Rajdhani AC Seater","Super Luxury","Express","Palle Velugu"]],
    ["KSRTC","Karnataka","Bengaluru",["Airavat Club Class","Ambaari Dream Class","Rajahamsa","Karnataka Sarige"]],
    ["KSRTC (Kerala)","Kerala","Thiruvananthapuram",["Super Fast","Super Express","Venad","Swift Deluxe AC"]],
    ["MSRTC","Maharashtra","Mumbai",["Shivneri AC","Shivshahi AC","Hirkani","Lal Pari Ordinary"]],
    ["GSRTC","Gujarat","Ahmedabad",["Volvo AC","Gurjarnagari AC","Express","Ordinary"]],
    ["RSRTC","Rajasthan","Jaipur",["Volvo AC","Express","Ordinary"]],
    ["UPSRTC","Uttar Pradesh","Lucknow",["Janrath AC","Shatabdi AC","Ordinary"]],
    ["HRTC","Himachal Pradesh","Shimla",["Himsuta Volvo AC","AC Deluxe","Ordinary"]],
    ["PRTC (Punjab)","Punjab","Chandigarh",["PUNBUS AC","Ordinary"]],
    ["HSRTC","Haryana","Chandigarh",["Volvo AC","Ordinary"]],
    ["BSRTC","Bihar","Patna",["Volvo AC","Ordinary"]],
    ["WBTC","West Bengal","Kolkata",["Volvo AC","AC Seater","Ordinary"]],
    ["NBSTC","West Bengal","Siliguri",["Rocket AC","Ordinary"]],
    ["SBSTC","West Bengal","Durgapur",["AC Seater","Ordinary"]],
    ["OSRTC","Odisha","Bhubaneswar",["Rajdhani AC","Ordinary"]],
    ["ASTC","Assam","Guwahati",["Volvo AC","Ordinary"]],
    ["TNSTC","Tamil Nadu","Chennai",["AC Seater","Express","Ordinary"]],
    ["SETC","Tamil Nadu","Chennai",["AC Sleeper","Non-AC Sleeper","Ultra Deluxe"]],
    ["JKSRTC","Jammu and Kashmir","Srinagar",["Volvo AC","Ordinary"]],
    ["UTC","Uttarakhand","Dehradun",["Volvo AC","Ordinary"]],
    ["DTC","Delhi","Delhi",["AC Seater","Ordinary"]],
    ["MPSRTC","Madhya Pradesh","Bhopal",["AC Seater","Express"]],
    ["CGSRTC","Chhattisgarh","Raipur",["AC Seater","Express"]],
    ["JSRTC","Jharkhand","Ranchi",["Volvo AC","Ordinary"]],
    ["Kadamba KTC","Goa","Panaji",["AC Seater","Ordinary"]],
    ["PRTC (Puducherry)","Puducherry","Pondicherry",["AC Seater","Ordinary"]],
    ["MTC (Meghalaya)","Meghalaya","Shillong",["Ordinary"]],
    ["MST (Mizoram)","Mizoram","Aizawl",["Ordinary"]],
    ["NST (Nagaland)","Nagaland","Kohima",["Ordinary"]],
    ["APSTS","Arunachal Pradesh","Itanagar",["Ordinary"]],
    ["SNT (Sikkim)","Sikkim","Gangtok",["Ordinary"]],
    ["TRTC","Tripura","Agartala",["AC Seater","Ordinary"]],
    ["MSRTC (Manipur)","Manipur","Imphal",["Ordinary"]],
    ["STS (Andaman)","Andaman and Nicobar","Port Blair",["Ordinary"]],
    ["CTU","Chandigarh","Chandigarh",["AC Seater","Ordinary"]],
    ["Ladakh Transport","Ladakh","Leh",["Ordinary"]]
  ].map(function (g) {
    return { name: g[0], state: g[1], hub: g[2], services: g[3], govt: true };
  });
  var govtByState = {};
  GOVT.forEach(function (g) { (govtByState[g.state] = govtByState[g.state] || []).push(g); });

  /* ---------- flights ---------- */
  /* [city, code, airport name, lat, lng] */
  var AIRPORTS = [
    ["Hyderabad","HYD","Rajiv Gandhi Intl",17.240,78.429],["Bengaluru","BLR","Kempegowda Intl",13.198,77.706],
    ["Chennai","MAA","Chennai Intl",13.060,80.170],["Mumbai","BOM","Chhatrapati Shivaji Intl",19.090,72.866],
    ["Delhi","DEL","Indira Gandhi Intl",28.556,77.100],["Kolkata","CCU","Netaji Subhas Chandra Bose Intl",22.654,88.447],
    ["Pune","PNQ","Pune Airport",18.582,73.920],["Ahmedabad","AMD","Sardar Vallabhbhai Patel Intl",23.077,72.634],
    ["Kochi","COK","Cochin Intl",10.152,76.402],["Panaji","GOI","Goa Intl (Dabolim)",15.381,73.831],
    ["Jaipur","JAI","Jaipur Intl",26.824,75.812],["Lucknow","LKO","Chaudhary Charan Singh Intl",26.761,80.889],
    ["Patna","PAT","Jay Prakash Narayan Intl",25.591,85.088],["Guwahati","GAU","Lokpriya Gopinath Bordoloi Intl",26.106,91.586],
    ["Bhubaneswar","BBI","Biju Patnaik Intl",20.245,85.818],["Indore","IDR","Devi Ahilyabai Holkar Intl",22.722,75.801],
    ["Nagpur","NAG","Dr Babasaheb Ambedkar Intl",21.092,79.047],["Visakhapatnam","VTZ","Visakhapatnam Intl",17.721,83.225],
    ["Thiruvananthapuram","TRV","Trivandrum Intl",8.482,76.920],["Coimbatore","CJB","Coimbatore Intl",11.030,77.043],
    ["Chandigarh","IXC","Shaheed Bhagat Singh Intl",30.673,76.789],["Amritsar","ATQ","Sri Guru Ram Dass Jee Intl",31.709,74.797],
    ["Srinagar","SXR","Sheikh ul-Alam Intl",33.987,74.774],["Jammu","IXJ","Jammu Airport",32.689,74.837],
    ["Dehradun","DED","Jolly Grant Airport",30.190,78.180],["Siliguri","IXB","Bagdogra Intl",26.681,88.329],
    ["Vijayawada","VGA","Vijayawada Intl",16.530,80.797],["Tirupati","TIR","Tirupati Intl",13.632,79.543],
    ["Madurai","IXM","Madurai Airport",9.835,78.093],["Tiruchirappalli","TRZ","Trichy Intl",10.765,78.709],
    ["Kozhikode","CCJ","Calicut Intl",11.136,75.955],["Mangaluru","IXE","Mangaluru Intl",12.961,74.890],
    ["Hubballi","HBX","Hubballi Airport",15.361,75.085],["Surat","STV","Surat Intl",21.114,72.742],
    ["Vadodara","BDQ","Vadodara Airport",22.336,73.226],["Rajkot","RAJ","Rajkot Intl (Hirasar)",22.380,71.060],
    ["Udaipur","UDR","Maharana Pratap Airport",24.618,73.896],["Jodhpur","JDH","Jodhpur Airport",26.251,73.048],
    ["Bhopal","BHO","Raja Bhoj Intl",23.287,77.337],["Raipur","RPR","Swami Vivekananda Airport",21.180,81.739],
    ["Ranchi","IXR","Birsa Munda Airport",23.314,85.322],["Varanasi","VNS","Lal Bahadur Shastri Intl",25.452,82.859],
    ["Prayagraj","IXD","Prayagraj Airport",25.440,81.734],["Imphal","IMF","Imphal Intl",24.760,93.897],
    ["Agartala","IXA","Maharaja Bir Bikram Airport",23.887,91.240],["Aizawl","AJL","Lengpui Airport",23.834,92.620],
    ["Port Blair","IXZ","Veer Savarkar Intl",11.641,92.730],["Leh","IXL","Kushok Bakula Rimpochee Airport",34.136,77.546],
    ["Dibrugarh","DIB","Dibrugarh Airport",27.484,95.017],["Gorakhpur","GOP","Gorakhpur Airport",26.739,83.449]
  ].map(function (a) { return { city: a[0], code: a[1], name: a[2], lat: a[3], lng: a[4] }; });
  var AIRLINES = [
    { name: "IndiGo", code: "6E" }, { name: "Air India", code: "AI" },
    { name: "SpiceJet", code: "SG" }, { name: "Akasa Air", code: "QP" },
    { name: "Air India Express", code: "IX" }, { name: "Alliance Air", code: "9I" }
  ];
  var airportByCode = {};
  AIRPORTS.forEach(function (a) { airportByCode[a.code] = a; });

  function flightsForRoute(fromCode, toCode) {
    var a = airportByCode[fromCode], b = airportByCode[toCode];
    if (!a || !b || fromCode === toCode) return [];
    var km = distKm([a.lat, a.lng], [b.lat, b.lng]);
    var seed = hashStr(fromCode + ">" + toCode + "|flight");
    var rnd = mulberry32(seed);
    var count = 7, flights = [];
    var slots = [330, 420, 540, 720, 900, 1080, 1230];
    for (var i = 0; i < count; i++) {
      var al = AIRLINES[Math.floor(rnd() * AIRLINES.length)];
      var dep = slots[i] + Math.floor(rnd() * 50);
      var stops = km > 1600 && rnd() > 0.45 ? 1 : 0;
      var dur = Math.round(km / 720 * 60) + 35 + stops * (55 + Math.floor(rnd() * 50));
      var price = Math.max(1999, Math.round((km * 4.2 + 1700 + rnd() * 1400) / 10) * 10 - 1);
      flights.push({
        id: "FL" + seed.toString(36).toUpperCase() + "-" + (i + 1),
        type: "flight", airline: al.name, flightNo: al.code + " " + (100 + Math.floor(rnd() * 8800)),
        from: a.city, to: b.city, fromCode: fromCode, toCode: toCode,
        fromAirport: a.name, toAirport: b.name, km: km,
        departureMins: dep, departure: fmtTime(dep),
        arrivalMins: dep + dur, arrival: fmtTime(dep + dur),
        dayOffset: Math.floor((dep + dur) / 1440),
        durationMins: dur, duration: Math.floor(dur / 60) + "h " + (dur % 60) + "m",
        stops: stops, stopCity: stops ? ["Hyderabad","Delhi","Mumbai","Bengaluru"][Math.floor(rnd() * 4)] : null,
        price: price, baggage: "15 kg check-in · 7 kg cabin",
        refundable: rnd() > 0.4
      });
    }
    return flights.sort(function (x, y) { return x.departureMins - y.departureMins; });
  }
  function flightSeats(flight, dateStr) {
    var rnd = mulberry32(hashStr(flight.id + "|" + (dateStr || "")));
    var seats = [];
    for (var r = 1; r <= 30; r++) {
      ["A","B","C","D","E","F"].forEach(function (c) {
        seats.push({ id: r + c, row: r, col: c, booked: rnd() < 0.38,
          fare: flight.price + (r <= 5 ? 499 : c === "A" || c === "F" ? 299 : 0) });
      });
    }
    return seats;
  }

  /* ---------- trains ---------- */
  /* [station name, code, city, lat, lng] */
  var STATIONS = [
    ["Secunderabad Jn","SC","Hyderabad",17.434,78.501],["Hyderabad Deccan","HYB","Hyderabad",17.392,78.470],
    ["Vijayawada Jn","BZA","Vijayawada",16.518,80.620],["Visakhapatnam","VSKP","Visakhapatnam",17.723,83.297],
    ["Chennai Central","MAS","Chennai",13.082,80.275],["KSR Bengaluru","SBC","Bengaluru",12.978,77.569],
    ["New Delhi","NDLS","Delhi",28.643,77.219],["Mumbai CSMT","CSMT","Mumbai",18.940,72.835],
    ["Pune Jn","PUNE","Pune",18.528,73.874],["Howrah Jn","HWH","Kolkata",22.583,88.342],
    ["Bhubaneswar","BBS","Bhubaneswar",20.266,85.843],["Patna Jn","PNBE","Patna",25.602,85.137],
    ["Lucknow","LKO","Lucknow",26.832,80.916],["Kanpur Central","CNB","Kanpur",26.454,80.351],
    ["Agra Cantt","AGC","Agra",27.158,77.991],["Varanasi Jn","BSB","Varanasi",25.328,82.987],
    ["Prayagraj Jn","PRYJ","Prayagraj",25.447,81.825],["Jaipur Jn","JP","Jaipur",26.920,75.788],
    ["Ahmedabad Jn","ADI","Ahmedabad",23.025,72.601],["Surat","ST","Surat",21.205,72.840],
    ["Vadodara Jn","BRC","Vadodara",22.310,73.181],["Indore Jn","INDB","Indore",22.717,75.868],
    ["Bhopal Jn","BPL","Bhopal",23.267,77.413],["Nagpur Jn","NGP","Nagpur",21.152,79.088],
    ["Raipur Jn","R","Raipur",21.256,81.629],["Guwahati","GHY","Guwahati",26.182,91.751],
    ["New Jalpaiguri","NJP","Siliguri",26.685,88.442],["Ranchi Jn","RNC","Ranchi",23.354,85.335],
    ["Tatanagar Jn","TATA","Jamshedpur",22.768,86.203],["Coimbatore Jn","CBE","Coimbatore",10.997,76.967],
    ["Madurai Jn","MDU","Madurai",9.919,78.110],["Tiruchirappalli Jn","TPJ","Tiruchirappalli",10.794,78.685],
    ["Ernakulam Jn","ERS","Kochi",9.968,76.290],["Thiruvananthapuram Central","TVC","Thiruvananthapuram",8.487,76.952],
    ["Kozhikode","CLT","Kozhikode",11.247,75.781],["Mangaluru Central","MAQ","Mangaluru",12.869,74.843],
    ["Hubballi Jn","UBL","Hubballi",15.345,75.150],["Mysuru Jn","MYS","Mysuru",12.317,76.646],
    ["Chandigarh","CDG","Chandigarh",30.702,76.822],["Amritsar Jn","ASR","Amritsar",31.633,74.868],
    ["Ludhiana Jn","LDH","Ludhiana",30.913,75.857],["Dehradun","DDN","Dehradun",30.316,78.033],
    ["Haridwar Jn","HW","Haridwar",29.949,78.155],["Jammu Tawi","JAT","Jammu",32.705,74.880],
    ["Ajmer Jn","AII","Ajmer",26.456,74.637],["Jodhpur Jn","JU","Jodhpur",26.284,73.024],
    ["Udaipur City","UDZ","Udaipur",24.572,73.700],["Kota Jn","KOTA","Kota",25.223,75.865],
    ["Bikaner Jn","BKN","Bikaner",28.021,73.312],["Gwalior Jn","GWL","Gwalior",26.217,78.182],
    ["Jabalpur","JBP","Jabalpur",23.172,79.942],["Dibrugarh","DBRG","Dibrugarh",27.466,94.912],
    ["Agartala","AGTL","Agartala",23.800,91.261],["Gorakhpur Jn","GKP","Gorakhpur",26.759,83.382],
    ["Tirupati","TPTY","Tirupati",13.627,79.420],["Guntur Jn","GNT","Guntur",16.300,80.442],
    ["Warangal","WL","Warangal",17.973,79.607],["Madgaon Jn","MAO","Margao",15.283,73.986],
    ["Shimla","SML","Shimla",31.104,77.173],["Katihar Jn","KIR","Siliguri",25.548,87.572]
  ].map(function (s) { return { name: s[0], code: s[1], city: s[2], lat: s[3], lng: s[4] }; });
  var stationByCode = {};
  STATIONS.forEach(function (s) { stationByCode[s.code] = s; });
  var TRAIN_CLASSES = [
    { code: "SL", name: "Sleeper", rate: 0.55 }, { code: "3A", name: "AC 3 Tier", rate: 1.45 },
    { code: "2A", name: "AC 2 Tier", rate: 2.1 }, { code: "1A", name: "AC First Class", rate: 3.4 },
    { code: "CC", name: "AC Chair Car", rate: 1.1 }, { code: "EC", name: "Executive Chair Car", rate: 2.2 }
  ];
  var TRAIN_KINDS = ["Rajdhani Express","Shatabdi Express","Vande Bharat Express","Duronto Express",
    "Garib Rath","Humsafar Express","Jan Shatabdi","Superfast Express","Intercity Express","Express"];

  function trainsForRoute(fromCode, toCode) {
    var a = stationByCode[fromCode], b = stationByCode[toCode];
    if (!a || !b || fromCode === toCode) return [];
    var km = Math.round(distKm([a.lat, a.lng], [b.lat, b.lng]) * 1.18);
    var seed = hashStr(fromCode + ">" + toCode + "|train");
    var rnd = mulberry32(seed);
    var slots = [330, 450, 600, 780, 1020, 1230, 1350];
    var trains = [];
    for (var i = 0; i < 7; i++) {
      var kind = TRAIN_KINDS[Math.floor(rnd() * TRAIN_KINDS.length)];
      var dep = slots[i] + Math.floor(rnd() * 40);
      var speed = kind.indexOf("Vande") >= 0 || kind.indexOf("Shatabdi") >= 0 ? 78 :
        kind.indexOf("Rajdhani") >= 0 || kind.indexOf("Duronto") >= 0 ? 72 : 52 + rnd() * 14;
      var dur = Math.max(60, Math.round(km / speed * 60));
      var classes = TRAIN_CLASSES.filter(function (c) {
        if (km > 700 && (c.code === "CC" || c.code === "EC")) return rnd() > 0.6;
        if (km < 350 && c.code === "1A") return rnd() > 0.5;
        return true;
      }).map(function (c) {
        return { code: c.code, name: c.name,
          fare: Math.max(120, Math.round((km * c.rate + 60) / 5) * 5) };
      });
      trains.push({
        id: "TR" + seed.toString(36).toUpperCase() + "-" + (i + 1),
        type: "train", number: String(11000 + Math.floor(rnd() * 8900)),
        name: a.city + " – " + b.city + " " + kind, kind: kind,
        from: a.city, to: b.city, fromCode: fromCode, toCode: toCode,
        fromStation: a.name, toStation: b.name, km: km,
        departureMins: dep, departure: fmtTime(dep),
        arrivalMins: dep + dur, arrival: fmtTime(dep + dur),
        dayOffset: Math.floor((dep + dur) / 1440),
        durationMins: dur, duration: Math.floor(dur / 60) + "h " + (dur % 60) + "m",
        classes: classes, pantry: rnd() > 0.4,
        runsOn: ["Daily","Mon Wed Fri","Tue Thu Sat Sun","Daily","Mon Tue Thu Sat"][Math.floor(rnd() * 5)]
      });
    }
    return trains.sort(function (x, y) { return x.departureMins - y.departureMins; });
  }
  function trainAvailability(train, classCode, dateStr) {
    var rnd = mulberry32(hashStr(train.id + "|" + classCode + "|" + (dateStr || "")));
    var r = rnd();
    if (r < 0.55) return { status: "CNF", label: "Available " + (5 + Math.floor(rnd() * 90)) };
    if (r < 0.8) return { status: "RAC", label: "RAC " + (1 + Math.floor(rnd() * 40)) };
    return { status: "WL", label: "WL " + (1 + Math.floor(rnd() * 60)) };
  }

  /* ---------- hotels ---------- */
  var HOTEL_CITIES = ["Hyderabad","Bengaluru","Chennai","Mumbai","Delhi","Kolkata","Pune","Jaipur",
    "Ahmedabad","Kochi","Goa","Vijayawada","Visakhapatnam","Coimbatore","Madurai","Lucknow",
    "Indore","Bhopal","Nagpur","Surat","Vadodara","Guwahati","Bhubaneswar","Patna","Ranchi",
    "Chandigarh","Dehradun","Shimla","Manali","Udaipur","Jodhpur","Mysuru","Mangaluru",
    "Thiruvananthapuram","Tirupati","Varanasi","Agra","Amritsar","Srinagar","Gangtok","Shillong"]
    .map(function (n) { return n === "Goa" ? "Panaji" : n; });
  var HOTEL_NAMES = ["Grand","Residency","Palace","Suites","Inn","Regency","Plaza","Heights","Orchid","Lotus","Crown","Elite"];
  var HOTEL_AREAS = ["City Centre","MG Road","Station Road","Lake View","Old Town","Airport Road","Business District","Beach Road","Hill View","Market Road"];
  var HOTEL_AMENITIES = ["Free Wi-Fi","Breakfast","Swimming Pool","Gym","Restaurant","Room Service","Parking","Spa","AC","Power Backup","Laundry","Bar"];

  function hotelsForCity(city) {
    var seed = hashStr(city + "|hotel");
    var rnd = mulberry32(seed);
    var hotels = [];
    for (var i = 0; i < 10; i++) {
      var stars = 3 + Math.floor(rnd() * 3);
      var base = Math.round((900 + stars * 650 + rnd() * 2200) / 10) * 10;
      var name = "Hotel " + city + " " + HOTEL_NAMES[Math.floor(rnd() * HOTEL_NAMES.length)] +
        (i > 5 ? " " + (i - 4) : "");
      hotels.push({
        id: "HT" + seed.toString(36).toUpperCase() + "-" + (i + 1),
        type: "hotel", name: name, city: city,
        area: HOTEL_AREAS[Math.floor(rnd() * HOTEL_AREAS.length)],
        stars: stars, rating: Math.round((3.6 + rnd() * 1.3) * 10) / 10,
        ratingCount: 120 + Math.floor(rnd() * 5200),
        pricePerNight: base,
        amenities: HOTEL_AMENITIES.filter(function () { return rnd() > 0.45; }).slice(0, 7),
        rooms: [
          { type: "Deluxe Room", price: base, size: "280 sq.ft", bed: "Queen Bed", breakfast: rnd() > 0.5, refundable: true },
          { type: "Premium Room", price: Math.round(base * 1.45 / 10) * 10, size: "360 sq.ft", bed: "King Bed", breakfast: true, refundable: true },
          { type: "Executive Suite", price: Math.round(base * 2.3 / 10) * 10, size: "560 sq.ft", bed: "King Bed + Living", breakfast: true, refundable: rnd() > 0.4 }
        ],
        hue: Math.floor(rnd() * 40) + 14
      });
    }
    hotels.forEach(function (h, idx) {
      h.address = h.area + ", " + h.city;
      /* Demo property number only — toll-free style placeholder, not a real hotel. */
      h.phone = "1800 419 " + String(1000 + ((seed + idx * 137) % 9000));
      h.checkInTime = "12:00 PM"; h.checkOutTime = "11:00 AM";
      h.description = h.name + " is a " + h.stars + "-star stay in " + h.area + ", " + h.city +
        ", rated " + h.rating.toFixed(1) + " by " + h.ratingCount.toLocaleString("en-IN") +
        " guests (demo listing). Rooms come with " + h.amenities.slice(0, 3).join(", ").toLowerCase() +
        " and easy access to the main parts of " + h.city + ".";
      h.policies = ["Check-in " + h.checkInTime + " · Check-out " + h.checkOutTime,
        "Government ID required at check-in", "Children below 6 stay free with parents (demo)",
        "Free cancellation on refundable rooms (demo)", "Pets not allowed"];
      h.photos = ["Exterior", "Lobby", "Deluxe Room", "Restaurant", "Pool & Deck"];
    });
    return hotels.sort(function (a, b) { return b.rating - a.rating; });
  }


  /* ---------- metro ---------- */
  /* Operating Indian metro systems; main lines + key stations (demo data). */
  function L(name, color, stations) { return { name: name, color: color, stations: stations }; }
  var METROS = [
    { city: "Hyderabad", name: "Hyderabad Metro", lines: [
      L("Red Line","#D9534F",["Miyapur","JNTU College","KPHB Colony","Kukatpally","Balanagar","Moosapet","Bharat Nagar","Erragadda","ESI Hospital","SR Nagar","Ameerpet","Punjagutta","Irrum Manzil","Khairatabad","Lakdi-ka-pul","Assembly","Nampally","Gandhi Bhavan","Osmania Medical College","MG Bus Station","Malakpet","New Market","Musarambagh","Dilsukhnagar","Chaitanyapuri","Victoria Memorial","LB Nagar"]),
      L("Blue Line","#39845B",["Nagole","Uppal","Stadium","NGRI","Habsiguda","Tarnaka","Mettuguda","Secunderabad East","Parade Ground","Paradise","Rasoolpura","Prakash Nagar","Begumpet","Ameerpet","Madhura Nagar","Yusufguda","Jubilee Hills Check Post","Road No 5 Jubilee Hills","Yousufguda","Madhapur","Durgam Cheruvu","HITEC City","Raidurg"]),
      L("Green Line","#39845B",["JBS Parade Ground","Parade Ground","Secunderabad West","Gandhi Hospital","Musheerabad","RTC X Roads","Chikkadpally","Narayanguda","Sultan Bazaar","MG Bus Station"])
    ]},
    { city: "Delhi", name: "Delhi Metro", lines: [
      L("Red Line","#D9534F",["Rithala","Rohini West","Pitampura","Kohat Enclave","Netaji Subhash Place","Keshav Puram","Inderlok","Shastri Nagar","Pratap Nagar","Pul Bangash","Tis Hazari","Kashmere Gate","Shastri Park","Seelampur","Welcome","Shahdara","Dilshad Garden"]),
      L("Yellow Line","#D6A84B",["Samaypur Badli","Rohini Sector 18","Jahangirpuri","Adarsh Nagar","Azadpur","Model Town","GTB Nagar","Vishwavidyalaya","Vidhan Sabha","Civil Lines","Kashmere Gate","Chandni Chowk","Chawri Bazar","New Delhi","Rajiv Chowk","Patel Chowk","Central Secretariat","Udyog Bhawan","Lok Kalyan Marg","Jor Bagh","Dilli Haat INA","AIIMS","Green Park","Hauz Khas","Malviya Nagar","Saket","Qutab Minar","Chhatarpur","Sultanpur","Ghitorni","Arjan Garh","Guru Dronacharya","Sikanderpur","MG Road","IFFCO Chowk","Millennium City Centre Gurugram"]),
      L("Blue Line","#5B7C99",["Dwarka Sector 21","Dwarka Sector 8","Dwarka","Dwarka Mor","Nawada","Uttam Nagar West","Janakpuri West","Tilak Nagar","Subhash Nagar","Tagore Garden","Rajouri Garden","Ramesh Nagar","Moti Nagar","Kirti Nagar","Shadipur","Patel Nagar","Rajendra Place","Karol Bagh","Jhandewalan","RK Ashram Marg","Rajiv Chowk","Barakhamba Road","Mandi House","Supreme Court","Akshardham","Mayur Vihar Phase 1","New Ashok Nagar","Noida Sector 15","Noida Sector 16","Noida Sector 18","Botanical Garden","Golf Course","Noida Electronic City"]),
      L("Green Line","#39845B",["Inderlok","Ashok Park Main","Punjabi Bagh","Shivaji Park","Madipur","Paschim Vihar East","Paschim Vihar West","Peeragarhi","Udyog Nagar","Surajmal Stadium","Nangloi","Rajdhani Park","Mundka","Ghevra","Tikri Kalan","Bahadurgarh City","Brigadier Hoshiyar Singh"]),
      L("Violet Line","#8A6D8F",["Kashmere Gate","Lal Qila","Jama Masjid","Delhi Gate","ITO","Mandi House","Janpath","Central Secretariat","Khan Market","JLN Stadium","Jangpura","Lajpat Nagar","Moolchand","Kailash Colony","Nehru Place","Kalkaji Mandir","Govind Puri","Okhla NSIC","Harkesh Nagar Okhla","Jasola Apollo","Sarita Vihar","Mohan Estate","Tughlakabad","Badarpur Border","Sarai","NHPC Chowk","Mewla Maharajpur","Sector 28 Faridabad","Badkhal Mor","Old Faridabad","Neelam Chowk Ajronda","Bata Chowk","Escorts Mujesar","Raja Nahar Singh"]),
      L("Pink Line","#C97B84",["Majlis Park","Azadpur","Shalimar Bagh","Netaji Subhash Place","Shakurpur","Punjabi Bagh West","ESI Basai Darapur","Rajouri Garden","Mayapuri","Naraina Vihar","Delhi Cantt","Durgabai Deshmukh South Campus","Sir Vishweshwaraiah Moti Bagh","Bhikaji Cama Place","Sarojini Nagar","Dilli Haat INA","South Extension","Lajpat Nagar","Vinobapuri","Ashram","Sarai Kale Khan Nizamuddin","Mayur Vihar Phase 1","Mayur Vihar Pocket 1","Trilokpuri Sanjay Lake","East Vinod Nagar Mayur Vihar II","Mandawali West Vinod Nagar","IP Extension","Anand Vihar ISBT","Karkarduma","Karkarduma Court","Krishna Nagar","East Azad Nagar","Welcome","Jaffrabad","Maujpur Babarpur","Gokulpuri","Johri Enclave","Shiv Vihar"]),
      L("Magenta Line","#B0526B",["Janakpuri West","Dabri Mor Janakpuri South","Dashrathpuri","Palam","Sadar Bazar Cantonment","Terminal 1 IGI Airport","Shankar Vihar","Vasant Vihar","Munirka","RK Puram","IIT Delhi","Hauz Khas","Panchsheel Park","Chirag Delhi","Greater Kailash","Nehru Enclave","Kalkaji Mandir","Okhla NSIC","Sukhdev Vihar","Jamia Millia Islamia","Okhla Vihar","Jasola Vihar Shaheen Bagh","Kalindi Kunj","Okhla Bird Sanctuary","Botanical Garden"]),
      L("Airport Express","#E85D26",["New Delhi","Shivaji Stadium","Dhaula Kuan","Delhi Aerocity","IGI Airport","Dwarka Sector 21"])
    ]},
    { city: "Bengaluru", name: "Namma Metro", lines: [
      L("Purple Line","#8A6D8F",["Whitefield Kadugodi","Hopefarm Channasandra","Kadugodi Tree Park","Pattandur Agrahara","Sri Sathya Sai Hospital","Nallurhalli","Kundalahalli","Seetharamapalya","Hoodi","Garudacharapalya","Singayyanapalya","Krishnarajapura","Benniganahalli","Baiyappanahalli","Swami Vivekananda Road","Indiranagar","Halasuru","Trinity","MG Road","Cubbon Park","Vidhana Soudha","Sir M Visvesvaraya Central College","Nadaprabhu Kempegowda Majestic","Krantivira Sangolli Rayanna Railway Station","Magadi Road","Hosahalli","Vijayanagar","Attiguppe","Deepanjali Nagar","Mysuru Road","Pantharapalya Nayandahalli","Rajarajeshwari Nagar","Jnanabharathi","Pattanagere","Kengeri Bus Terminal","Kengeri","Challaghatta"]),
      L("Green Line","#39845B",["Madavara","Chikkabidarakallu","Manjunath Nagar","Nagasandra","Dasarahalli","Jalahalli","Peenya Industry","Peenya","Goraguntepalya","Yeshwanthpur","Sandal Soap Factory","Mahalakshmi","Rajajinagar","Mahakavi Kuvempu Road","Srirampura","Mantri Square Sampige Road","Nadaprabhu Kempegowda Majestic","Chickpete","Krishna Rajendra Market","National College","Lalbagh","South End Circle","Jayanagar","Rashtreeya Vidyalaya Road","Banashankari","Jaya Prakash Nagar","Yelachenahalli","Konanakunte Cross","Doddakallasandra","Vajarahalli","Thalaghattapura","Silk Institute"]),
      L("Yellow Line","#D6A84B",["Rashtreeya Vidyalaya Road","Ragigudda","Jayadeva Hospital","BTM Layout","Central Silk Board","Bommanahalli","Hongasandra","Kudlu Gate","Singasandra","Hosa Road","Beratena Agrahara","Electronic City","Konappana Agrahara","Huskur Road","Hebbagodi","Bommasandra"])
    ]},
    { city: "Chennai", name: "Chennai Metro", lines: [
      L("Blue Line","#5B7C99",["Wimco Nagar","Tiruvottriyur","Kaladipet","Tollgate","New Washermenpet","Tondiarpet","Sir Theagaraya College","Washermenpet","Mannadi","High Court","MGR Central","Government Estate","LIC","Thousand Lights","AG DMS","Teynampet","Nandanam","Saidapet","Little Mount","Guindy","Alandur","Nanganallur Road","Meenambakkam","Chennai Airport"]),
      L("Green Line","#39845B",["MGR Central","Egmore","Nehru Park","Kilpauk","Pachaiyappa College","Shenoy Nagar","Anna Nagar East","Anna Nagar Tower","Thirumangalam","Koyambedu","CMBT","Arumbakkam","Vadapalani","Ashok Nagar","Ekkattuthangal","Alandur","St Thomas Mount"])
    ]},
    { city: "Mumbai", name: "Mumbai Metro", lines: [
      L("Line 1","#5B7C99",["Versova","DN Nagar","Azad Nagar","Andheri","Western Express Highway","Chakala JB Nagar","Airport Road","Marol Naka","Saki Naka","Subhash Nagar","Asalpha","Jagruti Nagar","Ghatkopar"]),
      L("Line 2A","#D6A84B",["Dahisar East","Anand Nagar","Kandarpada","Mandapeshwar","Eksar","Borivali West","Pahadi Eksar","Kandivali West","Dahanukarwadi","Valnai Meeth Chowky","Malad West","Lower Malad","Bangur Nagar","Goregaon West","Oshiwara","Lower Oshiwara","Andheri West"]),
      L("Line 7","#D9534F",["Dahisar East","Ovaripada","Rashtriya Udyan","Devipada","Magathane","Poisar","Akurli","Kurur Village","Dindoshi","Aarey","Goregaon East","Jogeshwari East","Mogra","Gundavali"]),
      L("Aqua Line 3","#39845B",["Aarey JVLR","SEEPZ","MIDC Andheri","Marol Naka","Chhatrapati Shivaji Maharaj Intl Airport T2","Sahar Road","CSMI Airport T1","Santacruz","Vidyanagari","Bandra Kurla Complex","Dharavi","Shitaladevi","Dadar","Siddhivinayak","Worli","Acharya Atre Chowk","Science Museum","Mahalaxmi","Mumbai Central","Grant Road","Girgaon","Kalbadevi","CSMT","Hutatma Chowk","Churchgate","Vidhan Bhavan","Cuffe Parade"])
    ]},
    { city: "Kolkata", name: "Kolkata Metro", lines: [
      L("Blue Line","#5B7C99",["Dakshineswar","Baranagar","Noapara","Dum Dum","Belgachia","Shyambazar","Shobhabazar Sutanuti","Girish Park","Mahatma Gandhi Road","Central","Chandni Chowk","Esplanade","Park Street","Maidan","Rabindra Sadan","Netaji Bhavan","Jatin Das Park","Kalighat","Rabindra Sarobar","Mahanayak Uttam Kumar","Netaji","Masterda Surya Sen","Gitanjali","Kavi Nazrul","Shahid Khudiram","Kavi Subhash"]),
      L("Green Line","#39845B",["Howrah Maidan","Howrah","Mahakaran","Esplanade","Sealdah","Phoolbagan","Salt Lake Stadium","Bengal Chemical","City Center","Central Park","Karunamoyee","Salt Lake Sector V"]),
      L("Orange Line","#E85D26",["Kavi Subhash","Satyajit Ray","Jyotirindra Nandi","Kavi Sukanta","Hemanta Mukhopadhyay","VIP Bazar","Ritwik Ghatak","Barun Sengupta","Beleghata"]),
      L("Purple Line","#8A6D8F",["Joka","Thakurpukur","Sakher Bazar","Behala Chowrasta","Behala Bazar","Taratala","Majerhat"])
    ]},
    { city: "Pune", name: "Pune Metro", lines: [
      L("Purple Line","#8A6D8F",["PCMC Bhavan","Sant Tukaram Nagar","Nashik Phata","Kasarwadi","Phugewadi","Dapodi","Bopodi","Khadki","Range Hills","Shivaji Nagar","Civil Court","Mandai","Swargate"]),
      L("Aqua Line","#39845B",["Vanaz","Anand Nagar","Ideal Colony","Nal Stop","Garware College","Deccan Gymkhana","Chhatrapati Sambhaji Udyan","PMC Bhavan","Civil Court","Mangalwar Peth","Pune Railway Station","Ruby Hall Clinic","Bund Garden","Yerwada","Kalyani Nagar","Ramwadi"])
    ]},
    { city: "Ahmedabad", name: "Ahmedabad Metro", lines: [
      L("Blue Line","#5B7C99",["Vastral Gam","Nirant Cross Road","Vastral","Rabari Colony","Amraiwadi","Apparel Park","Kankaria East","Kalupur Railway Station","Gheekanta","Shahpur","Old High Court","Usmanpura","Vijay Nagar","Vadaj","Ranip","Sabarmati Railway Station","AEC","Sabarmati","Motera Stadium","Koteshwar Road","Vishwakarma College","Tapovan Circle","Narmada Canal","Koba Circle","Juna Koba","Koba Gam","GNLU","Raysan","Randesan","Dholakuva Circle","Infocity","Sachivalaya","Akshardham","Juna Sachivalaya","Sector 16","Sector 24","Mahatma Mandir"]),
      L("Red Line","#D9534F",["APMC","Jivraj Park","Rajiv Nagar","Shreyas","Paldi","Gandhigram","Old High Court","Usmanpura","Vijay Nagar","Vadaj","Ranip","Sabarmati Railway Station"])
    ]},
    { city: "Kochi", name: "Kochi Metro", lines: [
      L("Blue Line","#5B7C99",["Aluva","Pulinchodu","Companypady","Ambattukavu","Muttom","Kalamassery","Cochin University","Pathadipalam","Edapally","Changampuzha Park","Palarivattom","JLN Stadium","Kaloor","Town Hall","MG Road","Maharajas College","Ernakulam South","Kadavanthra","Elamkulam","Vyttila","Thaikkodam","Pettah","Vadakkekotta","SN Junction","Thrippunithura Terminal"])
    ]},
    { city: "Lucknow", name: "Lucknow Metro", lines: [
      L("Red Line","#D9534F",["Chaudhary Charan Singh Airport","Amausi","Transport Nagar","Krishna Nagar","Singar Nagar","Alambagh","Alambagh Bus Stand","Mawaiya","Durgapuri","Charbagh","Hussainganj","Sachivalaya","Hazratganj","KD Singh Babu Stadium","Lucknow University","IT College","Badshah Nagar","Lekhraj Market","Bhootnath Market","Indira Nagar","Munshi Pulia"])
    ]},
    { city: "Jaipur", name: "Jaipur Metro", lines: [
      L("Pink Line","#C97B84",["Mansarovar","New Aatish Market","Vivek Vihar","Shyam Nagar","Ram Nagar","Civil Lines","Railway Station","Sindhi Camp","Chandpole","Chhoti Chaupar","Badi Chaupar"])
    ]},
    { city: "Nagpur", name: "Nagpur Metro", lines: [
      L("Orange Line","#E85D26",["Automotive Square","Nari Road","Indora Square","Kadvi Chowk","Gaddi Godam Square","Kasturchand Park","Zero Mile Freedom Park","Sitabuldi","Congress Nagar","Rahate Colony","Ajni Square","Chhatrapati Square","Jaiprakash Nagar","Ujjwal Nagar","Airport","Airport South","New Airport","Khapri"]),
      L("Aqua Line","#39845B",["Prajapati Nagar","Vaishnodevi Square","Ambedkar Square","Telephone Exchange","Chitar Oli Chowk","Agrasen Square","Dosar Vaishya Square","Nagpur Railway Station","Sitabuldi","Jhansi Rani Square","Institute of Engineers","Shankar Nagar Square","LAD Square","Dharampeth College","Subhash Nagar","Rachana Ring Road Junction","Vasudev Nagar","Bansi Nagar","Hingna Mount View","Lokmanya Nagar"])
    ]},
    { city: "Indore", name: "Indore Metro", lines: [
      L("Yellow Line","#D6A84B",["Gandhi Nagar","Super Corridor 6","Super Corridor 5","Super Corridor 4","Super Corridor 3","Super Corridor 2","Super Corridor 1","Bhawarsala","MR 10 Road","ISBT","Chandragupta Square","Hira Nagar","Bapat Square","Meghdoot Garden","Vijay Nagar Square","Radisson Square","Patrakar Colony"])
    ]},
    { city: "Patna", name: "Patna Metro", lines: [
      L("Blue Line Priority Corridor","#5B7C99",["Patliputra Bus Terminal","Zero Mile","Bhootnath","Khemnichak","Malahi Pakri"])
    ]},
    { city: "Gurugram", name: "Rapid Metro Gurugram", lines: [
      L("Rapid Metro","#E85D26",["Sector 55-56","Sector 54 Chowk","Sector 53-54","Sector 42-43","Phase 1","Sikanderpur","Phase 2","Belvedere Towers","Cyber City","Moulsari Avenue","Phase 3"])
    ]},
    { city: "Noida", name: "Noida Metro Aqua Line", lines: [
      L("Aqua Line","#39845B",["Noida Sector 51","Noida Sector 50","Noida Sector 76","Noida Sector 101","Noida Sector 81","NSEZ","Noida Sector 83","Noida Sector 137","Noida Sector 142","Noida Sector 143","Noida Sector 144","Noida Sector 145","Noida Sector 146","Noida Sector 147","Noida Sector 148","Knowledge Park II","Pari Chowk","Alpha 1","Delta 1","GNIDA Office","Depot Station"])
    ]},
    { city: "Kanpur", name: "Kanpur Metro", lines: [
      L("Orange Line","#E85D26",["IIT Kanpur","Kalyanpur","SPM Hospital","Vishwavidyalaya","Gurudev Chauraha","Geeta Nagar","Rawatpur","LLR Hospital","Moti Jheel","Chunniganj","Naveen Market","Bada Chauraha","Nayaganj","Kanpur Central"])
    ]},
    { city: "Agra", name: "Agra Metro", lines: [
      L("Yellow Line","#D6A84B",["Taj East Gate","Shaheed Captain Shubham Gupta","Fatehabad Road","Taj Mahal","Agra Fort","Mankameshwar Temple"])
    ]},
    { city: "Bhopal", name: "Bhopal Metro", lines: [
      L("Orange Line Priority","#E85D26",["Subhash Nagar","Kendriya Vidyalaya","Board Office","MP Nagar","Rani Kamalapati","DRM Office","Alkapuri","AIIMS"])
    ]}
  ];

  function metroRoute(system, fromStation, toStation) {
    if (!system || fromStation === toStation) return null;
    /* BFS over station graph; edges carry line name for interchange detection */
    var adj = {};
    system.lines.forEach(function (line) {
      line.stations.forEach(function (st, i) {
        adj[st] = adj[st] || [];
        if (i > 0) adj[st].push({ to: line.stations[i - 1], line: line.name });
        if (i < line.stations.length - 1) adj[st].push({ to: line.stations[i + 1], line: line.name });
      });
    });
    if (!adj[fromStation] || !adj[toStation]) return null;
    var prev = {}; prev[fromStation] = null;
    var queue = [fromStation];
    while (queue.length) {
      var cur = queue.shift();
      if (cur === toStation) break;
      adj[cur].forEach(function (e) {
        if (!(e.to in prev)) { prev[e.to] = { from: cur, line: e.line }; queue.push(e.to); }
      });
    }
    if (!(toStation in prev)) return null;
    var path = [], linesUsed = [], node = toStation;
    while (node) {
      path.unshift(node);
      if (prev[node]) linesUsed.unshift(prev[node].line);
      node = prev[node] ? prev[node].from : null;
    }
    var interchanges = [];
    for (var i = 1; i < linesUsed.length; i++) {
      if (linesUsed[i] !== linesUsed[i - 1]) interchanges.push(path[i]);
    }
    var stops = path.length - 1;
    var fare = stops <= 2 ? 10 : stops <= 5 ? 20 : stops <= 12 ? 30 : stops <= 18 ? 40 : stops <= 24 ? 50 : 60;
    return { path: path, stops: stops, interchanges: interchanges,
      linesUsed: linesUsed.filter(function (v, i, a) { return a.indexOf(v) === i; }),
      fare: fare, travelMins: Math.round(stops * 2.4 + interchanges.length * 5 + 2) };
  }

  window.BUS360_TRAVEL = {
    govtOperators: GOVT, govtByState: govtByState,
    airports: AIRPORTS, airlines: AIRLINES, flightsForRoute: flightsForRoute, flightSeats: flightSeats,
    stations: STATIONS, trainClasses: TRAIN_CLASSES, trainsForRoute: trainsForRoute,
    trainAvailability: trainAvailability,
    hotelCities: HOTEL_CITIES, hotelsForCity: hotelsForCity,
    metros: METROS, metroRoute: metroRoute,
    fmtTime: fmtTime, hashStr: hashStr
  };
})();
