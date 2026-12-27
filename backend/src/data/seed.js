// BUS360 seed data — DEMO DATA ONLY.
// Cities/operators/routes below are illustrative sample data for development
// and portfolio demos. Prices, timings, ratings and availability are NOT real
// and must not be presented as live inventory. Buses are generated
// deterministically (seeded PRNG) so every fresh install seeds identically.

const CITIES = [
  // [name, state, code, aliases?]
  ['Hyderabad', 'Telangana', 'HYD'], ['Warangal', 'Telangana', 'WGL'],
  ['Karimnagar', 'Telangana', 'KRM'], ['Nizamabad', 'Telangana', 'NZB'],
  ['Khammam', 'Telangana', 'KMM'], ['Mancherial', 'Telangana', 'MCI'],
  ['Vijayawada', 'Andhra Pradesh', 'VJA'], ['Visakhapatnam', 'Andhra Pradesh', 'VSKP', ['Vizag']],
  ['Guntur', 'Andhra Pradesh', 'GNT'], ['Tirupati', 'Andhra Pradesh', 'TPT'],
  ['Nellore', 'Andhra Pradesh', 'NLR'], ['Kurnool', 'Andhra Pradesh', 'KNL'],
  ['Rajahmundry', 'Andhra Pradesh', 'RJY'], ['Kakinada', 'Andhra Pradesh', 'KKD'],
  ['Anantapur', 'Andhra Pradesh', 'ATP'], ['Kadapa', 'Andhra Pradesh', 'CDP'],
  ['Bengaluru', 'Karnataka', 'BLR', ['Bangalore']], ['Mysuru', 'Karnataka', 'MYS', ['Mysore']],
  ['Mangaluru', 'Karnataka', 'MLR', ['Mangalore']], ['Hubballi', 'Karnataka', 'HBX', ['Hubli']],
  ['Belagavi', 'Karnataka', 'BGM', ['Belgaum']], ['Kalaburagi', 'Karnataka', 'KLB', ['Gulbarga']],
  ['Chennai', 'Tamil Nadu', 'MAA'], ['Coimbatore', 'Tamil Nadu', 'CBE'],
  ['Madurai', 'Tamil Nadu', 'MDU'], ['Tiruchirappalli', 'Tamil Nadu', 'TRZ', ['Trichy']],
  ['Salem', 'Tamil Nadu', 'SLM'], ['Vellore', 'Tamil Nadu', 'VLR'],
  ['Puducherry', 'Puducherry', 'PDY', ['Pondicherry']],
  ['Kochi', 'Kerala', 'COK', ['Cochin']], ['Thiruvananthapuram', 'Kerala', 'TVM', ['Trivandrum']],
  ['Kozhikode', 'Kerala', 'CCJ', ['Calicut']], ['Thrissur', 'Kerala', 'TCR'],
  ['Mumbai', 'Maharashtra', 'BOM', ['Bombay']], ['Pune', 'Maharashtra', 'PNQ'],
  ['Nagpur', 'Maharashtra', 'NAG'], ['Nashik', 'Maharashtra', 'NSK'],
  ['Aurangabad', 'Maharashtra', 'IXU', ['Chhatrapati Sambhajinagar']], ['Kolhapur', 'Maharashtra', 'KOP'],
  ['Solapur', 'Maharashtra', 'SSE'], ['Goa', 'Goa', 'GOI', ['Panaji', 'Panjim']],
  ['Ahmedabad', 'Gujarat', 'AMD'], ['Surat', 'Gujarat', 'STV'],
  ['Vadodara', 'Gujarat', 'BDQ', ['Baroda']], ['Rajkot', 'Gujarat', 'RAJ'],
  ['Delhi', 'Delhi', 'DEL', ['New Delhi']], ['Jaipur', 'Rajasthan', 'JAI'],
  ['Udaipur', 'Rajasthan', 'UDR'], ['Jodhpur', 'Rajasthan', 'JDH'],
  ['Kota', 'Rajasthan', 'KTU'], ['Lucknow', 'Uttar Pradesh', 'LKO'],
  ['Varanasi', 'Uttar Pradesh', 'VNS', ['Banaras', 'Kashi']], ['Kanpur', 'Uttar Pradesh', 'KNU'],
  ['Agra', 'Uttar Pradesh', 'AGR'], ['Prayagraj', 'Uttar Pradesh', 'PRYJ', ['Allahabad']],
  ['Gorakhpur', 'Uttar Pradesh', 'GKP'], ['Noida', 'Uttar Pradesh', 'NOI'],
  ['Dehradun', 'Uttarakhand', 'DED'], ['Haridwar', 'Uttarakhand', 'HW'],
  ['Chandigarh', 'Chandigarh', 'IXC'], ['Ludhiana', 'Punjab', 'LDH'],
  ['Amritsar', 'Punjab', 'ATQ'], ['Shimla', 'Himachal Pradesh', 'SLV'],
  ['Jammu', 'Jammu and Kashmir', 'IXJ'], ['Srinagar', 'Jammu and Kashmir', 'SXR'],
  ['Indore', 'Madhya Pradesh', 'IDR'], ['Bhopal', 'Madhya Pradesh', 'BHO'],
  ['Jabalpur', 'Madhya Pradesh', 'JBP'], ['Gwalior', 'Madhya Pradesh', 'GWL'],
  ['Raipur', 'Chhattisgarh', 'RPR'], ['Kolkata', 'West Bengal', 'CCU', ['Calcutta']],
  ['Siliguri', 'West Bengal', 'SLG'], ['Durgapur', 'West Bengal', 'DGP'],
  ['Bhubaneswar', 'Odisha', 'BBI'], ['Cuttack', 'Odisha', 'CTC'],
  ['Puri', 'Odisha', 'PURI'], ['Patna', 'Bihar', 'PAT'],
  ['Gaya', 'Bihar', 'GAY'], ['Ranchi', 'Jharkhand', 'IXR'],
  ['Jamshedpur', 'Jharkhand', 'IXW'], ['Guwahati', 'Assam', 'GAU'],
  ['Shillong', 'Meghalaya', 'SHL'], ['Agartala', 'Tripura', 'IXA'],
  ['Imphal', 'Manipur', 'IMF'], ['Aizawl', 'Mizoram', 'AJL'],
  ['Kohima', 'Nagaland', 'KOH'], ['Itanagar', 'Arunachal Pradesh', 'ITN'],
  ['Gangtok', 'Sikkim', 'GTK'],
  // Cities added for full frontend parity (appended; existing ids unchanged).
  ['Secunderabad', 'Telangana', 'SC'], ['Pondicherry', 'Puducherry', 'PDY2', ['Puducherry']],
  ['Margao', 'Goa', 'MAO'], ['Port Blair', 'Andaman and Nicobar', 'IXZ'],
  ['Ajmer', 'Rajasthan', 'AII'], ['Bikaner', 'Rajasthan', 'BKB'],
  ['Gandhinagar', 'Gujarat', 'GNC'], ['Asansol', 'West Bengal', 'ASN'],
  ['Rourkela', 'Odisha', 'ROU'], ['Muzaffarpur', 'Bihar', 'MFP'],
  ['Dhanbad', 'Jharkhand', 'DHN'], ['Bhilai', 'Chhattisgarh', 'BIA'],
  ['Dibrugarh', 'Assam', 'DIB'], ['Silchar', 'Assam', 'SCL'],
  ['Jalandhar', 'Punjab', 'JUC'], ['Patiala', 'Punjab', 'PTA'],
  ['Manali', 'Himachal Pradesh', 'MNL'], ['Dharamshala', 'Himachal Pradesh', 'DHM'],
  ['Leh', 'Ladakh', 'IXL'], ['Meerut', 'Uttar Pradesh', 'MRT'],
  ['Ghaziabad', 'Uttar Pradesh', 'GZB'], ['Gurugram', 'Haryana', 'GGN', ['Gurgaon']],
].map(([name, state, code, aliases = []], i) => ({ id: `city-${i + 1}`, name, state, code, aliases }));

