"use strict";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const escapeHTML = val => String(val).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const specialities = [
  ["Cardiology","Heart & vascular care","heart"],["Neurology","Brain & nervous system","brain"],["Orthopaedics","Bones, joints & movement","bone"],["General Medicine","Everyday & preventive care","stethoscope"],
  ["Paediatrics","Care for children","baby"],["Pulmonology","Lung & respiratory care","lungs"],["Ophthalmology","Eye & vision care","eye"],["Emergency Care","Urgent medical services","cross"],
  ["Gastroenterology","Digestive health","activity"],["Dermatology","Skin health","shield"],["Oncology","Cancer care","heart"],["ENT","Ear, nose & throat","stethoscope"],
  ["Gynaecology","Women's health","heart"],["Endocrinology","Hormone & metabolic care","activity"],["Nephrology","Kidney care","cross"],["Urology","Urinary & reproductive care","cross"]
];
const locations = [
  ["HITEC City","Hyderabad, Telangana","Modern speciality centre"],["Somajiguda","Hyderabad, Telangana","Multi-speciality centre"],["Secunderabad","Hyderabad, Telangana","Comprehensive care centre"],["Malakpet","Hyderabad, Telangana","Community care centre"]
];
const doctors = [
  {id:1,name:"Dr. Kavya Rao",initials:"KR",speciality:"Cardiology",location:"HITEC City",color:"#e0ecdb",mode:"Clinic & video"},
  {id:2,name:"Dr. Arjun Mehta",initials:"AM",speciality:"Neurology",location:"Somajiguda",color:"#f1e2d7",mode:"Clinic & video"},
  {id:3,name:"Dr. Neha Reddy",initials:"NR",speciality:"General Medicine",location:"Secunderabad",color:"#ece7f3",mode:"Clinic & video"},
  {id:4,name:"Dr. Vikram Shah",initials:"VS",speciality:"Orthopaedics",location:"Malakpet",color:"#dce9e7",mode:"Clinic"},
  {id:5,name:"Dr. Anika Menon",initials:"AM",speciality:"Paediatrics",location:"HITEC City",color:"#f1e8d4",mode:"Clinic & video"},
  {id:6,name:"Dr. Rohan Verma",initials:"RV",speciality:"Pulmonology",location:"Somajiguda",color:"#dce9e1",mode:"Clinic"},
  {id:7,name:"Dr. Mira Patel",initials:"MP",speciality:"Ophthalmology",location:"Secunderabad",color:"#ede6ef",mode:"Clinic"},
  {id:8,name:"Dr. Ishaan Gupta",initials:"IG",speciality:"Gastroenterology",location:"Malakpet",color:"#e7ebd7",mode:"Clinic & video"},
  {id:9,name:"Dr. Tara Singh",initials:"TS",speciality:"Dermatology",location:"HITEC City",color:"#f4e1da",mode:"Clinic & video"}
];

const times = ["09:00 AM", "10:30 AM", "11:45 AM", "02:00 PM", "03:30 PM", "04:45 PM"];
const clinic = "Clinic visit";
const video = "Video consultation";
const getState = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem("avela-demo-" + key)) ?? fallback; }
  catch { return fallback; }
};
function putState(key, value) {
  try { localStorage.setItem("avela-demo-" + key, JSON.stringify(value)); }
  catch { return false; }
  return true;
}

const initialDoctors = doctors.slice();
const departments = getState("departments", specialities.map(([name, detail, symbol], id) => ({ id, name, detail, symbol, active: true })));
const staffPatients = getState("patients", samplePatients);
const availability = getState("availability", {});
let saved = getState("bookings", []);
if (!Array.isArray(saved)) saved = [];
doctors.splice(0, doctors.length, ...getState("doctors", initialDoctors));
let profile = getState("profile", defaultProfile);
let notifications = getState("notifications", [{ text: "Your sample laboratory report is available.", read: false }]);
let allSpecs = false;
let activePanel = "overview";
let booking = {};
const writeSaved = () => putState("bookings", saved);
const mobile = $("#mobileNav");

const dateLabel = (date, options) => date.toLocaleDateString("en-IN", options);
const formatBookingDate = date => dateLabel(new Date(date + "T12:00:00"), { weekday: "short", day: "numeric", month: "short" });
const dateISO = date => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
function offsetDate(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date;
}
function getNextDates() {
  return Array.from({ length: 7 }, (_, index) => offsetDate(index + 1));
}

