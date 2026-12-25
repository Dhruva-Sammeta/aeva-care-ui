"use strict";

const articles = [
  {
    category: "Planning a visit", icon: "calendar", title: "Make the most of your first appointment",
    intro: "A short list of questions can make it easier to cover what matters to you.",
    paragraphs: [
      "Write down the main thing you want to discuss, followed by any other questions. Bring any previous records your care team has asked for.",
      "Before you leave, check what happens next, who to contact with questions and whether you should arrange a follow-up."
    ]
  },
  {
    category: "Video visits", icon: "video", title: "Set up for a video consultation",
    intro: "Get your device, space and appointment details ready before the call.",
    paragraphs: [
      "Choose a quiet place where you can talk privately. Check your camera, microphone and connection, and keep the appointment link where you can find it.",
      "Ask the clinic how they’ll reach you if the call drops. Keep a way to take notes nearby so you can capture any dates or instructions."
    ]
  },
  {
    category: "Health records", icon: "file", title: "Keep track of your visit documents",
    intro: "Know where to find summaries, reports and follow-up details.",
    paragraphs: [
      "Keep each visit summary with the name of the clinic and the date. Save any reports alongside it so you can find them again.",
      "If you’re waiting for a report, ask your care team when it will be available and who can explain the results."
    ]
  }
];

const faqs = [
  ["Does AEVA book real appointments?", "AEVA is an interactive demo. Booking, rescheduling and cancellation affect the sample workspace in this browser."],
  ["How do I change a demo appointment?", "Open Patient portal, choose Appointments, then select Reschedule or Cancel visit beside the booking."],
  ["Where can I try a video visit?", "Choose Video consultation when booking or use the video shortcut on the homepage. Open the appointment from the patient portal to preview the waiting room."],
  ["Where are my demo changes saved?", "Appointments and workspace changes are saved in this browser. Use fictional information when trying the demo."]
];

const sampleRecords = [
  { title: "General medicine visit summary", category: "Medical records", icon: "file", detail: "Fictional summary for a routine follow-up with Dr. Neha Reddy. Discussed visit goals and agreed to review the next steps once the sample report was available." },
  { title: "Prescription overview", category: "Prescriptions", icon: "shield", detail: "Sample prescription record for the completed general medicine visit. It contains no medication instructions." },
  { title: "Laboratory report", category: "Lab reports", icon: "activity", detail: "The sample lab report was received and reviewed. This record demonstrates the report layout and contains no clinical measurements." },
  { title: "Results review", category: "Test results", icon: "check", detail: "Dr. Neha Reddy reviewed the sample results. This is a fictional record of the review status." }
];

const samplePatients = [
  { id: "p1", name: "Riya Sharma", email: "riya@example.test" },
  { id: "p2", name: "Dev Patel", email: "dev@example.test" },
  { id: "p3", name: "Amina Joseph", email: "amina@example.test" }
];

const defaultProfile = { name: "Riya Sharma", email: "riya@example.test", reminders: true };

const packageOptions = [
  ["Essential check-up", "General medicine consultation, sample lab panel and results review.", "₹1,500"],
  ["Comprehensive check-up", "Extended sample lab panel, general medicine consultation and a follow-up visit.", "₹3,400"]
];