const OPERATORS = [
  // state = home state for state-run RTCs (only seeded on routes touching it)
  { name: 'Orange Travels', type: 'private' }, { name: 'VRL Travels', type: 'private' },
  { name: 'KPN Travels', type: 'private' }, { name: 'SRS Travels', type: 'private' },
  { name: 'APSRTC', type: 'state', state: 'Andhra Pradesh' },
  { name: 'TSRTC', type: 'state', state: 'Telangana' },
  { name: 'IntrCity SmartBus', type: 'private' }, { name: 'Zingbus', type: 'private' },
  { name: 'Neeta Travels', type: 'private' }, { name: 'Kaveri Travels', type: 'private' },
  { name: 'Sharma Travels', type: 'private' }, { name: 'KSRTC', type: 'state', state: 'Karnataka' },
  { name: 'MSRTC', type: 'state', state: 'Maharashtra' },
  { name: 'GreenLine Travels', type: 'private' }, { name: 'Royal Cruiser', type: 'private' },
].map((o, i) => ({ id: `op-${i + 1}`, rating: Math.round((3.8 + ((i * 37) % 11) / 10) * 10) / 10, demo: true, ...o }));

// Every state/UT government RTC (shared list with the frontend).
const TRAVEL = require('./travel');
TRAVEL.govtOperators.forEach((g, i) => {
  if (!OPERATORS.some((o) => o.name === g.name)) {
    OPERATORS.push({ id: `op-govt-${i + 1}`, name: g.name, type: 'state', state: g.state,
      rating: 4.0, demo: true });
  }
});