const staffVisits = getState("staff-visits", [
  { id: "s1", doctorId: 1, patientId: "p2", date: dateISO(offsetDate(1)), time: times[0], mode: video, status: "booked", visit: "Cardiology follow-up" },
  { id: "s2", doctorId: 1, patientId: "p3", date: dateISO(offsetDate(2)), time: times[1], mode: clinic, status: "booked", visit: "Initial consultation" },
  { id: "s3", doctorId: 3, patientId: "p1", date: dateISO(offsetDate(-8)), time: times[0], mode: clinic, status: "completed", visit: "General medicine follow-up" }
]);
const doctorFor = visit => doctors.find(doctor => visit.doctorId != null ? doctor.id === visit.doctorId : doctor.name === visit.doctor);
const doctorName = visit => doctorFor(visit)?.name || visit.doctor || "Clinician";
const patientName = visit => staffPatients.find(patient => visit.patientId === patient.id)?.name || visit.guestName || profile.name;
const scheduled = visit => visit.status === "booked" || visit.status === "in progress";
const allVisits = () => [...staffVisits, ...saved];
const sortVisits = (a, b) => a.date.localeCompare(b.date) || times.indexOf(a.time) - times.indexOf(b.time);
const enabledDepartments = () => departments.filter(department => department.active);
const doctorDirectory = () => doctors.filter(doctor => doctor.active !== false && enabledDepartments().some(department => department.name === doctor.speciality));
const initials = name => name.trim().replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
const avatar = doctor => `<span class="avatar" aria-hidden="true">${escapeHTML(doctor.initials || initials(doctor.name))}</span>`;
const option = (value, label = value, selected = false) => `<option value="${escapeHTML(value)}" ${selected ? "selected" : ""}>${escapeHTML(label)}</option>`;
const selectField = (id, label, options) => `<label class="select-field"><select id="${id}" aria-label="${label}">${options}</select></label>`;
const button = (label, attrs, style = "secondary") => `<button type="button" class="btn ${style}" ${attrs}>${label}</button>`;
const empty = (title, detail, action = "") => `<div class="app-empty"><h3>${title}</h3><p>${detail}</p>${action}</div>`;
const list = rows => `<div class="app-list">${rows.join("")}</div>`;
const row = (title, detail, actions = "", marker = "") => `<div class="app-list-row"><div class="row-copy">${marker}<div><b>${title}</b><small>${detail}</small></div></div><div class="row-actions">${actions}</div></div>`;
const badge = status => `<span class="badge" data-status="${escapeHTML(status)}">${escapeHTML(status)}</span>`;

function showToast(message) {
  $("#toastText").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => $("#toast").classList.remove("show"), 3300);
}

function notify(text) {
  notifications.unshift({ text, read: false });
  putState("notifications", notifications);
}

function renderSpecs() {
  const entries = enabledDepartments();
  $("#specialityGrid").innerHTML = entries.slice(0, allSpecs ? entries.length : 8).map(({ name, detail, symbol }) =>
    `<button class="speciality-card" data-speciality="${escapeHTML(name)}"><span class="speciality-top"><span class="spec-icon">${icon(symbol)}</span>${icon("arrow-up")}</span><span><strong>${escapeHTML(name)}</strong><small>${escapeHTML(detail)}</small></span></button>`).join("");
  $("#showAllSpecialities").textContent = allSpecs ? "Show fewer specialities" : "View all specialities";
  $("#showAllSpecialities").hidden = entries.length <= 8;
  $("#showAllSpecialities").setAttribute("aria-expanded", String(allSpecs));
}

function renderLocations() {
  $("#locationGrid").innerHTML = locations.map(([name, city, description], index) =>
    `<button class="location-card" data-site="${index}"><span class="location-mark">${icon("building")}</span><div><h3>${name}</h3><p>${city}</p></div><p>${description}</p><span class="text-btn">Explore location ${icon("arrow-up")}</span></button>`).join("");
}

function matchesDoctor(doctor, search, speciality, location, mode) {
  return (!search || [doctor.name, doctor.speciality, doctor.location].join(" ").toLowerCase().includes(search)) &&
    (!speciality || doctor.speciality === speciality) && (!location || doctor.location === location) &&
    (mode !== video || doctor.mode.includes("video"));
}

function renderDoctors() {
  const directory = doctorDirectory();
  const filtered = directory.filter(doctor => matchesDoctor(doctor, $("#doctorSearch").value.trim().toLowerCase(),
    $("#specialityFilter").value, $("#locationFilter").value, $("#modeFilter").value));
  $("#doctorGrid").innerHTML = filtered.length ? filtered.map(doctor =>
    `<article class="doctor-card"><div class="doctor-top">${avatar(doctor)}<div><h3>${escapeHTML(doctor.name)}</h3><p>${escapeHTML(doctor.speciality)}</p></div></div>
    <div class="doctor-info"><span>${icon("pin")}${escapeHTML(doctor.location)}</span><span>${icon(doctor.mode.includes("video") ? "video" : "building")}${escapeHTML(doctor.mode)}</span></div>
    <div class="doctor-actions">${button("View profile", 'data-doctor="' + doctor.id + '"')}${button("Book a visit", 'data-book="' + doctor.id + '"', "primary")}</div></article>`).join("") :
    '<div class="empty"><h3>No matching specialists</h3><p>Try a different name or clear a filter.</p></div>';
  $("#doctorCount").textContent = filtered.length + " of " + directory.length + " demo specialists";
}

