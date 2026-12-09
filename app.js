/*
  ImpactHub uses one in-memory assessment state. No symptom details are sent,
  stored in localStorage/sessionStorage, placed in URLs, or logged.
*/

const symptomCatalog = [
  { category: "General", items: ["Fever", "Cough", "Sore throat", "Fatigue"] },
  { category: "Head & stomach", items: ["Headache", "Dizziness", "Nausea"] },
  { category: "Warning signs", items: ["Breathing difficulty", "Chest pain"] }
];

/*
  Evaluation rules are deliberately conservative and are not clinically
  validated. They are rule labels for an educational tool, not diagnoses.
  - Emergency warning symptoms take precedence over all other rules.
  - Severe or prolonged combinations may indicate professional consultation.
  - Unclear or unsupported information should be handled conservatively.
  No external or internal clinical source is claimed in this application.
*/
const state = {
  step: 1,
  category: "All",
  selected: new Set(),
  details: {}
};

function navigate(page) {
  document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.page === page));
  const names = { overview:"Overview", assessment:"Symptom Assessment", care:"Find Nearby Care", information:"Healthcare Information", about:"About" };
  document.getElementById("breadcrumbCurrent").textContent = names[page];
  document.getElementById("breadcrumbParent").textContent = page === "overview" ? "Home" : "Information";
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("menuButton").setAttribute("aria-expanded","false");
  window.scrollTo({top:0, behavior:"smooth"});
}

document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
document.getElementById("menuButton").addEventListener("click", () => {
  const open = document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("menuButton").setAttribute("aria-expanded", String(open));
});

function setStep(step) {
  state.step = step;
  document.querySelectorAll(".assessment-step").forEach(panel => panel.classList.toggle("active", Number(panel.dataset.stepPanel) === step));
  document.querySelectorAll(".progress-step").forEach(button => {
    const value = Number(button.dataset.step);
    button.classList.toggle("active", value === step);
    button.classList.toggle("complete", value < step);
  });
  if (step === 2) renderSymptomDetails();
  if (step === 3) renderReview();
  document.querySelector(".assessment-heading").scrollIntoView({behavior:"smooth", block:"start"});
}

document.querySelectorAll(".progress-step").forEach(button => button.addEventListener("click", () => {
  const target = Number(button.dataset.step);
  if (target <= state.step) setStep(target);
}));
document.querySelectorAll(".next-step").forEach(button => button.addEventListener("click", () => {
  const next = Number(button.dataset.next);
  if (next === 2 && !validateSymptomSelection()) return;
  if (next === 3 && !validateQuickDetails()) return;
  setStep(next);
}));
document.querySelectorAll(".previous-step").forEach(button => button.addEventListener("click", () => setStep(Number(button.dataset.prev))));

function validateSymptomSelection() {
  document.getElementById("symptomsError").textContent = state.selected.size ? "" : "Select at least one symptom.";
  return state.selected.size > 0;
}

function validateQuickDetails() {
  const duration = document.querySelector('[name="duration"]')?.value || "";
  const severities = [...document.querySelectorAll(".severity-list select")].map(select => select.value);
  const error = document.getElementById("detailsError");
  const valid = Boolean(duration && severities.length && severities.every(Boolean));
  error.textContent = valid ? "" : "Choose a duration and severity for each symptom, or select “Not sure”.";
  return valid;
}

function renderCatalog() {
  const search = document.getElementById("symptomSearch").value.trim().toLowerCase();
  const catalog = document.getElementById("symptomCatalog");
  catalog.replaceChildren();
  symptomCatalog.forEach((group, groupIndex) => {
    if (state.category !== "All" && state.category !== group.category) return;
    const matches = group.items.filter(name => name.toLowerCase().includes(search));
    if (!matches.length) return;
    const details = document.createElement("details");
    details.className = "symptom-category";
    details.open = state.category === group.category || Boolean(search) || groupIndex === 0;
    const summary = document.createElement("summary");
    summary.textContent = group.category;
    details.append(summary);
    const options = document.createElement("div");
    options.className = "symptom-options";
    matches.forEach(name => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "symptom";
      input.value = name;
      input.checked = state.selected.has(name);
      input.addEventListener("change", () => {
        if (input.checked && state.selected.size >= 4) {
          input.checked = false;
          document.getElementById("symptomsError").textContent = "Choose up to 4 symptoms so the assessment stays focused.";
          return;
        }
        input.checked ? state.selected.add(name) : state.selected.delete(name);
        updateSymptomSelection();
      });
      const span = document.createElement("span");
      span.textContent = name;
      label.append(input, span);
      options.append(label);
    });
    details.append(options);
    catalog.append(details);
  });
  if (!catalog.children.length) {
    const empty = document.createElement("p");
    empty.className = "field-help";
    empty.textContent = "No matching symptoms. Try a shorter search.";
    catalog.append(empty);
  }
}