const OFFERS = [
  { id: 'offer-1', code: 'BUS360FIRST', title: 'Flat ₹150 off on first booking', discountType: 'flat', discountValue: 150, minAmount: 499, description: 'Demo offer for first-time BUS360 users.' },
  { id: 'offer-2', code: 'WEEKEND20', title: '20% off weekend travel', discountType: 'percent', discountValue: 20, minAmount: 799, description: 'Demo offer, capped at ₹300.' },
  { id: 'offer-3', code: 'STUDENT10', title: '10% student discount', discountType: 'percent', discountValue: 10, minAmount: 299, description: 'Demo student offer with valid ID at boarding.' },
  { id: 'offer-4', code: 'SLEEPER100', title: '₹100 off AC Sleeper buses', discountType: 'flat', discountValue: 100, minAmount: 999, description: 'Demo offer on AC Sleeper category.' },
  { id: 'offer-5', code: 'GROUP5', title: 'Extra 5% off on 4+ seats', discountType: 'percent', discountValue: 5, minAmount: 1499, description: 'Demo group travel offer.' },
  { id: 'offer-6', code: 'UPI50', title: '₹50 cashback on UPI payment', discountType: 'flat', discountValue: 50, minAmount: 399, description: 'Demo UPI cashback offer.' },
].map((o) => ({ ...o, active: true, demo: true }));

