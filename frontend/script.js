// Bus Booking — single-folder web app. Open index.html in Chrome. No server needed.
const CITIES = ["Hyderabad","Varanasi","Bengaluru","Chennai","Mumbai","Pune","Delhi","Kolkata","Vijayawada","Warangal"];
const BUSES = [
  {id:"B1",name:"Orange Travels",type:"AC Sleeper",from:"Hyderabad",to:"Varanasi",dep:"18:30",arr:"14:30 (+1d)",fare:1499,seats:40},
  {id:"B2",name:"VRL Travels",type:"AC Seater",from:"Hyderabad",to:"Bengaluru",dep:"21:00",arr:"06:30 (+1d)",fare:899,seats:40},
  {id:"B3",name:"KPN Travels",type:"Non-AC Seater",from:"Hyderabad",to:"Chennai",dep:"20:15",arr:"07:00 (+1d)",fare:749,seats:40},
  {id:"B4",name:"IntrCity SmartBus",type:"AC Sleeper",from:"Hyderabad",to:"Mumbai",dep:"17:45",arr:"08:15 (+1d)",fare:1299,seats:36},
  {id:"B5",name:"SRS Travels",type:"AC Seater",from:"Bengaluru",to:"Chennai",dep:"23:00",arr:"05:30 (+1d)",fare:599,seats:40},
  {id:"B6",name:"Zingbus",type:"AC Seater",from:"Delhi",to:"Varanasi",dep:"19:20",arr:"07:40 (+1d)",fare:999,seats:40},
  {id:"B7",name:"APSRTC Garuda",type:"AC Seater",from:"Hyderabad",to:"Vijayawada",dep:"06:00",arr:"11:30",fare:549,seats:40},
  {id:"B8",name:"TSRTC Super Luxury",type:"Non-AC Seater",from:"Hyderabad",to:"Warangal",dep:"08:00",arr:"11:00",fare:299,seats:40},
  {id:"B9",name:"Neeta Travels",type:"AC Sleeper",from:"Mumbai",to:"Pune",dep:"22:30",arr:"02:00 (+1d)",fare:649,seats:36},
  {id:"B10",name:"Sharma Travels",type:"AC Seater",from:"Varanasi",to:"Kolkata",dep:"16:00",arr:"06:00 (+1d)",fare:1099,seats:40},
  {id:"B11",name:"Orange Travels",type:"AC Sleeper",from:"Varanasi",to:"Hyderabad",dep:"15:00",arr:"11:00 (+1d)",fare:1499,seats:40},
  {id:"B12",name:"VRL Travels",type:"AC Seater",from:"Bengaluru",to:"Hyderabad",dep:"22:00",arr:"07:00 (+1d)",fare:899,seats:40}
];
const $ = id => document.getElementById(id);
const store = {
  get bookings(){ try{return JSON.parse(localStorage.getItem("busBookings")||"[]")}catch{return[]} },
  set bookings(v){ localStorage.setItem("busBookings",JSON.stringify(v)); updateCount(); }
};
let currentBus=null, currentDate="", selected=new Set();
const PALETTES=[["#f59e0b","#ec4899"],["#06b6d4","#7c3aed"],["#22c55e","#06b6d4"],["#ec4899","#7c3aed"],["#f97316","#ef4444"],["#3b82f6","#06b6d4"]];
function palette(id){let n=[...id].reduce((a,c)=>a+c.charCodeAt(0),0);return PALETTES[n%PALETTES.length];}
function rating(id){let n=[...id].reduce((a,c)=>a+c.charCodeAt(0),0);return (4.1+(n%8)/10).toFixed(1);}
function addTilt(el,max=7){
  if(!el||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  el.addEventListener("mousemove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.transform=`perspective(900px) rotateX(${(-y*max).toFixed(2)}deg) rotateY(${(x*max).toFixed(2)}deg) translateY(-4px)`;});
  el.addEventListener("mouseleave",()=>el.style.transform="");
}
function tiltAll(scope=document){scope.querySelectorAll(".tilt,.bus-card,.booking-card").forEach(el=>addTilt(el));scope.querySelectorAll(".tilt-soft").forEach(el=>addTilt(el,3));}

function show(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view||(view!=="bookings"&&b.dataset.view==="search")));
  window.scrollTo({top:0,behavior:"smooth"});
}
function updateCount(){ $("bookingCount").textContent = store.bookings.length; }
function bookedSeats(busId,date){
  const s=new Set();
  store.bookings.filter(b=>b.busId===busId&&b.date===date).forEach(b=>b.seats.forEach(x=>s.add(x)));
  // deterministic demo occupancy so some seats look taken
  let seed=[...busId+date].reduce((a,c)=>a+c.charCodeAt(0),0);
  for(let i=1;i<=40;i++){ seed=(seed*9301+49297)%233280; if(seed/233280<0.18) s.add(i); }
  return s;
}
function fmtDate(d){ return new Date(d+"T00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"}); }

