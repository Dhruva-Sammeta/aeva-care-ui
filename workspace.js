"use strict";

const workspaces = {
  patient: { title: "Patient portal", menu: [
    ["overview", "Overview", "grid"], ["appointments", "Appointments", "calendar"], ["doctors", "Find a doctor", "stethoscope"],
    ["records", "Health records", "file"], ["history", "Visit history", "clock"], ["notifications", "Notifications", "bell"], ["settings", "Profile & settings", "user"]
  ] },
  doctor: { title: "Doctor workspace", menu: [
    ["overview", "Overview", "grid"], ["appointments", "Appointments", "calendar"], ["patients", "Patients", "user"],
    ["availability", "Availability", "clock"], ["consultations", "Consultations", "video"]
  ] },
  admin: { title: "Administration", menu: [
    ["overview", "Analytics", "activity"], ["appointments", "Appointments", "calendar"], ["doctors", "Doctors", "stethoscope"],
    ["patients", "Patients", "user"], ["departments", "Departments", "building"]
  ] }
};
let role = "";
let clinicianId = 1;
let visitFilter = "";
let renderedPanel = "";
const getDoctor = () => doctors.find(doctor => doctor.id === clinicianId);
const panelButton = (name, panel) => button(name, 'data-panel="' + panel + '"');
const newBooking = () => button("New booking", "data-book", "primary");
const heading = (title, detail, action = "") => `<div class="dash-head"><div><h2 tabindex="-1">${title}</h2><p>${detail}</p></div>${action}</div>`;
const visitLine = visit => `${formatBookingDate(visit.date)} · ${escapeHTML(visit.time)} · ${escapeHTML(visit.mode)}${visit.packageName ? " · " + escapeHTML(visit.packageName) : ""}`;
const findVisit = id => allVisits().find(visit => visit.id === id);