// [from, to, approxDurationHours, basePriceINR] — demo approximations.
const ROUTES = [
  ['Hyderabad', 'Bengaluru', 10, 999], ['Hyderabad', 'Chennai', 12, 1099],
  ['Hyderabad', 'Vijayawada', 5.5, 549], ['Hyderabad', 'Mumbai', 14, 1399],
  ['Hyderabad', 'Varanasi', 18, 1499], ['Hyderabad', 'Pune', 12, 1199],
  ['Hyderabad', 'Visakhapatnam', 11, 1049], ['Hyderabad', 'Tirupati', 11, 999],
  ['Hyderabad', 'Goa', 13, 1299], ['Hyderabad', 'Nagpur', 9, 899],
  ['Hyderabad', 'Warangal', 3, 299], ['Bengaluru', 'Hyderabad', 10, 999],
  ['Bengaluru', 'Chennai', 6.5, 649], ['Bengaluru', 'Goa', 11, 1149],
  ['Bengaluru', 'Mumbai', 16, 1599], ['Bengaluru', 'Kochi', 10, 999],
  ['Bengaluru', 'Mysuru', 3.5, 349], ['Bengaluru', 'Coimbatore', 7, 699],
  ['Bengaluru', 'Vijayawada', 11, 1049], ['Chennai', 'Coimbatore', 8.5, 799],
  ['Chennai', 'Bengaluru', 6.5, 649], ['Chennai', 'Hyderabad', 12, 1099],
  ['Chennai', 'Madurai', 7.5, 749], ['Chennai', 'Puducherry', 3.5, 349],
  ['Chennai', 'Tirupati', 4, 399], ['Vijayawada', 'Hyderabad', 5.5, 549],
  ['Vijayawada', 'Visakhapatnam', 6, 599], ['Vijayawada', 'Chennai', 7, 699],
  ['Vijayawada', 'Bengaluru', 11, 1049], ['Delhi', 'Jaipur', 5.5, 549],
  ['Delhi', 'Lucknow', 8, 799], ['Delhi', 'Agra', 4, 399],
  ['Delhi', 'Chandigarh', 5, 499], ['Delhi', 'Dehradun', 6, 599],
  ['Delhi', 'Varanasi', 13, 1249], ['Delhi', 'Amritsar', 9, 899],
  ['Mumbai', 'Pune', 3.5, 399], ['Mumbai', 'Goa', 11, 1099],
  ['Mumbai', 'Ahmedabad', 9, 899], ['Mumbai', 'Nashik', 4, 449],
  ['Mumbai', 'Hyderabad', 14, 1399], ['Pune', 'Goa', 9, 949],
  ['Pune', 'Bengaluru', 14, 1399], ['Ahmedabad', 'Surat', 4.5, 449],
  ['Ahmedabad', 'Mumbai', 9, 899], ['Jaipur', 'Udaipur', 6, 599],
  ['Jaipur', 'Delhi', 5.5, 549], ['Lucknow', 'Varanasi', 5, 499],
  ['Varanasi', 'Lucknow', 5, 499], ['Varanasi', 'Patna', 6, 599],
  ['Kolkata', 'Bhubaneswar', 7.5, 749], ['Kolkata', 'Siliguri', 11, 1049],
  ['Kolkata', 'Patna', 12, 1149], ['Bhubaneswar', 'Visakhapatnam', 7, 699],
  ['Indore', 'Bhopal', 4, 399], ['Indore', 'Mumbai', 10, 999],
  ['Kochi', 'Thiruvananthapuram', 5, 499], ['Kochi', 'Bengaluru', 10, 999],
  ['Chandigarh', 'Shimla', 4, 449], ['Chandigarh', 'Delhi', 5, 499],
  ['Guwahati', 'Shillong', 3.5, 399], ['Patna', 'Ranchi', 7, 699],
  ['Nagpur', 'Pune', 12, 1149], ['Surat', 'Mumbai', 5, 549],
];

const CATEGORIES = [
  { category: 'AC Sleeper', ac: true, layout: '2+1 sleeper', seats: 30, priceMul: 1.35, amenities: ['AC', 'Blanket', 'Charging Point', 'Reading Light', 'Water Bottle'] },
  { category: 'Non-AC Sleeper', ac: false, layout: '2+1 sleeper', seats: 30, priceMul: 0.95, amenities: ['Blanket', 'Charging Point', 'Reading Light'] },
  { category: 'AC Seater', ac: true, layout: '2+2 seater', seats: 40, priceMul: 1.0, amenities: ['AC', 'Charging Point', 'Pushback Seats', 'Water Bottle'] },
  { category: 'Non-AC Seater', ac: false, layout: '2+2 seater', seats: 44, priceMul: 0.7, amenities: ['Pushback Seats'] },
  { category: 'Volvo AC Semi-Sleeper', ac: true, layout: '2+2 semi-sleeper', seats: 36, priceMul: 1.2, amenities: ['AC', 'Charging Point', 'Pushback Seats', 'Live Tracking', 'Water Bottle', 'WiFi'] },
];
const EXTRA_AMENITIES = ['Live Tracking', 'WiFi', 'Snacks', 'Emergency Contact', 'GPS', 'CCTV'];

// mulberry32: small deterministic PRNG so seed data is stable across installs.
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cityByName = new Map(CITIES.map((c) => [c.name, c]));
const fmtTime = (mins) => `${String(Math.floor(((mins % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((mins % 60) + 60) % 60).padStart(2, '0')}`;

function points(city, baseMins, offsets, kind) {
  const spots = kind === 'boarding'
    ? [`${city} Central Bus Stand`, `${city} Railway Station Road`, `${city} Bypass Highway Point`]
    : [`${city} Bypass Highway Point`, `${city} Railway Station Road`, `${city} Central Bus Stand`];
  return spots.map((name, i) => ({ name, time: fmtTime(baseMins + offsets[i]) }));
}