function updateSymptomSelection() {
  document.getElementById("symptomsError").textContent = "";
  document.getElementById("selectedCount").textContent = `${state.selected.size}/4`;
  const summary = document.getElementById("selectedSummary");
  summary.textContent = state.selected.size ? `Selected: ${Array.from(state.selected).join(", ")}` : "Choose 1–4 symptoms to continue.";
  [...document.querySelectorAll('input[name="symptom"]')].forEach(input => input.checked = state.selected.has(input.value));
  if (state.selected.size) document.getElementById("symptomsError").textContent = "";
}

function initSymptomControls() {
  const filter = document.getElementById("categoryFilter");
  ["All", ...symptomCatalog.map(group => group.category)].forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    if (category === "All") button.classList.add("active");
    button.addEventListener("click", () => {
      state.category = category;
      filter.querySelectorAll("button").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      renderCatalog();
    });
    filter.append(button);
  });
  document.getElementById("symptomSearch").addEventListener("input", renderCatalog);
  document.getElementById("clearSymptoms").addEventListener("click", () => {
    state.selected.clear();
    state.details = {};
    renderCatalog();
    updateSymptomSelection();
  });
  renderCatalog();
  updateSymptomSelection();
}

function makeSelect(label, name, options, selected = "") {
  const wrapper = document.createElement("label");
  wrapper.textContent = label;
  const select = document.createElement("select");
  select.name = name;
  options.forEach(option => {
    const item = document.createElement("option");
    item.value = option; item.textContent = option === "" ? "Select" : option;
    item.selected = option === selected;
    select.append(item);
  });
  wrapper.append(select);
  return wrapper;
}

function renderSymptomDetails() {
  const container = document.getElementById("symptomDetails");
  container.replaceChildren();
  if (!state.selected.size) {
    container.textContent = "No symptoms selected.";
    return;
  }
  const previous = state.details[Array.from(state.selected)[0]] || {};
  const card = document.createElement("section");
  card.className = "symptom-detail-card";
  const title = document.createElement("h3");
  title.textContent = `About ${state.selected.size === 1 ? "this symptom" : "these symptoms"}`;
  card.append(title);
  const grid = document.createElement("div");
  grid.className = "detail-grid";
  grid.append(
    makeSelect("How long have they been present?", "duration", ["","Less than a day","1–3 days","4–7 days","More than 7 days","Not sure"], previous.duration),
    makeSelect("Are they changing overall?", "progression", ["","Improving","Worsening","About the same","Not sure"], previous.progression)
  );
  card.append(grid);

  const severityList = document.createElement("div");
  severityList.className = "severity-list";
  state.selected.forEach(name => {
    const row = document.createElement("div");
    row.className = "severity-row";
    const symptom = document.createElement("strong");
    symptom.textContent = name;
    const severity = makeSelect("Severity", "severity", ["","Mild","Moderate","Severe","Not sure"], state.details[name]?.severity || "");
    severity.querySelector("select").dataset.symptom = name;
    row.append(symptom, severity);
    severityList.append(row);
  });
  card.append(severityList);

  if (state.selected.has("Breathing difficulty")) {
    const alert = document.createElement("label");
    alert.className = "breathing-alert";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.name = "breathingEmergency";
    check.checked = previous.breathingEmergency === "yes";
    alert.append(check);
    alert.append(document.createTextNode(" This is sudden, severe or rapidly worsening."));
    card.append(alert);
  }
  card.addEventListener("change", () => collectSharedDetails(card));
  container.append(card);
  collectSharedDetails(card);
  const error = document.createElement("p");
  error.className = "field-error";
  error.id = "detailsError";
  container.append(error);
}

function collectSharedDetails(card) {
  const shared = {
    duration: card.querySelector('[name="duration"]')?.value || "",
    progression: card.querySelector('[name="progression"]')?.value || "",
    breathingEmergency: card.querySelector('[name="breathingEmergency"]')?.checked ? "yes" : ""
  };
  state.selected.forEach(name => {
    state.details[name] = {
      ...shared,
      severity: card.querySelector(`[name="severity"][data-symptom="${CSS.escape(name)}"]`)?.value || ""
    };
  });
}