function refreshDirectory() {
  const available = enabledDepartments().filter(({ id }) => id !== 7);
  for (const selector of ["#specialityFilter", "#quickSpeciality"]) {
    const filter = $(selector);
    const selection = filter.value;
    filter.innerHTML = option("", selector === "#quickSpeciality" ? "Any" : "All specialities") +
      available.map(({ name }) => option(name, name, name === selection)).join("");
  }
  renderSpecs();
  renderDoctors();
}

function filterDirectory(speciality = "", location = "", search = "", mode = "") {
  if (role) {
    window.location.hash = "doctors";
    applyRoute();
  }
  $("#doctorSearch").value = search;
  $("#specialityFilter").value = speciality;
  $("#locationFilter").value = location;
  $("#modeFilter").value = mode;
  renderDoctors();
  $("#doctors").scrollIntoView();
  $("#doctors h2")?.focus({ preventScroll: true });
}

function openDialog(dialog) {
  if (!dialog.open) dialog.showModal();
  document.body.style.overflow = "hidden";
}
function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
}
function info(title, body, eyebrow = "AEVA DEMO") {
  $("#infoEyebrow").textContent = eyebrow;
  $("#infoTitle").textContent = title;
  $("#infoContent").innerHTML = `<div class="modal-copy">${body}</div>`;
  openDialog($("#infoDialog"));
}
function visitModeFor(element) {
  // A profile opens outside its directory, so its booking button carries the selection.
  if (element.dataset.visitMode) return element.dataset.visitMode;
  if (element.closest("#appDoctorResults")) return $("#appMode").value || clinic;
  if (element.closest("#doctorGrid")) return $("#modeFilter").value || clinic;
  if (!role && element.closest(".header")) return $('.visit-switch input:checked')?.value || clinic;
  return clinic;
}

function openDoctor(id, mode = clinic) {
  const doctor = doctors.find(entry => entry.id === Number(id));
  if (!doctor) return;
  const department = departments.find(entry => entry.name === doctor.speciality);
  info(doctor.name, `<div class="doctor-top">${avatar(doctor)}<div><h3>${escapeHTML(doctor.speciality)}</h3><p>${escapeHTML(doctor.location)} · ${escapeHTML(doctor.mode)}</p></div></div>
    <p>${escapeHTML(department?.detail || "Specialist care")}. Explore sample availability for an initial consultation or follow-up.</p>
    ${doctorDirectory().includes(doctor) ? button("Book a demo visit", 'data-book="' + doctor.id + '" data-visit-mode="' + escapeHTML(mode) + '"', "primary") : "<p>This profile is currently inactive.</p>"}`, "FICTIONAL SPECIALIST");
}

const publicResources = {
  health: ["Health library", '<p>Browse reference material from Mayo Clinic and guides from the AEVA care journal.</p><ul><li><a href="https://www.mayoclinic.org/diseases-conditions" target="_blank" rel="noopener noreferrer">Diseases & conditions</a></li><li><a href="https://www.mayoclinic.org/symptoms" target="_blank" rel="noopener noreferrer">Symptoms</a></li><li><a href="https://www.mayoclinic.org/tests-procedures" target="_blank" rel="noopener noreferrer">Tests & procedures</a></li></ul><a class="btn secondary" href="#library" data-close-info>Browse the care journal</a>'],
  checkup: ["Health check-up packages", `<p>Compare two fictional packages and try a demo General Medicine booking.</p>${packageOptions.map(([name, description, price], index) => `<div class="package"><div><h3>${name}</h3><p>${description}</p><b>${price} · Example price</b></div>${button("Choose package", 'data-package="' + index + '"')}</div>`).join("")}`],
  diagnostics: ["Diagnostic services", `<p>Explore example services and see how patients would find their reports after a visit.</p><ul><li>Laboratory testing and sample collection</li><li>Imaging and ultrasound</li><li>Results review with your clinician</li></ul><a class="btn primary" href="#portal/patient/records" data-close-info>Explore sample reports</a>`],
  visitor: ["Patient & visitor guide", "<p>Keep your confirmation and any records your care team requests together before your visit.</p><ul><li>Check the arrival time and building with your provider.</li><li>Ask the care team about accessibility, visitor arrangements and visit preparation.</li><li>Before leaving, confirm when and how you’ll hear about follow-up.</li></ul>"],
  international: ["International patients", "<p>In a real care journey, an international patient coordinator can help organize visits, language support and travel arrangements.</p><ul><li>Ask your chosen facility about referral documents and appointment timing.</li><li>Check interpreter availability and request a written cost estimate.</li><li>Confirm how the team will share records and coordinate follow-up.</li></ul>"],
  billing: ["Billing & insurance", "<p>Ask your insurer and provider to confirm coverage, payment terms and any authorization requirements before a real visit.</p><ul><li>Request an estimate and ask which fees it includes.</li><li>Check whether the clinician and site are in your network.</li><li>Ask where to find an itemized invoice after the visit.</li></ul><p>AEVA displays example prices for the demo.</p>"],
  emergency: ["Emergency information", "<p>If you need urgent medical help, contact your local emergency services immediately.</p><p>AEVA has no emergency response or live care team.</p>"],
  support: ["Contact & support", `<p>Try a fictional support request. Your draft stays in this session.</p><form id="supportForm" class="stack-form"><label>Topic<select class="input-field" name="topic"><option>Demo appointment</option><option>Visitor information</option><option>Billing and insurance</option><option>Accessibility</option></select></label><label>Demo question<textarea class="input-field" name="question" required maxlength="300" rows="3" placeholder="Use a fictional example"></textarea></label><button class="btn primary">Preview request</button><p class="form-feedback" role="status"></p></form>`]
};