function generateBuses() {
  const buses = [];
  let n = 0;
  ROUTES.forEach(([from, to, hours, basePrice], ri) => {
    const rand = prng(360000 + ri * 7919);
    const fromCity = cityByName.get(from);
    const toCity = cityByName.get(to);
    const eligible = OPERATORS.filter((o) => o.type === 'private' || o.state === fromCity.state || o.state === toCity.state);
    const variants = 5; // one per category, rotated by route
    for (let v = 0; v < variants; v++) {
      const cat = CATEGORIES[(ri + v) % CATEGORIES.length];
      const op = eligible[Math.floor(rand() * eligible.length)];
      // Spread departures across the day; overnight routes skew to evening.
      const depMins = Math.floor((5 + rand() * 18) * 60 / 15) * 15;
      const durationMinutes = Math.round(hours * 60 * (0.92 + rand() * 0.16));
      const arrMins = depMins + durationMinutes;
      const price = Math.max(149, Math.round((basePrice * cat.priceMul * (0.9 + rand() * 0.25)) / 10) * 10 - 1);
      const amenities = [...cat.amenities];
      EXTRA_AMENITIES.forEach((a) => { if (rand() > 0.72 && !amenities.includes(a)) amenities.push(a); });
      n += 1;
      buses.push({
        id: `bus-${n}`,
        operatorId: op.id,
        operator: op.name,
        from, to,
        fromCode: fromCity.code, toCode: toCity.code,
        category: cat.category,
        busType: cat.category, // legacy field name kept for compatibility
        ac: cat.ac,
        departureTime: fmtTime(depMins),
        arrivalTime: fmtTime(arrMins),
        arrivalDayOffset: Math.floor(arrMins / 1440),
        durationMinutes,
        durationHours: Math.round((durationMinutes / 60) * 10) / 10,
        price,
        rating: Math.round((3.6 + rand() * 1.3) * 10) / 10,
        ratingsCount: 40 + Math.floor(rand() * 2400),
        totalSeats: cat.seats,
        seatLayout: cat.layout,
        amenities,
        boardingPoints: points(from, depMins, [0, 20, 40], 'boarding'),
        droppingPoints: points(to, arrMins, [-40, -20, 0], 'dropping'),
        demo: true,
      });
    }
  });
  return buses;
}


