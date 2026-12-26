// Bus Booking — single-folder web app. Open index.html in Chrome. No server needed.
const CITIES = ["Hyderabad","Varanasi","Bengaluru","Chennai","Mumbai","Pune","Delhi","Kolkata","Vijayawada","Warangal","Tirupati","Lucknow","Visakhapatnam","Coimbatore","Madurai","Nagpur","Indore","Jaipur","Ahmedabad","Goa"];
const BUSES = [
  {id:"B1",name:"Orange Travels",type:"AC Sleeper",from:"Hyderabad",to:"Varanasi",dep:"18:30",arr:"14:30 (+1d)",fare:1499,seats:40,rating:4.5},
  {id:"B2",name:"Kaveri Travels",type:"Volvo AC Semi-Sleeper",from:"Hyderabad",to:"Varanasi",dep:"16:00",arr:"12:00 (+1d)",fare:1699,seats:40,rating:4.3},
  {id:"B3",name:"VRL Travels",type:"AC Seater",from:"Hyderabad",to:"Bengaluru",dep:"21:00",arr:"06:30 (+1d)",fare:899,seats:40,rating:4.4},
  {id:"B4",name:"Orange Travels",type:"AC Sleeper",from:"Hyderabad",to:"Bengaluru",dep:"22:30",arr:"07:30 (+1d)",fare:1199,seats:36,rating:4.6},
  {id:"B5",name:"TSRTC Garuda Plus",type:"Volvo AC Seater",from:"Hyderabad",to:"Bengaluru",dep:"20:00",arr:"05:45 (+1d)",fare:1050,seats:44,rating:4.2},
  {id:"B6",name:"KPN Travels",type:"Non-AC Seater",from:"Hyderabad",to:"Chennai",dep:"20:15",arr:"07:00 (+1d)",fare:749,seats:40,rating:4.1},
  {id:"B7",name:"SRS Travels",type:"AC Sleeper",from:"Hyderabad",to:"Chennai",dep:"19:30",arr:"06:15 (+1d)",fare:1099,seats:36,rating:4.3},
  {id:"B8",name:"APSRTC Garuda",type:"AC Seater",from:"Hyderabad",to:"Vijayawada",dep:"06:00",arr:"11:30",fare:549,seats:40,rating:4.2},
  {id:"B9",name:"TSRTC Super Luxury",type:"Non-AC Seater",from:"Hyderabad",to:"Vijayawada",dep:"07:30",arr:"13:00",fare:399,seats:44,rating:4.0},
  {id:"B10",name:"IntrCity SmartBus",type:"AC Sleeper",from:"Hyderabad",to:"Vijayawada",dep:"23:00",arr:"04:30 (+1d)",fare:699,seats:36,rating:4.4},
  {id:"B11",name:"APSRTC Garuda",type:"AC Seater",from:"Hyderabad",to:"Tirupati",dep:"20:30",arr:"06:00 (+1d)",fare:999,seats:40,rating:4.3},
  {id:"B12",name:"Orange Travels",type:"AC Sleeper",from:"Hyderabad",to:"Tirupati",dep:"21:15",arr:"06:45 (+1d)",fare:1299,seats:36,rating:4.5},
  {id:"B13",name:"IntrCity SmartBus",type:"AC Sleeper",from:"Hyderabad",to:"Mumbai",dep:"17:45",arr:"08:15 (+1d)",fare:1299,seats:36,rating:4.4},
  {id:"B14",name:"VRL Travels",type:"Volvo AC Semi-Sleeper",from:"Hyderabad",to:"Mumbai",dep:"15:30",arr:"06:00 (+1d)",fare:1399,seats:40,rating:4.3},
  {id:"B15",name:"Neeta Travels",type:"AC Seater",from:"Hyderabad",to:"Pune",dep:"18:00",arr:"06:30 (+1d)",fare:999,seats:40,rating:4.2},
  {id:"B16",name:"SRS Travels",type:"AC Sleeper",from:"Hyderabad",to:"Pune",dep:"19:45",arr:"08:00 (+1d)",fare:1199,seats:36,rating:4.3},
  {id:"B17",name:"TSRTC Super Luxury",type:"Non-AC Seater",from:"Hyderabad",to:"Warangal",dep:"08:00",arr:"11:00",fare:299,seats:44,rating:4.0},
  {id:"B18",name:"Kaveri Travels",type:"AC Seater",from:"Hyderabad",to:"Visakhapatnam",dep:"20:00",arr:"08:30 (+1d)",fare:1099,seats:40,rating:4.3},
  {id:"B19",name:"Orange Travels",type:"AC Sleeper",from:"Hyderabad",to:"Goa",dep:"17:00",arr:"07:00 (+1d)",fare:1499,seats:36,rating:4.5},
  {id:"B20",name:"Zingbus",type:"AC Seater",from:"Delhi",to:"Varanasi",dep:"19:20",arr:"07:40 (+1d)",fare:999,seats:40,rating:4.2},
  {id:"B21",name:"IntrCity SmartBus",type:"AC Sleeper",from:"Varanasi",to:"Delhi",dep:"18:00",arr:"06:30 (+1d)",fare:1199,seats:36,rating:4.4},
  {id:"B22",name:"UPSRTC Janrath",type:"AC Seater",from:"Varanasi",to:"Lucknow",dep:"07:00",arr:"12:30",fare:449,seats:44,rating:4.1},
  {id:"B23",name:"Zingbus",type:"AC Semi-Sleeper",from:"Varanasi",to:"Lucknow",dep:"22:00",arr:"03:30 (+1d)",fare:549,seats:40,rating:4.2},
  {id:"B24",name:"Sharma Travels",type:"AC Seater",from:"Varanasi",to:"Kolkata",dep:"16:00",arr:"06:00 (+1d)",fare:1099,seats:40,rating:4.1},
  {id:"B25",name:"Orange Travels",type:"AC Sleeper",from:"Varanasi",to:"Hyderabad",dep:"15:00",arr:"11:00 (+1d)",fare:1499,seats:40,rating:4.5},
  {id:"B26",name:"SRS Travels",type:"AC Seater",from:"Bengaluru",to:"Chennai",dep:"23:00",arr:"05:30 (+1d)",fare:599,seats:40,rating:4.3},
  {id:"B27",name:"KPN Travels",type:"Volvo AC Semi-Sleeper",from:"Bengaluru",to:"Chennai",dep:"22:15",arr:"04:45 (+1d)",fare:749,seats:40,rating:4.4},
  {id:"B28",name:"VRL Travels",type:"AC Seater",from:"Bengaluru",to:"Hyderabad",dep:"22:00",arr:"07:00 (+1d)",fare:899,seats:40,rating:4.4},
  {id:"B29",name:"Kaveri Travels",type:"AC Sleeper",from:"Bengaluru",to:"Coimbatore",dep:"21:30",arr:"05:00 (+1d)",fare:799,seats:36,rating:4.2},
  {id:"B30",name:"SRS Travels",type:"Non-AC Seater",from:"Chennai",to:"Madurai",dep:"21:00",arr:"05:30 (+1d)",fare:549,seats:44,rating:4.0},
  {id:"B31",name:"Neeta Travels",type:"AC Sleeper",from:"Mumbai",to:"Pune",dep:"22:30",arr:"02:00 (+1d)",fare:649,seats:36,rating:4.3},
  {id:"B32",name:"VRL Travels",type:"Volvo AC Seater",from:"Mumbai",to:"Goa",dep:"20:00",arr:"08:00 (+1d)",fare:1199,seats:40,rating:4.4},
  {id:"B33",name:"IntrCity SmartBus",type:"AC Seater",from:"Delhi",to:"Jaipur",dep:"06:30",arr:"12:00",fare:549,seats:44,rating:4.3},
  {id:"B34",name:"Zingbus",type:"AC Semi-Sleeper",from:"Delhi",to:"Lucknow",dep:"21:00",arr:"05:00 (+1d)",fare:699,seats:40,rating:4.2},
  {id:"B35",name:"Sharma Travels",type:"AC Sleeper",from:"Nagpur",to:"Hyderabad",dep:"19:00",arr:"06:00 (+1d)",fare:999,seats:36,rating:4.2},
  {id:"B36",name:"IntrCity SmartBus",type:"AC Seater",from:"Indore",to:"Ahmedabad",dep:"20:30",arr:"06:00 (+1d)",fare:899,seats:40,rating:4.3}
];
const $ = id => document.getElementById(id);
const store = {
  get bookings(){ try{return JSON.parse(localStorage.getItem("busBookings")||"[]")}catch{return[]} },
  set bookings(v){ localStorage.setItem("busBookings",JSON.stringify(v)); updateCount(); }
};
let currentBus=null, currentDate="", selected=new Set();