function showResource(key) {
  const resource = publicResources[key];
  if (resource) info(...resource, "PATIENT RESOURCES");
}
function renderPublicContent() {
  $("#articleGrid").innerHTML = articles.map((entry, index) =>
    `<button class="journal-card" data-article="${index}"><span class="journal-icon">${icon(entry.icon)}</span><span class="article-category">${entry.category}</span><h3>${entry.title}</h3><p>${entry.intro}</p></button>`).join("");
  $("#faqList").innerHTML = faqs.map(([question, answer]) =>
    `<details><summary>${question}${icon("plus")}</summary><p>${answer}</p></details>`).join("");
}

function slotAvailable(doctor, date, time, exclude) {
  return !availability[doctor.id]?.includes(date) &&
    !allVisits().some(visit => visit.id !== exclude && doctorFor(visit)?.id === doctor.id &&
      visit.date === date && visit.time === time && scheduled(visit));
}

function openBooking(id, mode = clinic, edit = null, packageName = "") {
  const doctor = doctors.find(entry => entry.id === Number(id));
  if (packageName && !doctor) {
    info(packageName, "<p>There are no active General Medicine specialists for this package in the demo directory.</p>");
    return;
  }
  closeDialog($("#infoDialog"));
  closeMenus();
  booking = { step: doctor ? 2 : 1, doctor, mode, edit, packageName, date: "", time: "", guestName: edit?.guestName || "" };
  if (doctor && !doctor.mode.includes("video")) booking.mode = clinic;
  $("#bookingTitle").textContent = edit ? "Reschedule your visit" : "Book your visit";
  renderBooking();
  openDialog($("#bookingDialog"));
}