function renderReview() {
  const container = document.getElementById("reviewSections");
  const symptomNames = Array.from(state.selected);
  const detailRows = symptomNames.map(name => {
    const detail = state.details[name] || {};
    const parts = [detail.duration, detail.progression, detail.severity].filter(Boolean);
    return `<li><strong>${name}:</strong> ${parts.length ? parts.join(", ") : "Details not provided"}</li>`;
  }).join("");
  container.innerHTML = `
    <article class="review-section"><div class="review-section-head"><h3>Selected symptoms</h3><button type="button" data-edit="1">Edit</button></div><p>${symptomNames.join(", ")}</p></article>
    <article class="review-section"><div class="review-section-head"><h3>Quick details</h3><button type="button" data-edit="2">Edit</button></div><ul>${detailRows}</ul></article>
    <article class="review-section wide"><div class="review-section-head"><h3>Additional information</h3><button type="button" data-edit="2">Edit</button></div><p>${escapeText(document.getElementById("additionalInfo").value.trim()) || "None provided"}</p></article>`;
  container.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => setStep(Number(button.dataset.edit))));
}

function escapeText(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function evaluateAssessment() {
  const symptoms = Array.from(state.selected);
  const details = state.details;
  const emergencyReasons = [];

  symptoms.forEach(name => {
    if (name === "Chest pain") emergencyReasons.push("Chest pain was selected as a potential warning sign.");
  });
  if (details["Breathing difficulty"]?.breathingEmergency === "yes" || (symptoms.includes("Breathing difficulty") && details["Breathing difficulty"]?.severity === "Severe")) {
    emergencyReasons.push("Sudden, severe or rapidly worsening breathing difficulty was reported.");
  }

  let category, title, explanation, nextSteps, why;
  if (emergencyReasons.length) {
    category = "urgent";
    title = "Urgent medical attention";
    explanation = "The information provided includes a potential emergency warning sign.";
    why = emergencyReasons.join(" ");
    nextSteps = [
      "Seek immediate medical assistance or call your local emergency number.",
      "Do not wait for this application to provide more guidance.",
      "If possible, stay with another person and avoid driving yourself.",
      "Share the symptom summary below with the medical team."
    ];
  } else {
    const severe = symptoms.some(name => details[name]?.severity === "Severe");
    const prolonged = symptoms.some(name => ["More than 7 days","4–7 days"].includes(details[name]?.duration));
    const worsening = symptoms.some(name => details[name]?.progression === "Worsening");
    const uncertain = symptoms.some(name =>
      !details[name]?.duration ||
      !details[name]?.severity ||
      details[name]?.duration === "Not sure" ||
      details[name]?.severity === "Not sure"
    );

    if (severe || prolonged || worsening || uncertain) {
      category = "consultation";
      title = "Professional medical consultation";
      explanation = "The reported details indicate that professional medical assessment may be appropriate.";
      const reasons = [];
      if (severe) reasons.push("A symptom was reported as severe.");
      if (prolonged) reasons.push("A symptom was reported as lasting several days.");
      if (worsening) reasons.push("A symptom was reported as worsening.");
      if (uncertain) reasons.push("Some symptom details were not provided.");
      why = reasons.join(" ");
      nextSteps = [
        "Contact a qualified healthcare professional or local medical service.",
        "Describe the symptoms, start time, duration and any progression.",
        "Seek more urgent care if symptoms become severe, worsen suddenly or new warning signs appear.",
        "Use the consultation summary below to prepare for the conversation."
      ];
    } else {
      category = "general";
      title = "General guidance";
      explanation = "No emergency warning sign was selected, but this tool cannot confirm that symptoms are medically safe.";
      why = "The selected answers did not trigger the application's urgent or consultation rules.";
      nextSteps = [
        "Monitor the symptoms and note whether they improve or change.",
        "Use ordinary supportive measures appropriate to how you feel and follow local health advice.",
        "Arrange professional advice if symptoms persist, recur or concern you.",
        "Escalate to urgent care if a serious new warning sign develops."
      ];
    }
  }
  renderResult(category,title,explanation,why,nextSteps);
}

function renderResult(category,title,explanation,why,nextSteps) {
  const panel = document.getElementById("resultPanel");
  const symptomNames = Array.from(state.selected);
  const summaryRows = symptomNames.map(name => {
    const detail = state.details[name] || {};
    return `<div><strong>${name}</strong><span>${[detail.duration || "Duration not provided", detail.severity || "Severity not provided", detail.progression || "Progression not provided"].join(" · ")}</span></div>`;
  }).join("");
  const additional = document.getElementById("additionalInfo").value.trim();
  const consultationText = [
    "Symptom summary",
    `Symptoms: ${symptomNames.join(", ")}`,
    ...symptomNames.map(name => {
      const d = state.details[name] || {};
      return `${name}: duration ${d.duration || "not provided"}; progression ${d.progression || "not provided"}; severity ${d.severity || "not provided"}`;
    }),
    `Additional information: ${additional || "none provided"}`
  ].join("\n");

  panel.hidden = false;
  panel.innerHTML = `
    <header class="result-header ${category}"><span>GUIDANCE OUTCOME</span><h2>${title}</h2><p>${explanation}</p></header>
    <div class="result-body">
      <section class="result-section"><h3>Why this guidance was shown</h3><p>${escapeText(why)}</p></section>
      <section class="result-section"><h3>Symptom summary</h3><div class="symptom-summary-grid">${summaryRows}</div></section>
      <section class="result-section"><h3>What to do next</h3><ul>${nextSteps.map(item => `<li>${item}</li>`).join("")}</ul>${category === "consultation" ? '<button type="button" class="secondary-button result-care-button" id="findCareFromResult">Find nearby care</button>' : ""}</section>
      <section class="result-section"><h3>Prepare for a consultation</h3><pre class="consultation-summary" id="consultationSummary">${escapeText(consultationText)}</pre><div class="result-actions"><button type="button" class="primary-button" id="copySummary">Copy summary</button><button type="button" class="secondary-button" id="printSummary">Print summary</button></div></section>
      <section class="result-section"><p class="result-disclaimer">This application provides preliminary educational guidance only. It does not diagnose medical conditions, replace professional medical advice or prescribe treatment.</p></section>
    </div>`;
  document.getElementById("assessmentShell").classList.add("result-mode");
  document.getElementById("copySummary").addEventListener("click", async event => {
    try {
      await navigator.clipboard.writeText(consultationText);
      event.currentTarget.textContent = "Copied";
    } catch (_) {
      const range = document.createRange();
      range.selectNode(document.getElementById("consultationSummary"));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      event.currentTarget.textContent = "Text selected";
    }
  });
  document.getElementById("printSummary").addEventListener("click", () => window.print());
  document.getElementById("findCareFromResult")?.addEventListener("click", () => navigate("care"));
  panel.setAttribute("tabindex","-1");
  panel.focus();
}

document.getElementById("evaluateButton").addEventListener("click", evaluateAssessment);

function resetAssessment() {
  document.getElementById("assessmentForm").reset();
  state.selected.clear();
  state.details = {};
  state.category = "All";
  document.getElementById("symptomSearch").value = "";
  document.getElementById("additionalInfo").value = "";
  document.querySelectorAll(".field-error").forEach(error => error.textContent = "");
  document.getElementById("categoryFilter").querySelectorAll("button").forEach((button,index) => button.classList.toggle("active", index === 0));
  document.getElementById("resultPanel").hidden = true;
  document.getElementById("resultPanel").replaceChildren();
  document.getElementById("assessmentShell").classList.remove("result-mode");
  renderCatalog();
  updateSymptomSelection();
  setStep(1);
}
document.getElementById("resetAssessmentTop").addEventListener("click", resetAssessment);

initSymptomControls();

const careSearchForm = document.getElementById("careSearchForm");
document.getElementById("careLocation").addEventListener("input", () => {
  document.getElementById("careError").textContent = "";
  document.getElementById("careResult").replaceChildren();
});
careSearchForm.addEventListener("submit", event => {
  event.preventDefault();
  const location = document.getElementById("careLocation").value.trim();
  if (!location) {
    document.getElementById("careError").textContent = "Enter a city, neighborhood or postal code.";
    return;
  }
  document.getElementById("careError").textContent = "";
  showMapSearch(`doctor clinic near ${location}`, location);
});

document.getElementById("useLocation").addEventListener("click", () => {
  const error = document.getElementById("locationError");
  error.textContent = "";
  if (!navigator.geolocation) {
    error.textContent = "Location access is not available in this browser. Search by city or postal code instead.";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const { latitude, longitude } = position.coords;
      showMapSearch(`doctor clinic near ${latitude},${longitude}`, "your current location");
    },
    locationError => {
      const messages = {
        1: "Location permission was not granted. You can search by city or postal code instead.",
        2: "Your location could not be determined. Try searching by city or postal code.",
        3: "Location lookup timed out. Try again or search by city or postal code."
      };
      error.textContent = messages[locationError.code] || "Location lookup failed. Search by city or postal code instead.";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
});

function showMapSearch(query, description) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  const result = document.getElementById("careResult");
  result.replaceChildren();

  const message = document.createElement("p");
  message.textContent = `Ready to search for doctors and clinics near ${description}. Your symptom answers are not part of this search.`;
  const link = document.createElement("a");
  link.className = "primary-button map-link";
  link.href = url.toString();
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Open Google Maps results";
  const note = document.createElement("small");
  note.textContent = "Google Maps may receive the search area when you open the results.";
  result.append(message, link, note);
}