function show(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+view));
  document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===view||(view!=="bookings"&&b.dataset.view==="search")));
  window.scrollTo({top:0,behavior:"smooth"});
}
function updateCount(){ $("bookingCount").textContent = store.bookings.length; }
function bookedSeats(busId,date){
  const s=new Set();
  store.bookings.filter(b=>b.busId===busId&&b.date===date).forEach(b=>b.seats.forEach(x=>s.add(x)));
  let seed=[...busId+date].reduce((a,c)=>a+c.charCodeAt(0),0);
  for(let i=1;i<=44;i++){ seed=(seed*9301+49297)%233280; if(seed/233280<0.18) s.add(i); }
  return s;
}
function fmtDate(d){ return new Date(d+"T00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"}); }

function init(){
  CITIES.forEach(c=>{ $("fromCity").add(new Option(c,c)); $("toCity").add(new Option(c,c)); });
  $("fromCity").value="Hyderabad"; $("toCity").value="Varanasi";
  const iso=new Date().toISOString().slice(0,10);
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
  $("resultsTitle").textContent=`${from} to ${to} • ${fmtDate(date)} • ${found.length} bus${found.length===1?"":"es"} found`;
  $("results").innerHTML = found.length ? "" : `<div class="card">No buses on this route yet. Try Hyderabad to Varanasi, Hyderabad to Bengaluru, or Bengaluru to Chennai.</div>`;
  found.forEach(b=>{
    const left=Math.max(0,b.seats-bookedSeats(b.id,date).size);
    const div=document.createElement("div"); div.className="card bus-card";
    div.innerHTML=`<div>
        <div class="bus-name">${b.name}<span class="chip">${b.type}</span></div>
        <div class="rating"><b>${b.rating.toFixed(1)}</b> rating</div>
        <div class="bus-meta"><span class="route">${b.from} ${b.dep} &rarr; ${b.to} ${b.arr}</span><br>
        <span class="seats-left">${left} seats left</span></div>
      </div>
      <div style="text-align:right"><div class="price">&#8377;${b.fare.toLocaleString("en-IN")}</div><div class="per">per seat</div>
      <button class="primary" ${left===0?"disabled":""}>Select Seats</button></div>`;
    div.querySelector("button").onclick=()=>openSeats(b);
    $("results").appendChild(div);
  });
  $("resultsWrap").scrollIntoView({behavior:"smooth"});
}
function openSeats(bus){
  currentBus=bus; selected=new Set();
  $("seatTitle").textContent=`${bus.name} • ${bus.from} to ${bus.to} • ${fmtDate(currentDate)} • ₹${bus.fare}/seat`;
  const taken=bookedSeats(bus.id,currentDate), grid=$("seatGrid"); grid.innerHTML="";
  for(let i=1;i<=bus.seats;i++){
    if(i%4===3){ const a=document.createElement("div"); a.className="seat aisle"; grid.appendChild(a); }
    const s=document.createElement("button"); s.type="button"; s.textContent=i;
    s.setAttribute("aria-label","Seat "+i+(taken.has(i)?" booked":""));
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
    <div>${booking.from} ${booking.dep} &rarr; ${booking.to} ${booking.arr}</div>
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
    div.innerHTML=`<div><div class="status">Confirmed • ${b.id}</div>
      <div class="bus-name">${b.busName}</div>
      <div class="bus-meta"><span class="route">${b.from} ${b.dep} &rarr; ${b.to} ${b.arr}</span><br>
      ${fmtDate(b.date)} • Seats ${b.seats.join(", ")} • ${b.name}</div></div>
      <div style="text-align:right"><div class="price">&#8377;${b.fare.toLocaleString("en-IN")}</div>
      <button class="cancel">Cancel Booking</button></div>`;
    div.querySelector(".cancel").onclick=()=>{
      if(confirm(`Cancel booking ${b.id}?`)){ store.bookings=store.bookings.filter(x=>x.id!==b.id); renderBookings(); }
    };
    wrap.appendChild(div);
  });
}
init();
