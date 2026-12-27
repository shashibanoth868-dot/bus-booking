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

module.exports = { CITIES, OPERATORS, OFFERS, ROUTES, CATEGORIES, generateBuses };