// Approximate coordinates (lat, lng) for distance estimation on generated routes.
const COORDS = {
  Hyderabad:[17.385,78.487],Secunderabad:[17.439,78.498],Warangal:[17.968,79.594],Nizamabad:[18.672,78.094],Karimnagar:[18.439,79.128],Khammam:[17.247,80.151],Mancherial:[18.872,79.457],
  Vijayawada:[16.506,80.648],Visakhapatnam:[17.686,83.218],Guntur:[16.307,80.436],Tirupati:[13.629,79.419],Nellore:[14.442,79.987],Kurnool:[15.828,78.037],Rajahmundry:[17.005,81.778],Kakinada:[16.989,82.247],Anantapur:[14.681,77.600],Kadapa:[14.467,78.825],
  Bengaluru:[12.972,77.595],Mysuru:[12.296,76.639],Hubballi:[15.364,75.124],Mangaluru:[12.914,74.856],Belagavi:[15.850,74.497],Kalaburagi:[17.329,76.834],
  Chennai:[13.083,80.270],Coimbatore:[11.017,76.956],Madurai:[9.925,78.120],Tiruchirappalli:[10.790,78.704],Salem:[11.664,78.146],Vellore:[12.917,79.132],Puducherry:[11.941,79.808],Pondicherry:[11.941,79.808],
  Kochi:[9.932,76.267],Thiruvananthapuram:[8.524,76.937],Kozhikode:[11.258,75.780],Thrissur:[10.528,76.214],
  Mumbai:[19.076,72.878],Pune:[18.520,73.857],Nagpur:[21.146,79.088],Nashik:[19.998,73.790],Aurangabad:[19.876,75.343],Kolhapur:[16.705,74.243],Solapur:[17.660,75.906],Goa:[15.491,73.827],Panaji:[15.491,73.827],Margao:[15.283,73.986],
  Delhi:[28.614,77.209],Gurugram:[28.459,77.027],Noida:[28.535,77.391],Lucknow:[26.847,80.947],Kanpur:[26.449,80.332],Agra:[27.177,78.008],Varanasi:[25.318,82.974],Prayagraj:[25.435,81.846],Meerut:[28.984,77.706],Ghaziabad:[28.669,77.453],Gorakhpur:[26.760,83.374],
  Jaipur:[26.912,75.787],Jodhpur:[26.239,73.024],Udaipur:[24.585,73.712],Kota:[25.213,75.865],Ajmer:[26.450,74.639],Bikaner:[28.022,73.312],
  Ahmedabad:[23.023,72.571],Surat:[21.170,72.831],Vadodara:[22.307,73.181],Rajkot:[22.303,70.802],Gandhinagar:[23.223,72.650],
  Indore:[22.720,75.857],Bhopal:[23.260,77.413],Jabalpur:[23.181,79.987],Gwalior:[26.218,78.182],
  Kolkata:[22.573,88.364],Siliguri:[26.727,88.395],Durgapur:[23.520,87.312],Asansol:[23.674,86.952],
  Bhubaneswar:[20.296,85.825],Cuttack:[20.462,85.883],Rourkela:[22.260,84.853],Puri:[19.814,85.832],
  Patna:[25.594,85.137],Gaya:[24.796,85.000],Muzaffarpur:[26.121,85.364],
  Ranchi:[23.344,85.309],Jamshedpur:[22.805,86.203],Dhanbad:[23.795,86.430],
  Raipur:[21.251,81.630],Bhilai:[21.193,81.351],
  Guwahati:[26.144,91.736],Dibrugarh:[27.472,94.912],Silchar:[24.833,92.778],
  Shillong:[25.579,91.893],Imphal:[24.817,93.937],Agartala:[23.831,91.286],Aizawl:[23.727,92.718],Kohima:[25.675,94.108],Itanagar:[27.084,93.605],Gangtok:[27.331,88.613],
  Chandigarh:[30.734,76.779],Ludhiana:[30.901,75.857],Amritsar:[31.634,74.873],Jalandhar:[31.326,75.576],Patiala:[30.339,76.387],
  Dehradun:[30.316,78.032],Haridwar:[29.946,78.164],Shimla:[31.105,77.173],Manali:[32.240,77.189],Dharamshala:[32.220,76.320],
  Jammu:[32.726,74.857],Srinagar:[34.084,74.797],Leh:[34.152,77.577],
  'Port Blair':[11.624,92.727],
};
CITIES.forEach((c) => { const xy = COORDS[c.name]; if (xy) { c.lat = xy[0]; c.lng = xy[1]; } });