function renderBooking(focus = "") {
  const doctor = booking.doctor;
  const transition = booking.renderedStep === booking.step ? "" : booking.renderedStep > booking.step ? "back" : "forward";
  const dialog = $("#bookingDialog");
  const scrollTop = transition ? 0 : dialog.scrollTop;
  const step = `<ol class="booking-progress" aria-label="Booking steps">${["Specialist", "Schedule", "Confirm"].map((label, index) => {
    const number = index + 1;
    return `<li ${number === booking.step ? 'aria-current="step"' : ""} class="${number < booking.step ? "complete" : ""}"><span class="step-number">${number < booking.step ? icon("check") : number}</span><span>${label}</span></li>`;
  }).join("")}</ol>`;
  const selection = booking.time ? formatBookingDate(booking.date) + " · " + booking.time
    : booking.date ? "Choose an available time" : "Choose a date to see times";
  const next = `<div class="modal-actions booking-actions"><span class="booking-selection">${selection}</span><div class="booking-buttons">${!booking.edit ? button("Back", "data-back") : ""}<button type="button" class="btn primary" data-next ${!booking.date || !booking.time ? "disabled" : ""}>Continue to review</button></div></div>`;
  const summary = () => `<div class="booking-summary"><b>${escapeHTML(doctor.name)}</b><span>${formatBookingDate(booking.date)} · ${booking.time}</span><span>${escapeHTML(doctor.location)} · ${booking.mode}</span>${booking.packageName ? "<span>" + escapeHTML(booking.packageName) + "</span>" : ""}</div>`;
  let content;
  if (booking.step === 1) {
    const choices = doctorDirectory().filter(entry => booking.mode !== video || entry.mode.includes("video"));
    content = step + `<h3 tabindex="-1">Choose a specialist</h3><p class="step-copy">${booking.mode === video ? "Specialists offering a demo video visit." : "Select a demo specialist to view their schedule."}</p><div class="booking-list">${choices.map(entry =>
      `<button type="button" class="booking-doctor" data-choose-doctor="${entry.id}">${avatar(entry)}<div><b>${escapeHTML(entry.name)}</b><small>${escapeHTML(entry.speciality)} · ${escapeHTML(entry.location)}</small></div>${icon("chevron-right")}</button>`).join("") || empty("No available specialists", "Try again with another visit type.")}</div>`;
  } else if (booking.step === 2) {
    const select = (attribute, value, label, selected, disabled = false) => `<button type="button" class="choice ${selected ? "selected" : ""}" data-${attribute}="${value}" aria-pressed="${selected}" ${disabled ? "disabled" : ""}>${label}</button>`;
    content = step + `<h3 tabindex="-1">Choose a date and time</h3><div class="doctor-top booking-clinician">${avatar(doctor)}<div><strong>${escapeHTML(doctor.name)}</strong><p>${escapeHTML(doctor.speciality)} · ${escapeHTML(doctor.location)}</p></div></div>
      <span class="field-label">${booking.packageName ? escapeHTML(booking.packageName) : "Consultation type"}</span><div class="booking-modes">${(booking.packageName ? [clinic] : [clinic, video]).map(mode => select("mode", mode, mode, mode === booking.mode, mode === video && !doctor.mode.includes("video"))).join("")}</div>
      <span class="field-label">Choose a date</span><div class="date-grid">${getNextDates().map(date => {
        const day = dateISO(date);
        return select("date", day, `<span>${dateLabel(date, { weekday: "short" })}</span><b>${date.getDate()}</b><span>${dateLabel(date, { month: "short" })}</span>`,
          day === booking.date, times.every(time => !slotAvailable(doctor, day, time, booking.edit?.id)));
      }).join("")}</div>
      <span class="field-label">Choose a time <small>India Standard Time</small></span><div class="time-grid">${times.map(time => select("time", time, time, time === booking.time, !booking.date || !slotAvailable(doctor, booking.date, time, booking.edit?.id))).join("")}</div>
      <p id="bookingError" class="form-feedback" role="status"></p>${next}`;
  } else if (booking.step === 3) {
    content = step + `<h3 tabindex="-1">${booking.edit ? "Review your new time" : "Confirm demo booking"}</h3><p class="step-copy">This appointment will be saved in your demo workspace.</p>${summary()}
      <form id="confirmForm"><label class="field-label" for="guestName">Fictional display name (optional)</label><input id="guestName" class="input-field" autocomplete="off" maxlength="45" value="${escapeHTML(booking.guestName)}"/>
      <p id="bookingError" class="form-feedback" role="alert"></p><div class="modal-actions booking-actions"><div class="booking-buttons">${button("Back", "data-back")}<button class="btn primary">${booking.edit ? "Save new time" : "Confirm demo booking"}</button></div></div></form>`;
  } else {
    content = `<div class="confirmation"><span class="quick-icon">${icon("check")}</span><h3 tabindex="-1">You&#39;re all set!</h3><p>${booking.edit ? "Your appointment has moved to the new time." : "Your demo appointment is saved."}</p>${summary()}${button("View appointments", "data-finish", "primary")}</div>`;
  }
  $("#bookingContent").innerHTML = `<div class="booking-view" data-transition="${transition}">${content}</div>`;
  booking.renderedStep = booking.step;
  dialog.scrollTop = scrollTop;
  if (booking.step === 3) $("#confirmForm").addEventListener("submit", confirmBooking);
  if (focus) $(focus, $("#bookingContent"))?.focus({ preventScroll: true });
}

function confirmBooking(event) {
  event.preventDefault();
  booking.guestName = $("#guestName").value.trim();
  const doctor = booking.doctor;
  const original = booking.edit;
  if ((original && !scheduled(original)) || !slotAvailable(doctor, booking.date, booking.time, original?.id)) {
    $("#bookingError").textContent = "This slot is unavailable. Go back and choose another time.";
    return;
  }
  if (!original && !doctorDirectory().includes(doctor)) {
    $("#bookingError").textContent = "This specialist is no longer accepting demo bookings.";
    return;
  }
  const visit = { doctorId: doctor.id, doctor: doctor.name, speciality: doctor.speciality, location: doctor.location,
    date: booking.date, time: booking.time, mode: booking.mode, guestName: booking.guestName,
    packageName: booking.packageName, status: original?.status || "booked" };
  if (original) {
    Object.assign(original, visit);
    putState("staff-visits", staffVisits);
  } else {
    saved.push({ id: String(Date.now()), ...visit });
  }
  writeSaved();
  notify((original ? "Appointment rescheduled with " : "Appointment booked with ") + doctor.name + ".");
  booking.step = 4;
  renderBooking("h3");
  renderPanel();
}

function setMenu(trigger, menu, open) {
  menu.inert = !open;
  trigger.setAttribute("aria-expanded", String(open));
  if (menu === mobile) trigger.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}

function closeMenus() {
  setMenu($("#mobileToggle"), mobile, false);
  setMenu($("#careMenu"), $("#careLinks"), false);
}