function applyRoute() {
  const [, nextRole, panel] = (window.location.hash.match(/^#portal\/(patient|doctor|admin)(?:\/([a-z]+))?$/) || []);
  const mount = $("#workspace");
  const shell = $("#care");
  const previousRole = role;
  const previousPanel = activePanel;
  role = nextRole || "";
  if (!role && !previousRole && renderedPanel) return;
  if (role !== previousRole) visitFilter = "";
  mount.hidden = !role;
  document.body.classList.toggle("workspace-open", Boolean(role));
  const destination = role ? $("#workspaceMount") : $("#previewMount");
  if (shell.parentElement !== destination) destination.append(shell);
  shell.setAttribute("aria-label", workspaces[role]?.title || "Interactive patient dashboard");
  $("#workspaceTitle").textContent = workspaces[role]?.title || "Patient portal";
  $(".app-address").textContent = workspaces[role]?.title || "Patient workspace";
  $$(".role-switch a").forEach(link => link.setAttribute("aria-current", link.hash === "#portal/" + role ? "page" : "false"));
  const target = workspaces[role || "patient"].menu.some(([id]) => id === panel) ? panel : "overview";
  renderPanel(target);
  if (role !== previousRole && role) {
    window.scrollTo({ top: 0, behavior: "instant" });
    $("#panelContent h2")?.focus({ preventScroll: true });
  } else if (role && target !== previousPanel) {
    $("#panelContent h2")?.focus({ preventScroll: true });
  } else if (previousRole && !role && window.location.hash) {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }
}

function goPanel(panel) {
  if (role) {
    window.location.hash = "portal/" + role + "/" + panel;
    return;
  }
  if (!workspaces.patient.menu.slice(0, 4).some(([name]) => name === panel)) {
    window.location.hash = "portal/patient/" + panel;
    return;
  }
  renderPanel(panel);
  $("#panelContent h2")?.focus({ preventScroll: true });
}

function renderPanel(panel = activePanel) {
  activePanel = panel;
  const person = role === "doctor" ? getDoctor()?.name || "Demo clinician" : role === "admin" ? "Demo administrator" : profile.name;
  const menu = workspaces[role || "patient"].menu;
  $(".app-nav").innerHTML = (role ? menu : menu.slice(0, 4)).map(([id, title, symbol]) =>
    `<button type="button" class="app-nav-item ${id === panel ? "active" : ""}" data-panel="${id}" ${id === panel ? 'aria-current="page"' : ""}>${icon(symbol)}<span>${title}</span></button>`).join("");
  $("#sidebarProfile").innerHTML = `${avatar({ name: person })}<div><b>${escapeHTML(person)}</b><small>Demo account</small></div>`;
  const content = $("#panelContent");
  const nextPanel = role + "/" + panel;
  const markup = role === "doctor" ? doctorPanel(panel) : role === "admin" ? adminPanel(panel) : patientPanel(panel);
  content.innerHTML = `<div class="workspace-panel${renderedPanel !== nextPanel ? " panel-enter" : ""}">${markup}</div>`;
  renderedPanel = nextPanel;
  if (panel === "doctors" && role !== "admin") {
    renderAppDoctors();
    $("#appDoctorSearch").addEventListener("input", renderAppDoctors);
    $("#appSpeciality").addEventListener("change", renderAppDoctors);
    $("#appMode").addEventListener("change", renderAppDoctors);
  }
}

function patientPanel(panel) {
  const future = saved.filter(visit => scheduled(visit) && visit.date >= dateISO(new Date())).sort(sortVisits);
  if (panel === "appointments") {
    return heading("Your appointments", "View or change your demo bookings.", saved.length ? newBooking() : "") +
      (saved.length ? list([...saved].sort(sortVisits).map(visit => {
        const canChange = scheduled(visit) && visit.date >= dateISO(new Date());
        const videoVisit = canChange && visit.mode === video;
        const actions = (videoVisit ? button("Waiting room", 'data-room="' + visit.id + '"', "primary") : "") +
          (canChange ? button("Reschedule", 'data-reschedule="' + visit.id + '"', videoVisit ? "secondary" : "primary") +
            button("Cancel visit", 'data-cancel="' + visit.id + '"', "quiet") : "");
        return row(escapeHTML(doctorName(visit)) + " " + badge(visit.status), visitLine(visit), actions);
      })) : empty("No appointments yet", "Choose a specialist and a time that works for you.", newBooking()));
  }
  if (panel === "doctors") {
    return heading("Find a doctor", "Search the demo directory by name, speciality or visit type.") +
      `<div class="app-filters"><label class="search-field">${icon("search")}<input type="search" id="appDoctorSearch" aria-label="Search demo doctors" placeholder="Name or location"/></label>
      ${selectField("appSpeciality", "Filter portal doctors by speciality", option("", "All specialities") + enabledDepartments().map(({ name }) => option(name)).join(""))}
      ${selectField("appMode", "Filter portal doctors by visit type", option("", "All visit types") + option(clinic) + option(video))}</div><div id="appDoctorResults"></div>`;
  }
  if (panel === "records") {
    return heading("Health records", "Browse fictional records from a sample visit.") +
      list(sampleRecords.map((record, index) => row(escapeHTML(record.category), escapeHTML(record.title),
        button("View record", 'data-record="' + index + '"'), `<span class="quick-icon">${icon(record.icon)}</span>`)));
  }
  if (panel === "history") {
    const previous = [...saved.filter(visit => visit.status === "completed" || (scheduled(visit) && visit.date < dateISO(new Date()))), ...staffVisits.filter(visit => visit.status === "completed" && visit.patientId === "p1")];
    return heading("Consultation history", "Find past visits and their status.") +
      (previous.length ? list(previous.sort((a, b) => sortVisits(b, a)).map(visit =>
        row(escapeHTML(doctorName(visit)) + " " + badge(visit.status), visitLine(visit), visit.id === "s3" ? button("Visit summary", 'data-record="0"') : ""))) :
        empty("No past consultations", "Completed and past visits will appear here."));
  }
  if (panel === "notifications") {
    return heading("Notifications", "Appointment updates and sample record activity.",
      notifications.some(entry => !entry.read) ? button("Mark all as read", "data-read") : "") +
      (notifications.length ? list(notifications.map(entry => row(escapeHTML(entry.text), entry.read ? "Read" : "Unread"))) : empty("You’re up to date", "New activity will appear here."));
  }
  if (panel === "settings") {
    return heading("Profile & settings", "Manage your fictional profile and reminder preference.") +
      `<form id="profileForm" class="stack-form workspace-form">
        <label>Demo display name<input class="input-field" name="name" maxlength="55" required value="${escapeHTML(profile.name)}"/></label>
        <label>Demo email<input class="input-field" name="email" type="email" required maxlength="100" value="${escapeHTML(profile.email)}"/></label>
        <label class="check-field"><input type="checkbox" name="reminders" ${profile.reminders ? "checked" : ""}/> Show upcoming visit reminders in this demo</label>
        <button class="btn primary">Save profile</button><p class="form-feedback" role="status"></p></form>`;
  }
  const next = future[0];
  const name = escapeHTML(profile.name.split(/\s+/)[0]);
  const unread = notifications.filter(entry => !entry.read).length;
  return heading("Good to see you, " + name + ".", "Here’s what’s next in your demo care plan.", next ? newBooking() : "") +
    `<div class="dash-main">
      <article class="dash-card appointment-feature"><div class="dash-label">${icon("calendar")} Upcoming appointment</div>
        <h3>${next ? escapeHTML(doctorName(next)) : "Plan your next visit."}</h3><p>${next ? visitLine(next) : "Choose a specialist and a time that fits your day."}</p>
        ${next ? button("Manage visit", 'data-panel="appointments"', "light") : button("Book a visit", "data-book", "light")}
      </article>
      <div class="dash-card"><div class="dash-card-head"><h3>Quick actions</h3></div><div class="dash-quick">
        ${quickAction("Find a doctor", "Search by speciality or location", "stethoscope", 'data-panel="doctors"')}
        ${quickAction("Video consultation", "Choose a specialist for a video visit", "video", "data-video", "pink")}
        ${quickAction("Health records", "Review your sample documents", "file", 'data-panel="records"', "lavender")}
      </div></div>
      <div class="dash-bottom">
        <article class="dash-card"><div class="dash-card-head"><h3>Recent record</h3><button data-panel="records">View records</button></div><div class="mini-list-row"><span class="quick-icon">${icon("activity")}</span><div><b>Laboratory report</b><small>Sample report available</small></div></div></article>
        <article class="dash-card"><div class="dash-card-head"><h3>Notifications</h3><button data-panel="notifications">View inbox</button></div><div class="mini-list-row"><span class="quick-icon pink">${icon("bell")}</span><div><b>${unread ? unread + " unread" : "You’re up to date"}</b><small>${next && profile.reminders ? "Upcoming · " + formatBookingDate(next.date) : "Appointment and record updates"}</small></div></div></article>
      </div>
    </div>`;
}

function quickAction(title, detail, symbol, attrs, tone = "") {
  return `<button type="button" ${attrs}><span class="quick-icon ${tone}">${icon(symbol)}</span><span><b>${title}</b><small>${detail}</small></span>${icon("chevron-right")}</button>`;
}
function renderAppDoctors() {
  const entries = doctorDirectory().filter(doctor => matchesDoctor(doctor, $("#appDoctorSearch").value.trim().toLowerCase(),
    $("#appSpeciality").value, "", $("#appMode").value));
  $("#appDoctorResults").innerHTML = entries.length ? list(entries.map(doctor =>
    row(escapeHTML(doctor.name), escapeHTML(doctor.speciality + " · " + doctor.location),
      button("Profile", 'data-doctor="' + doctor.id + '"') + button("Book", 'data-book="' + doctor.id + '"', "primary"), avatar(doctor)))) :
    empty("No matching specialists", "Try a different search or visit type.");
}

function staffAppointments(visits, consultations = false) {
  const filter = consultations ? "" : visitFilter;
  const entries = visits.filter(visit => !filter || visit.status === filter).sort(sortVisits);
  const filters = consultations ? "" : `<div class="staff-filters">${selectField("visitFilter", "Filter appointments by status",
    option("", "All statuses") + ["booked", "in progress", "completed", "cancelled"].map(status => option(status, status[0].toUpperCase() + status.slice(1), status === filter)).join(""))}</div>`;
  return filters + (entries.length ? list(entries.map(visit => {
    const id = escapeHTML(visit.id);
    const actions = !scheduled(visit) ? "" :
      (role === "doctor" ? button(visit.status === "booked" ? "Start consult" : "Complete consult", `data-next-status="${id}"`, "primary") : "") +
      (role === "admin" || !consultations ? button("Reschedule", `data-reschedule="${id}"`) + button("Cancel", `data-cancel="${id}"`) : "");
    return row(escapeHTML(patientName(visit)) + " " + badge(visit.status),
      visitLine(visit) + (role === "admin" ? " · " + escapeHTML(doctorName(visit)) : ""), actions);
  })) : empty("No matching visits", "Appointments will appear here when they are booked."));
}

function metric(value, label) {
  return `<div class="metric"><strong>${value}</strong><span>${label}</span></div>`;
}

function doctorPanel(panel) {
  const doctor = getDoctor();
  const visits = allVisits().filter(visit => doctorFor(visit)?.id === clinicianId);
  const picker = selectField("clinicianPicker", "Choose demo clinician", doctors.map(entry => option(entry.id, entry.name, entry.id === clinicianId)).join(""));
  if (panel === "appointments") return heading("Appointments", "Review and manage your demo schedule.", picker) + staffAppointments(visits);
  if (panel === "consultations") return heading("Consultations", "Start and complete fictional visits.", picker) + staffAppointments(visits, true);
  if (panel === "patients") return heading("Patient overview", "View the fictional patient roster for " + escapeHTML(doctor.name) + ".", picker) +
    (visits.length ? list([...new Set(visits.map(patientName))].map(name => {
      const matching = visits.filter(visit => patientName(visit) === name);
      return row(escapeHTML(name), matching.length + (matching.length === 1 ? " appointment" : " appointments"),
        button("View visits", 'data-patient-visits="' + escapeHTML(matching[0].id) + '"'), avatar({ name }));
    })) : empty("No patients on this roster", "Patients appear here after making an appointment."));
  if (panel === "availability") return heading("Availability", "Block or reopen upcoming dates for demo bookings.", picker) +
    list(getNextDates().map(date => {
      const day = dateISO(date);
      const blocked = availability[clinicianId]?.includes(day);
      const remaining = times.filter(time => slotAvailable(doctor, day, time)).length;
      const hasVisits = visits.some(visit => visit.date === day && scheduled(visit));
      return row(formatBookingDate(day), blocked ? "Blocked for new bookings" : remaining + " of " + times.length + " slots available",
        button(blocked ? "Reopen date" : "Block date", 'data-availability="' + day + '"') + (hasVisits ? badge("existing visits") : ""));
    }));
  return heading(escapeHTML(doctor.name), "Review your demo appointments and availability.", picker) +
    `<div class="metric-grid">${metric(visits.filter(scheduled).length, "Scheduled or in progress")}${metric(visits.filter(visit => visit.status === "completed").length, "Completed")}${metric(new Set(visits.map(patientName)).size, "Patients")}</div>
    <div class="dash-card work-card"><div class="dash-card-head"><h3>Upcoming appointments</h3>${panelButton("Full schedule", "appointments")}</div>${staffAppointments(visits.filter(visit => scheduled(visit) && visit.date >= dateISO(new Date())), true)}</div>`;
}

function adminPanel(panel) {
  const visits = allVisits();
  if (panel === "appointments") return heading("Manage appointments", "Review demo visits across every location.") + staffAppointments(visits);
  if (panel === "doctors") return heading("Manage doctors", "Edit demo profiles, consultation modes and locations.", button("Add doctor", 'data-manage="doctor:new"', "primary")) +
    list(doctors.map(doctor => row(escapeHTML(doctor.name), escapeHTML(doctor.speciality + " · " + doctor.location),
      badge(doctor.active === false ? "inactive" : "active") + button("Edit", 'data-manage="doctor:' + doctor.id + '"'), avatar(doctor))));
  if (panel === "patients") return heading("Manage patients", "Review and edit the demo patient directory.", button("Add patient", 'data-manage="patient:new"', "primary")) +
    list(staffPatients.map(patient => row(escapeHTML(patient.name), escapeHTML(patient.email),
      button("Edit", 'data-manage="patient:' + patient.id + '"'), avatar(patient))));
  if (panel === "departments") return heading("Manage departments", "Edit the specialities shown in the public directory.", button("Add department", 'data-manage="department:new"', "primary")) +
    list(departments.map(department => row(escapeHTML(department.name), escapeHTML(department.detail),
      badge(department.active ? "active" : "inactive") + button("Edit", 'data-manage="department:' + department.id + '"'),
      `<span class="quick-icon">${icon(department.symbol)}</span>`)));
  const bookingStatus = ["booked", "in progress", "completed", "cancelled"];
  const counts = bookingStatus.map(status => [status, visits.filter(visit => visit.status === status).length]);
  return heading("Operations overview", "Current activity across your demo workspaces.") +
    `<div class="metric-grid">${metric(visits.length, "Total appointments")}${metric(doctorDirectory().length, "Active doctors")}${metric(staffPatients.length, "Directory patients")}${metric(enabledDepartments().length, "Active departments")}</div>
      <div class="dash-card work-card"><div class="dash-card-head"><h3>Appointments by status</h3>${panelButton("Manage visits", "appointments")}</div><div class="analytics">
      ${counts.map(([status, count]) => `<div class="analytics-row"><span>${status}</span><meter min="0" max="${Math.max(1, visits.length)}" value="${count}" aria-label="${status} appointments"></meter><strong>${count}</strong></div>`).join("")}</div></div>`;
}

function changeVisit(visit, status) {
  visit.status = status;
  writeSaved();
  putState("staff-visits", staffVisits);
  if (saved.includes(visit)) notify(`${doctorName(visit)} · Appointment ${status}.`);
  closeDialog($("#infoDialog"));
  renderPanel();
  if (role) $("#panelContent h2")?.focus();
  showToast(status === "in progress" ? "Demo consultation started" : "Demo appointment " + status);
}