// Small towns & villages (places.js): district/mandal towns across India
// so routes like Hyderabad -> Utnoor resolve and generate buses.
(function expandPlaces() {
  const { GROUPS, COORDS: OVERRIDES } = require('./places');
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNameState = new Map(); const nameCount = new Map();
  CITIES.forEach((c) => {
    c.district = c.district || ''; c.display = c.name;
    byNameState.set(`${norm(c.name)}|${norm(c.state)}`, c);
    nameCount.set(norm(c.name), (nameCount.get(norm(c.name)) || 0) + 1);
  });
  GROUPS.forEach(([state, , , , towns]) => towns.split(',').forEach((t) => {
    const name = t.split('|')[0].trim();
    if (!byNameState.has(`${norm(name)}|${norm(state)}`))
      nameCount.set(norm(name), (nameCount.get(norm(name)) || 0) + 1);
  }));
  let nextId = 1000;
  GROUPS.forEach(([state, district, dLat, dLng, towns]) => {
    towns.split(',').forEach((t, ti) => {
      const parts = t.split('|').map((x) => x.trim());
      const name = parts[0]; const aliases = parts.slice(1);
      const existing = byNameState.get(`${norm(name)}|${norm(state)}`);
      if (existing) {
        if (!existing.district) existing.district = district;
        aliases.forEach((a) => { if (!existing.aliases.includes(a)) existing.aliases.push(a); });
        return;
      }
      const key = nameCount.get(norm(name)) > 1 ? `${name} (${district})` : name;
      let h = 0; const seedStr = name + district;
      for (let i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
      const xy = OVERRIDES[name] || (ti === 0 ? [dLat, dLng]
        : [dLat + (((h % 100) / 100) - 0.5) * 0.36,
           dLng + ((((h >> 8) % 100) / 100) - 0.5) * 0.36]);
      const city = { id: `city-${nextId++}`, name: key, display: name, state, district,
        code: name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(),
        aliases, lat: xy[0], lng: xy[1], small: true };
      CITIES.push(city);
      byNameState.set(`${norm(name)}|${norm(state)}`, city);
    });
  });
})();

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function distanceKm(fromCity, toCity) {
  if (!fromCity || !toCity || fromCity.lat == null || toCity.lat == null) return 400;
  const rad = Math.PI / 180;
  const dLat = (toCity.lat - fromCity.lat) * rad;
  const dLng = (toCity.lng - fromCity.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(fromCity.lat * rad) * Math.cos(toCity.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.max(15, Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 1.28));
}

// Deterministic buses for ANY supported city pair (demo inventory).
// Same pair => same ids/times/prices every time; caller persists them so
// seat map + booking work by id.
function generateRouteBuses(fromCity, toCity) {
  const from = fromCity.name; const to = toCity.name;
  const km = distanceKm(fromCity, toCity);
  const seed = hashStr(`${from}>${to}|bus360-gen`);
  const rand = prng(seed);
  const count = km < 200 ? 8 : km < 700 ? 8 : km < 1300 ? 7 : 6;
  const eligible = OPERATORS.filter((o) => o.type === 'private' || o.state === fromCity.state || o.state === toCity.state);
  const slots = km >= 700 ? [360, 540, 720, 900, 1080, 1200, 1290, 1380]
    : [330, 450, 570, 720, 900, 1080, 1200, 1320];
  const catOffset = Math.floor(rand() * CATEGORIES.length);
  const buses = [];
  for (let i = 0; i < count; i++) {
    const cat = CATEGORIES[(catOffset + i) % CATEGORIES.length];
    const govtOps = eligible.filter((o) => o.type === 'state');
    const op = (i < (km < 300 ? 3 : 2) && govtOps.length)
      ? govtOps[i % govtOps.length]
      : eligible[Math.floor(rand() * eligible.length)];
    const depMins = slots[Math.floor(i * slots.length / count)] + Math.floor(rand() * 45);
    const durationMinutes = Math.max(45, Math.round(km / (42 + rand() * 13) * 60));
    const arrMins = depMins + durationMinutes;
    const price = Math.max(km < 80 ? 49 : 99, Math.round(((km * 1.25 + 110) * cat.priceMul + rand() * 160 - 80) / 10) * 10 - 1);
    const amenities = [...cat.amenities];
    EXTRA_AMENITIES.forEach((a) => { if (rand() > 0.72 && !amenities.includes(a)) amenities.push(a); });
    buses.push({
      id: `gen-${seed.toString(36)}-${i + 1}`,
      operatorId: op.id, operator: op.name,
      from, to, fromCode: fromCity.code, toCode: toCity.code,
      category: cat.category, busType: cat.category, ac: cat.ac,
      departureTime: fmtTime(depMins), arrivalTime: fmtTime(arrMins),
      arrivalDayOffset: Math.floor(arrMins / 1440),
      durationMinutes, durationHours: Math.round((durationMinutes / 60) * 10) / 10,
      price, rating: Math.round((3.6 + rand() * 1.3) * 10) / 10,
      ratingsCount: 40 + Math.floor(rand() * 2400),
      totalSeats: cat.seats, seatLayout: cat.layout, amenities,
      service: (() => { const g = TRAVEL.govtOperators.find((x) => x.name === op.name);
        if (!g) return null;
        if (km < 150) return g.services.find((sv) => /Palle Velugu|Ordinary|Sarige|Venad|Lal Pari/i.test(sv)) || g.services[g.services.length - 1];
        if (km >= 500 && cat.category.includes('Sleeper'))
          return g.services.find((sv) => /Garuda|Ambaari|Vennela|Sleeper/i.test(sv)) || g.services[0];
        return g.services.find((sv) => sv.includes('Express') || sv.includes('Super')) || g.services[0]; })(),
      boardingPoints: points(from, depMins, [0, 20, 40], 'boarding'),
      droppingPoints: points(to, arrMins, [-40, -20, 0], 'dropping'),
      distanceKm: km, generated: true, demo: true,
    });
  }
  return buses.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
}

module.exports = { CITIES, OPERATORS, OFFERS, ROUTES, CATEGORIES, generateBuses, generateRouteBuses, distanceKm, GOVT_OPERATORS: TRAVEL.govtOperators };