function showEditor(kind, id) {
  const collections = { doctor: doctors, patient: staffPatients, department: departments };
  const entry = collections[kind]?.find(item => String(item.id) === id);
  const input = (name, label, value = "", type = "text") =>
    `<label>${label}<input class="input-field" type="${type}" name="${name}" value="${escapeHTML(value)}" required maxlength="100"/></label>`;
  const select = (name, label, options) => `<label>${label}<select class="input-field" name="${name}">${options}</select></label>`;
  const active = `<label class="check-field"><input type="checkbox" name="active" ${entry?.active !== false ? "checked" : ""}/> Active in the demo directory</label>`;
  let fields = input("name", kind === "department" ? "Department name" : "Fictional name", entry?.name);
  if (kind === "doctor") {
    const options = departments.filter(department => department.id !== 7 && (department.active || entry?.speciality === department.name));
    fields += select("speciality", "Speciality", options.map(({ name }) => option(name, name, entry?.speciality === name)).join("")) +
      select("location", "Location", locations.map(([name]) => option(name, name, entry?.location === name)).join("")) +
      select("mode", "Visit types", ["Clinic", "Clinic & video"].map(mode => option(mode, mode, entry?.mode === mode)).join("")) + active;
  } else if (kind === "patient") {
    fields += input("email", "Demo email", entry?.email, "email");
  } else {
    fields += input("detail", "Description", entry?.detail) + active;
  }
  info((entry ? "Edit " : "Add ") + kind, `<form class="stack-form" id="directoryEditor">${fields}<button class="btn primary">Save ${kind}</button><p class="form-feedback" role="alert"></p></form>`);
  $("#directoryEditor").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const name = data.get("name").trim();
    const fail = message => $(".form-feedback", event.target).textContent = message;
    if (!name) return fail("Enter a name.");
    if (collections[kind].some(item => item !== entry && item.name.toLowerCase() === name.toLowerCase())) {
      return fail("A demo entry with this name already exists.");
    }
    if (kind === "doctor") {
      if (entry) {
        saved.filter(visit => visit.doctorId == null && visit.doctor === entry.name).forEach(visit => visit.doctorId = entry.id);
      }
      const fields = { name, initials: initials(name), speciality: data.get("speciality"), location: data.get("location"),
        mode: data.get("mode"), active: data.has("active") };
      if (!fields.speciality) return fail("Create an active speciality before adding a doctor.");
      if (entry) Object.assign(entry, fields);
      else doctors.push({ id: Date.now(), ...fields });
      putState("doctors", doctors);
      writeSaved();
    } else if (kind === "patient") {
      const email = data.get("email");
      if (entry) Object.assign(entry, { name, email });
      else staffPatients.push({ id: "p" + Date.now(), name, email });
      putState("patients", staffPatients);
    } else {
      const fields = { name, detail: data.get("detail").trim(), active: data.has("active") };
      if (!fields.detail) return fail("Enter a brief department description.");
      if (entry) {
        doctors.filter(doctor => doctor.speciality === entry.name).forEach(doctor => doctor.speciality = name);
        Object.assign(entry, fields);
      } else departments.push({ id: Date.now(), symbol: "cross", ...fields });
      putState("departments", departments);
      putState("doctors", doctors);
    }
    closeDialog($("#infoDialog"));
    refreshDirectory();
    renderPanel();
    $("#panelContent h2")?.focus();
    showToast("Demo " + kind + " saved");
  });
}

function showRoom(visit) {
  info("Video waiting room", `<div class="waiting-room"><span class="quick-icon">${icon("video")}</span><b>${escapeHTML(doctorName(visit))}</b><p>${visitLine(visit)}</p></div>
    <p>Preview the waiting room for this fictional visit. Your camera and microphone stay off.</p>${button("Enter demo room", "data-enter-room", "primary")}<p class="form-feedback" role="status"></p>`);
}