function init(){
  CITIES.forEach(c=>{ $("fromCity").add(new Option(c,c)); $("toCity").add(new Option(c,c)); });
  $("fromCity").value="Hyderabad"; $("toCity").value="Varanasi";
  const today=new Date(); const iso=today.toISOString().slice(0,10);
  $("travelDate").min=iso; $("travelDate").value=iso;
  updateCount();
  document.querySelectorAll(".nav-btn").forEach(b=>b.onclick=()=>{ if(b.dataset.view==="bookings") renderBookings(); show(b.dataset.view); });
  $("swapBtn").onclick=()=>{ const f=$("fromCity").value; $("fromCity").value=$("toCity").value; $("toCity").value=f; };
  $("searchForm").onsubmit=search;
  $("backToResults").onclick=()=>show("search");
  $("bookingForm").onsubmit=confirmBooking;
  $("goBookings").onclick=()=>{ renderBookings(); show("bookings"); };
}
function search(e){
  e.preventDefault();
  const from=$("fromCity").value,to=$("toCity").value,date=$("travelDate").value;
  const err=$("searchError");
  if(from===to){ err.textContent="From and To cities cannot be the same."; err.hidden=false; return; }
  err.hidden=true; currentDate=date;
  const found=BUSES.filter(b=>b.from===from&&b.to===to);
  $("resultsWrap").hidden=false;
  $("resultsTitle").textContent=`${from} → ${to} • ${fmtDate(date)} • ${found.length} bus${found.length===1?"":"es"} found`;
  $("results").innerHTML = found.length ? "" : `<div class="card">No buses on this route yet. Try Hyderabad → Varanasi, Hyderabad → Bengaluru, or Bengaluru → Chennai.</div>`;
  found.forEach(b=>{
    const left=b.seats-bookedSeats(b.id,date).size;
    const div=document.createElement("div"); div.className="card bus-card";
    const [c1,c2]=palette(b.id); div.style.setProperty("--c1",c1); div.style.setProperty("--c2",c2);
    div.innerHTML=`<div><div class="bus-top"><div class="bus-avatar">🚌</div><div><div class="bus-name">${b.name}<span class="chip">${b.type}</span></div><div class="rating">★ ${rating(b.id)} rated</div></div></div>
      <div class="bus-meta"><span class="route">${b.from} ${b.dep} → ${b.to} ${b.arr}</span><br>❄️ Comfort • 🔌 Charging • <span class="seats-left">💺 ${left} seats left</span></div></div>
      <div style="text-align:right"><div class="price">₹${b.fare}</div><div class="per">per seat</div><button class="primary" ${left===0?"disabled":""}>Select Seats →</button></div>`;
    div.querySelector("button").onclick=()=>openSeats(b);
    $("results").appendChild(div);
  });
  tiltAll($("results")); $("resultsWrap").scrollIntoView({behavior:"smooth"});
}
function openSeats(bus){
  currentBus=bus; selected=new Set();
  $("seatTitle").textContent=`${bus.name} • ${bus.from} → ${bus.to} • ${fmtDate(currentDate)} • ₹${bus.fare}/seat`;
  const taken=bookedSeats(bus.id,currentDate), grid=$("seatGrid"); grid.innerHTML="";
  for(let i=1;i<=bus.seats;i++){
    if(i%4===3){ const a=document.createElement("div"); a.className="seat aisle"; grid.appendChild(a); }
    const s=document.createElement("button"); s.type="button"; s.setAttribute("aria-label","Seat "+i+(taken.has(i)?" booked":"")); s.innerHTML=`<span class="arm arm-l"></span><span class="arm arm-r"></span><span class="seat-back"><span class="headrest"></span><span class="seat-num">${i}</span></span><span class="seat-cushion"></span>`;
    s.className="seat "+(taken.has(i)?"booked":"available"); s.disabled=taken.has(i);
    s.onclick=()=>{ selected.has(i)?selected.delete(i):selected.add(i); s.classList.toggle("selected",selected.has(i)); updateSummary(); };
    grid.appendChild(s);
  }
  updateSummary(); show("seats");
}
function updateSummary(){
  const list=[...selected].sort((a,b)=>a-b);
  $("selSeats").textContent=list.length?list.join(", "):"None";
  $("totalFare").textContent="₹"+(list.length*(currentBus?currentBus.fare:0)).toLocaleString("en-IN");
}
function confirmBooking(e){
  e.preventDefault();
  const err=$("bookingError"), name=$("pName").value.trim(), phone=$("pPhone").value.trim();
  if(!selected.size){ err.textContent="Please select at least one seat."; err.hidden=false; return; }
  if(!/^[6-9]\d{9}$/.test(phone.replace(/\s/g,""))){ err.textContent="Enter a valid 10-digit mobile number."; err.hidden=false; return; }
  err.hidden=true;
  const seats=[...selected].sort((a,b)=>a-b);
  const booking={id:"BK"+Date.now().toString(36).toUpperCase(),busId:currentBus.id,busName:currentBus.name,type:currentBus.type,
    from:currentBus.from,to:currentBus.to,dep:currentBus.dep,arr:currentBus.arr,date:currentDate,seats,
    fare:seats.length*currentBus.fare,name,phone,email:$("pEmail").value.trim(),bookedAt:new Date().toISOString()};
  store.bookings=[booking,...store.bookings];
  $("ticket").innerHTML=`<div><strong>Booking ID:</strong> ${booking.id}</div>
    <div><strong>${booking.busName}</strong> (${booking.type})</div>
    <div>${booking.from} ${booking.dep} → ${booking.to} ${booking.arr}</div>
    <div><strong>Date:</strong> ${fmtDate(booking.date)}</div>
    <div><strong>Seats:</strong> ${seats.join(", ")}</div>
    <div><strong>Passenger:</strong> ${name} • ${phone}</div>
    <div><strong>Total paid:</strong> ₹${booking.fare.toLocaleString("en-IN")}</div>`;
  show("success");
}
function renderBookings(){
  const list=store.bookings, wrap=$("myBookings"); wrap.innerHTML="";
  $("noBookings").hidden=list.length>0;
  list.forEach(b=>{
    const div=document.createElement("div"); div.className="card booking-card";
    const [c1,c2]=palette(b.busId||b.id); div.style.setProperty("--c1",c1); div.style.setProperty("--c2",c2);
    div.innerHTML=`<div><div class="status">✅ Confirmed • ${b.id}</div>
      <div class="bus-name">🚌 ${b.busName}</div>
      <div class="bus-meta"><span class="route">${b.from} ${b.dep} → ${b.to} ${b.arr}</span><br>
      ${fmtDate(b.date)} • Seats ${b.seats.join(", ")} • ${b.name}</div></div>
      <div style="text-align:right"><div class="price">₹${b.fare.toLocaleString("en-IN")}</div>
      <button class="cancel">Cancel Booking</button></div>`;
    div.querySelector(".cancel").onclick=()=>{
      if(confirm(`Cancel booking ${b.id}?`)){ store.bookings=store.bookings.filter(x=>x.id!==b.id); renderBookings(); }
    };
    wrap.appendChild(div);
  });
  tiltAll(wrap);
}
init(); tiltAll();