const actions = {
  book: element => openBooking(element.dataset.book, visitModeFor(element)),
  video: () => openBooking(null, video),
  panel: element => goPanel(element.dataset.panel),
  speciality: element => {
    const name = element.dataset.speciality;
    if (departments.find(department => department.name === name)?.id === 7) showResource("emergency");
    else filterDirectory(name);
  },
  site: element => {
    const [name, city, description] = locations[Number(element.dataset.site)];
    const count = doctorDirectory().filter(doctor => doctor.location === name).length;
    info(name, `<p>${city} · ${description}</p><p>Explore ${count} demo ${count === 1 ? "specialist" : "specialists"} at this illustrative location.</p>${button("Find specialists here", 'data-site-filter="' + escapeHTML(name) + '"', "primary")}`, "ILLUSTRATIVE LOCATION");
  },
  siteFilter: element => {
    closeDialog($("#infoDialog"));
    filterDirectory("", element.dataset.siteFilter);
  },
  doctor: element => openDoctor(element.dataset.doctor, visitModeFor(element)),
  resource: element => showResource(element.dataset.resource),
  support: () => showResource("support"),
  closeInfo: () => closeDialog($("#infoDialog")),
  article: element => {
    const article = articles[Number(element.dataset.article)];
    info(article.title, `<p>${article.intro}</p>${article.paragraphs.map(text => "<p>" + text + "</p>").join("")}`, article.category);
  },
  record: element => {
    const record = sampleRecords[Number(element.dataset.record)];
    info(record.title, `<p>${record.detail}</p>`, "FICTIONAL HEALTH RECORD");
  },
  package: element => {
    const doctor = doctorDirectory().find(entry => entry.speciality === "General Medicine");
    openBooking(doctor?.id, clinic, null, packageOptions[Number(element.dataset.package)][0]);
  },
  room: element => showRoom(findVisit(element.dataset.room)),
  enterRoom: element => {
    element.disabled = true;
    $("#infoContent .form-feedback").textContent = "You’ve entered the demo room.";
  },
  chooseDoctor: element => {
    booking.doctor = doctors.find(doctor => doctor.id === Number(element.dataset.chooseDoctor));
    booking.step = 2;
    booking.date = "";
    booking.time = "";
    renderBooking("h3");
  },
  mode: element => {
    booking.mode = element.dataset.mode;
    renderBooking('[data-mode="' + booking.mode + '"]');
  },
  date: element => {
    booking.date = element.dataset.date;
    booking.time = "";
    renderBooking('[data-date="' + booking.date + '"]');
  },
  time: element => {
    booking.time = element.dataset.time;
    renderBooking('[data-time="' + booking.time + '"]');
  },
  back: () => {
    if (booking.step === 3) booking.guestName = $("#guestName").value;
    booking.step--;
    renderBooking("h3");
  },
  next: () => {
    if (!booking.date || !booking.time) return;
    booking.step = 3;
    renderBooking("h3");
  },
  finish: () => {
    closeDialog($("#bookingDialog"));
    if (!role || role === "patient") window.location.hash = "portal/patient/appointments";
    else $("#panelContent h2")?.focus();
  },
  reschedule: element => {
    const visit = findVisit(element.dataset.reschedule);
    const doctor = doctorFor(visit);
    if (!visit || !doctor) return showToast("This appointment has no matching demo clinician.");
    openBooking(doctor.id, visit.mode, visit, visit.packageName);
  },
  cancel: element => {
    const visit = findVisit(element.dataset.cancel);
    if (visit && scheduled(visit)) info("Cancel this appointment?", `<p>${escapeHTML(doctorName(visit))} · ${visitLine(visit)}</p>
      <div class="modal-actions">${button("Keep appointment", "data-close-info")}${button("Cancel appointment", 'data-confirm-cancel="' + visit.id + '"', "primary")}</div>`);
  },
  confirmCancel: element => {
    const visit = findVisit(element.dataset.confirmCancel);
    if (visit && scheduled(visit)) changeVisit(visit, "cancelled");
  },
  nextStatus: element => {
    const visit = findVisit(element.dataset.nextStatus);
    if (visit && scheduled(visit)) changeVisit(visit, visit.status === "booked" ? "in progress" : "completed");
  },
  availability: element => {
    const date = element.dataset.availability;
    const days = availability[clinicianId] || [];
    availability[clinicianId] = days.includes(date) ? days.filter(day => day !== date) : [...days, date];
    putState("availability", availability);
    renderPanel();
    $('[data-availability="' + date + '"]')?.focus();
    showToast("Demo availability updated");
  },
  read: () => {
    notifications.forEach(notification => notification.read = true);
    putState("notifications", notifications);
    renderPanel();
    $("#panelContent h2")?.focus();
  },
  manage: element => showEditor(...element.dataset.manage.split(":")),
  patientVisits: element => {
    const visit = findVisit(element.dataset.patientVisits);
    const name = patientName(visit);
    const matching = allVisits().filter(entry => doctorFor(entry)?.id === clinicianId && patientName(entry) === name);
    info(name, list(matching.sort(sortVisits).map(entry => row(escapeHTML(entry.visit || "Demo consultation"), visitLine(entry), badge(entry.status)))), "FICTIONAL PATIENT");
  }
};

$$("dialog").forEach(dialog => {
  dialog.addEventListener("close", () => {
    if (!$$("dialog").some(entry => entry.open)) document.body.style.overflow = "";
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) closeDialog(dialog);
  });
});
$("#mobileToggle").addEventListener("click", () => {
  setMenu($("#mobileToggle"), mobile, mobile.inert);
});
$("#careMenu").addEventListener("click", () => {
  const links = $("#careLinks");
  setMenu($("#careMenu"), links, links.inert);
});

document.addEventListener("click", event => {
  if ((!$("#careLinks").inert && !event.target.closest(".nav-dropdown")) ||
      (!mobile.inert && !event.target.closest("#mobileNav, #mobileToggle"))) closeMenus();
  const element = event.target.closest("button, a");
  if (!element) return;
  if (element.closest("#mobileNav") || (element.matches("a") && element.closest("#careLinks"))) closeMenus();
  if (element.matches(".close-modal")) return closeDialog(element.closest("dialog"));
  if (element.matches(".portal-trigger")) {
    closeMenus();
    window.location.hash = "portal/patient";
    return;
  }
  const action = Object.keys(actions).find(key => Object.hasOwn(element.dataset, key));
  if (action) {
    if (element.closest("#careLinks")) closeMenus();
    actions[action](element);
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (!$("#careLinks").inert) {
    closeMenus();
    $("#careMenu").focus();
  } else if (!mobile.inert) {
    closeMenus();
    $("#mobileToggle").focus();
  }
});
document.addEventListener("change", event => {
  const element = event.target;
  if (element.id === "clinicianPicker") {
    clinicianId = Number(element.value);
    renderPanel();
    $("#clinicianPicker")?.focus();
  }
  if (element.id === "visitFilter") {
    visitFilter = element.value;
    renderPanel();
    $("#visitFilter")?.focus();
  }
});
document.addEventListener("submit", event => {
  if (event.target.id === "profileForm") {
    event.preventDefault();
    const data = new FormData(event.target);
    const name = data.get("name").trim();
    if (!name) {
      $(".form-feedback", event.target).textContent = "Enter a fictional name.";
      return;
    }
    profile = { name, email: data.get("email"), reminders: data.has("reminders") };
    const persisted = putState("profile", profile);
    renderPanel();
    $("#profileForm .form-feedback").textContent = persisted ? "Demo profile saved." : "Profile updated for this session.";
    $("#profileForm .btn").focus();
  }
  if (event.target.id === "supportForm") {
    event.preventDefault();
    const data = new FormData(event.target);
    const question = data.get("question").trim();
    $(".form-feedback", event.target).textContent = question
      ? "Demo preview · " + data.get("topic") + " · " + question
      : "Enter a fictional question to preview your request.";
  }
});
$("#showAllSpecialities").addEventListener("click", () => {
  allSpecs = !allSpecs;
  renderSpecs();
});
$("#doctorSearch").addEventListener("input", renderDoctors);
["#locationFilter", "#specialityFilter", "#modeFilter"].forEach(selector => $(selector).addEventListener("change", renderDoctors));
$("#resetFilters").addEventListener("click", () => {
  ["#doctorSearch", "#locationFilter", "#specialityFilter", "#modeFilter"].forEach(selector => $(selector).value = "");
  renderDoctors();
});
const locationOptions = locations.map(([name]) => option(name)).join("");
$("#locationFilter").insertAdjacentHTML("beforeend", locationOptions);
$("#quickLocation").insertAdjacentHTML("beforeend", locationOptions);
$("#quickFind").addEventListener("submit", event => {
  event.preventDefault();
  const filters = new FormData(event.currentTarget);
  filterDirectory(filters.get("speciality"), filters.get("location"), filters.get("doctor").trim(), filters.get("visit"));
});
$("#year").textContent = new Date().getFullYear();
refreshDirectory();
renderLocations();
renderPublicContent();
window.addEventListener("hashchange", () => {
  history.scrollRestoration = !location.hash || location.hash === "#top" ? "manual" : "auto";
  $$("dialog[open]").forEach(closeDialog);
  closeMenus();
  applyRoute();
});
applyRoute();

if (document.documentElement) {
  const header = $(".header");
  const hero = $(".hero");
  const updateDepth = () => {
    header.classList.toggle("scrolled", window.scrollY > 8);
    header.classList.toggle("past-hero", hero.getBoundingClientRect().bottom <= header.offsetHeight);
  };
  updateDepth();
  window.addEventListener("scroll", updateDepth, { passive: true });
  window.addEventListener("resize", updateDepth);
  window.addEventListener("hashchange", updateDepth);
}

if ("IntersectionObserver" in window && document.documentElement) {
  clearTimeout(window.aevaIntroFallback);
  const root = document.documentElement;
  const header = $(".header");
  const sections = $$("main > section:not(.hero, .workspace), footer");
  const reveal = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const section = entry.target;
      section.style.setProperty("--fade-order", order++);
      section.classList.replace("scroll-pending", "section-enter");
      reveal.unobserve(entry.target);
    }
  });
  let activeIntro;
  function resetIntro() {
    activeIntro = null;
    root.classList.remove("hero-intro");
    reveal.disconnect();
    header.classList.remove("section-enter");
    for (const section of sections) section.classList.remove("scroll-pending", "section-enter");
  }
  function watchHero() {
    // The search bar is the last part of the hero.
    const animation = $("#quickFind").getAnimations?.().find(item => item.animationName === "hero-settle");
    if (!animation) {
      resetIntro();
      return;
    }
    activeIntro = animation;
    animation.finished.then(() => {
      if (activeIntro !== animation) return;
      resetIntro();
      if (role || window.scrollY > 8) return;
      header.classList.add("section-enter");
      for (const section of sections) {
        section.classList.add("scroll-pending");
        reveal.observe(section);
      }
    }, () => {
      if (activeIntro === animation) resetIntro();
    });
  }
  if (root.classList.contains("hero-intro")) watchHero();
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#top" && activeIntro) resetIntro();
  });
  for (const logo of $$('a.brand[href="#top"]')) {
    logo.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
      event.preventDefault();
      closeMenus();
      if (location.hash !== "#top") history.pushState(null, "", "#top");
      applyRoute();
      window.scrollTo({ top: 0, behavior: "instant" });
      resetIntro();
      // Flush the previous animation state so even a rapid click starts a fresh intro.
      void root.offsetWidth;
      root.classList.add("hero-intro");
      watchHero();
    });
  }
}

