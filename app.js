/*
  ImpactHub uses one in-memory assessment state. No symptom details are sent,
  stored in localStorage/sessionStorage, placed in URLs, or logged.
*/

const symptomCatalog = [
  { category: "General symptoms", items: [
    ["Fever","Fever"], ["Fatigue","Fatigue"], ["Weakness","Weakness"], ["Chills","Chills"],
    ["Body aches","Body aches"], ["Loss of appetite","Loss of appetite"]
  ]},
  { category: "Respiratory symptoms", items: [
    ["Cough","Cough"], ["Sore throat","Sore throat"], ["Nasal congestion","Nasal congestion"],
    ["Runny nose","Runny nose"], ["Shortness of breath","Shortness of breath"], ["Wheezing","Wheezing"]
  ]},
  { category: "Head and neurological", items: [
    ["Headache","Headache"], ["Dizziness","Dizziness"], ["Light-headedness","Light-headedness"],
    ["Visual disturbances","Visual disturbances"], ["Confusion","Confusion"]
  ]},
  { category: "Digestive symptoms", items: [
    ["Nausea","Nausea"], ["Vomiting","Vomiting"], ["Diarrhoea","Diarrhoea"],
    ["Abdominal discomfort","Abdominal discomfort"]
  ]},
  { category: "Cardiovascular symptoms", items: [
    ["Chest discomfort","Chest discomfort"], ["Palpitations","Palpitations"], ["Fainting","Fainting"],
    ["Swelling in the legs","Swelling in the legs"]
  ]},
  { category: "Skin symptoms", items: [
    ["Rash","Rash"], ["Itching","Itching"], ["Swelling","Swelling"], ["Skin irritation","Skin irritation"]
  ]},
  { category: "Other", items: [
    ["Joint discomfort","Joint discomfort"], ["Back discomfort","Back discomfort"], ["Muscle pain","Muscle pain"]
  ]}
];

/*
  Evaluation rules are deliberately conservative and are not clinically
  validated. They are rule labels for an educational tool, not diagnoses.
  - Emergency warning symptoms take precedence over all other rules.
  - Severe or prolonged combinations may indicate professional consultation.
  - Unclear or unsupported information should be handled conservatively.
  No external or internal clinical source is claimed in this application.
*/
const safetyRules = [
  { symptoms: ["Chest discomfort", "Fainting", "Confusion"], label: "Potential emergency warning sign" },
  { symptoms: ["Shortness of breath"], detailName: "breathingEmergency", detailValue: "yes", label: "Serious breathing warning sign" }
];

const state = {
  step: 1,
  category: "All",
  selected: new Set(),
  details: {}
};

function navigate(page) {
  document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.page === page));
  const names = { overview:"Overview", assessment:"Symptom Assessment", energy:"Clean Energy", information:"Healthcare Information", about:"About" };
  document.getElementById("breadcrumbCurrent").textContent = names[page];
  document.getElementById("breadcrumbParent").textContent = page === "overview" ? "Home" : "Information";
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("menuButton").setAttribute("aria-expanded","false");
  window.scrollTo({top:0, behavior:"smooth"});
  if (page === "energy") requestAnimationFrame(drawEnergyChart);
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
  if (step === 3) renderSymptomDetails();
  if (step === 4) renderReview();
  document.querySelector(".assessment-heading").scrollIntoView({behavior:"smooth", block:"start"});
}

document.querySelectorAll(".progress-step").forEach(button => button.addEventListener("click", () => {
  const target = Number(button.dataset.step);
  if (target <= state.step) setStep(target);
}));
document.querySelectorAll(".next-step").forEach(button => button.addEventListener("click", () => {
  const next = Number(button.dataset.next);
  if (next === 2 && !validatePatientDetails()) return;
  if (next === 3 && !validateSymptomSelection()) return;
  setStep(next);
}));
document.querySelectorAll(".previous-step").forEach(button => button.addEventListener("click", () => setStep(Number(button.dataset.prev))));

function validatePatientDetails() {
  const age = document.querySelector('input[name="age"]:checked');
  document.getElementById("ageError").textContent = age ? "" : "Select an age range.";
  return Boolean(age);
}

function validateSymptomSelection() {
  document.getElementById("symptomsError").textContent = state.selected.size ? "" : "Select at least one symptom.";
  return state.selected.size > 0;
}

function renderCatalog() {
  const search = document.getElementById("symptomSearch").value.trim().toLowerCase();
  const catalog = document.getElementById("symptomCatalog");
  catalog.replaceChildren();
  symptomCatalog.forEach((group, groupIndex) => {
    if (state.category !== "All" && state.category !== group.category) return;
    const matches = group.items.filter(([name]) => name.toLowerCase().includes(search));
    if (!matches.length) return;
    const details = document.createElement("details");
    details.className = "symptom-category";
    details.open = state.category === group.category || !search ? false : true;
    const summary = document.createElement("summary");
    summary.textContent = group.category;
    details.append(summary);
    const options = document.createElement("div");
    options.className = "symptom-options";
    matches.forEach(([name]) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "symptom";
      input.value = name;
      input.checked = state.selected.has(name);
      input.addEventListener("change", () => {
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
}

function updateSymptomSelection() {
  document.getElementById("selectedCount").textContent = state.selected.size;
  const summary = document.getElementById("selectedSummary");
  summary.textContent = state.selected.size ? `Selected: ${Array.from(state.selected).join(", ")}` : "No symptoms selected.";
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
  state.selected.forEach(name => {
    const previous = state.details[name] || {};
    const card = document.createElement("section");
    card.className = "symptom-detail-card";
    const title = document.createElement("h3");
    title.textContent = name;
    card.append(title);
    const grid = document.createElement("div");
    grid.className = "detail-grid";
    const onset = makeSelect("When did it begin?", "onset", ["","Within the past 24 hours","1–3 days ago","4–7 days ago","More than 7 days ago"], previous.onset);
    const duration = makeSelect("How long has it been present?", "duration", ["","Less than 24 hours","1–3 days","4–7 days","More than 7 days","It comes and goes"], previous.duration);
    const progression = makeSelect("Is it changing?", "progression", ["","Improving","Worsening","Unchanged","Unsure"], previous.progression);
    const severity = makeSelect("How severe does it feel?", "severity", ["","Mild","Moderate","Severe"], previous.severity);
    const pattern = makeSelect("Is it constant or intermittent?", "pattern", ["","Constant","It comes and goes","Unsure"], previous.pattern);
    grid.append(onset,duration,progression,severity,pattern);
    const trigger = document.createElement("label");
    trigger.className = "detail-full";
    trigger.textContent = "What makes it better or worse?";
    const triggerInput = document.createElement("input");
    triggerInput.type = "text";
    triggerInput.name = "trigger";
    triggerInput.value = previous.trigger || "";
    trigger.append(triggerInput);
    grid.append(trigger);

    if (name === "Fever") {
      const temp = makeSelect("Was a temperature measured?", "temperature", ["","Not measured","Below 38°C / 100.4°F","38°C / 100.4°F or higher","Unsure"], previous.temperature);
      temp.className = "";
      grid.append(temp);
    }
    card.append(grid);

    if (name === "Shortness of breath") {
      const alert = document.createElement("label");
      alert.className = "breathing-alert";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.name = "breathingEmergency";
      check.checked = previous.breathingEmergency === "yes";
      alert.append(check);
      alert.append(document.createTextNode(" I have sudden, severe or rapidly worsening shortness of breath."));
      card.append(alert);
    }
    card.addEventListener("change", () => collectSymptomDetails(name, card));
    card.addEventListener("input", () => collectSymptomDetails(name, card));
    container.append(card);
  });
  if (!state.selected.size) container.textContent = "No symptoms selected.";
}

function collectSymptomDetails(name, card) {
  state.details[name] = {
    onset: card.querySelector('[name="onset"]')?.value || "",
    duration: card.querySelector('[name="duration"]')?.value || "",
    progression: card.querySelector('[name="progression"]')?.value || "",
    severity: card.querySelector('[name="severity"]')?.value || "",
    pattern: card.querySelector('[name="pattern"]')?.value || "",
    trigger: card.querySelector('[name="trigger"]')?.value || "",
    temperature: card.querySelector('[name="temperature"]')?.value || "",
    breathingEmergency: card.querySelector('[name="breathingEmergency"]')?.checked ? "yes" : ""
  };
}

function getPatientContext() {
  const age = document.querySelector('input[name="age"]:checked')?.value || "";
  const history = [...document.querySelectorAll('input[name="history"]:checked')].map(input => input.value);
  const pregnancy = document.querySelector('input[name="pregnancy"]:checked')?.value || "";
  return { age, history, pregnancy };
}

function renderReview() {
  const container = document.getElementById("reviewSections");
  const context = getPatientContext();
  const symptomNames = Array.from(state.selected);
  const detailRows = symptomNames.map(name => {
    const detail = state.details[name] || {};
    const parts = [detail.duration, detail.progression, detail.severity].filter(Boolean);
    return `<li><strong>${name}:</strong> ${parts.length ? parts.join(", ") : "Details not provided"}</li>`;
  }).join("");
  container.innerHTML = `
    <article class="review-section"><div class="review-section-head"><h3>Patient details</h3><button type="button" data-edit="1">Edit</button></div><p><strong>Age:</strong> ${context.age || "Not provided"}<br><strong>Relevant history:</strong> ${context.history.length ? context.history.join(", ") : "None stated"}<br><strong>Pregnancy context:</strong> ${context.pregnancy || "Not provided"}</p></article>
    <article class="review-section"><div class="review-section-head"><h3>Selected symptoms</h3><button type="button" data-edit="2">Edit</button></div><p>${symptomNames.join(", ")}</p></article>
    <article class="review-section wide"><div class="review-section-head"><h3>Symptom details</h3><button type="button" data-edit="3">Edit</button></div><ul>${detailRows}</ul></article>
    <article class="review-section wide"><div class="review-section-head"><h3>Additional information</h3><button type="button" data-edit="3">Edit</button></div><p>${escapeText(document.getElementById("additionalInfo").value.trim()) || "None provided"}</p></article>`;
  container.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => setStep(Number(button.dataset.edit))));
}

function escapeText(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function evaluateAssessment() {
  const symptoms = Array.from(state.selected);
  const context = getPatientContext();
  const details = state.details;
  const emergencyReasons = [];

  symptoms.forEach(name => {
    if (["Chest discomfort","Fainting","Confusion"].includes(name)) emergencyReasons.push(`${name} is a potential emergency warning sign.`);
  });
  if (details["Shortness of breath"]?.breathingEmergency === "yes") emergencyReasons.push("Sudden, severe or rapidly worsening shortness of breath was reported.");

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
    const uncertain = symptoms.some(name => !details[name]?.duration && !details[name]?.severity);
    const vulnerable = context.age === "Under 18" || context.age === "65 or older" || context.pregnancy === "Pregnant or could be pregnant";

    if (severe || prolonged || worsening || uncertain || vulnerable || context.history.length) {
      category = "consultation";
      title = "Professional medical consultation";
      explanation = "The reported details indicate that professional medical assessment may be appropriate.";
      const reasons = [];
      if (severe) reasons.push("A symptom was reported as severe.");
      if (prolonged) reasons.push("A symptom was reported as lasting several days.");
      if (worsening) reasons.push("A symptom was reported as worsening.");
      if (uncertain) reasons.push("Some symptom details were not provided.");
      if (vulnerable) reasons.push("A relevant age or pregnancy context was provided.");
      if (context.history.length) reasons.push("Relevant medical-history context was provided.");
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
  const context = getPatientContext();
  const additional = document.getElementById("additionalInfo").value.trim();
  const consultationText = [
    "Symptom summary",
    `Symptoms: ${symptomNames.join(", ")}`,
    ...symptomNames.map(name => {
      const d = state.details[name] || {};
      return `${name}: onset ${d.onset || "not provided"}; duration ${d.duration || "not provided"}; progression ${d.progression || "not provided"}; severity ${d.severity || "not provided"}; pattern ${d.pattern || "not provided"}${d.trigger ? `; trigger: ${d.trigger}` : ""}`;
    }),
    `Age range: ${context.age || "not provided"}`,
    `Relevant medical history: ${context.history.length ? context.history.join(", ") : "none stated"}`,
    `Pregnancy context: ${context.pregnancy || "not provided"}`,
    `Additional information: ${additional || "none provided"}`
  ].join("\n");

  panel.hidden = false;
  panel.innerHTML = `
    <header class="result-header ${category}"><span>GUIDANCE OUTCOME</span><h2>${title}</h2><p>${explanation}</p></header>
    <div class="result-body">
      <section class="result-section"><h3>Why this guidance was shown</h3><p>${escapeText(why)}</p></section>
      <section class="result-section"><h3>Symptom summary</h3><div class="symptom-summary-grid">${summaryRows}</div></section>
      <section class="result-section"><h3>What to do next</h3><ul>${nextSteps.map(item => `<li>${item}</li>`).join("")}</ul></section>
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

/* Clean energy module retained, with the same clinical app visual language. */
const energyData = {
  solar:{name:"Solar",color:"#df9d43",generation:[7.8,8.3,8.9,9.4,9.8,10.2,10.7,10.5,9.9,9.2,8.6,8.1],jobs:1010,co2Factor:.44,careers:["Solar panel technicians","PV system designers"]},
  wind:{name:"Wind",color:"#3972a8",generation:[6.2,6.5,6.8,7.1,7.4,7.7,7.9,8.0,7.6,7.2,6.8,6.5],jobs:760,co2Factor:.43,careers:["Wind turbine technicians","Renewable engineers"]},
  hydro:{name:"Hydro",color:"#267b75",generation:[6.8,7.0,7.1,7.2,7.5,7.8,8.1,8.3,8.0,7.7,7.4,7.2],jobs:640,co2Factor:.46,careers:["Plant operators","Hydrology specialists"]}
};
const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
let selectedSector="all";
const sum = values => values.reduce((total,value)=>total+value,0);
function activeSectors(){return selectedSector==="all"?Object.keys(energyData):[selectedSector];}
document.querySelectorAll(".sector-filter button").forEach(button=>button.addEventListener("click",()=>{
  selectedSector=button.dataset.sector;
  document.querySelectorAll(".sector-filter button").forEach(item=>item.classList.remove("active"));
  button.classList.add("active");
  updateEnergyDashboard();
}));
function updateEnergyDashboard(){
  const sectors=activeSectors(),totals={};
  let totalEnergy=0,totalJobs=0,totalCo2=0;
  sectors.forEach(key=>{totals[key]=sum(energyData[key].generation);totalEnergy+=totals[key];totalJobs+=energyData[key].jobs;totalCo2+=totals[key]*energyData[key].co2Factor;});
  const leading=sectors.reduce((best,key)=>totals[key]>totals[best]?key:best,sectors[0]);
  document.getElementById("kpiEnergy").textContent=`${totalEnergy.toFixed(1)} GWh`;
  document.getElementById("kpiContribution").textContent=sectors.length===1?`${energyData[leading].name} 100%`:`${energyData[leading].name} ${Math.round(totals[leading]/totalEnergy*100)}%`;
  document.getElementById("kpiCo2").textContent=`${totalCo2.toFixed(1)} kt`;
  document.getElementById("kpiJobs").textContent=totalJobs.toLocaleString();
  document.getElementById("impactValue").textContent=totalCo2.toFixed(1);
  document.getElementById("energyLegend").innerHTML=sectors.map(key=>`<span><i style="background:${energyData[key].color}"></i>${energyData[key].name}</span>`).join("");
  drawEnergyChart();
  document.getElementById("jobsChart").innerHTML=sectors.map(key=>{
    const sector=energyData[key],max=Math.max(...sectors.map(item=>energyData[item].jobs));
    return `<div class="bar-row"><span>${sector.name}</span><div class="bar-track"><div class="bar-fill" style="width:${sector.jobs/max*100}%;background:${sector.color}"></div></div><strong>${sector.jobs.toLocaleString()}</strong></div>`;
  }).join("");
  document.getElementById("careerList").innerHTML=sectors.flatMap(key=>energyData[key].careers).map(career=>`<span>${career}</span>`).join("");
  document.getElementById("impactExplanation").textContent=sectors.length===1?`${energyData[leading].name} generation totals ${totalEnergy.toFixed(1)} GWh and estimates ${totalCo2.toFixed(1)} kt CO2 avoided using an illustrative factor.`:"Illustrative sector-specific factors estimate avoided emissions from the combined generation values.";
  const jobLeader=sectors.reduce((best,key)=>energyData[key].jobs>energyData[best].jobs?key:best,sectors[0]);
  document.getElementById("insights").innerHTML=`<div class="insight"><strong>${energyData[leading].name}</strong> has the largest selected generation contribution.</div><div class="insight"><strong>${energyData[jobLeader].name}</strong> has the highest illustrated employment estimate.</div><div class="insight"><strong>${leading}</strong> is the leading sector in this view.</div>`;
}
function drawEnergyChart(){
  const canvas=document.getElementById("energyChart");
  if(!canvas||!canvas.closest(".page").classList.contains("active"))return;
  const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;
  const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);
  const width=rect.width,height=rect.height,pad={left:34,right:12,top:12,bottom:24},chartWidth=width-pad.left-pad.right,chartHeight=height-pad.top-pad.bottom;
  ctx.clearRect(0,0,width,height);ctx.font="9px Segoe UI";ctx.fillStyle="#8a96a3";ctx.textAlign="right";
  for(let i=0;i<=4;i++){const y=pad.top+chartHeight*i/4;ctx.strokeStyle="#edf1f4";ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(width-pad.right,y);ctx.stroke();ctx.fillText(String(12-i*3),pad.left-7,y+3);}
  ctx.textAlign="center";months.forEach((month,i)=>ctx.fillText(month,pad.left+chartWidth*i/11,height-5));
  activeSectors().forEach(key=>{const sector=energyData[key];ctx.strokeStyle=sector.color;ctx.lineWidth=2.2;ctx.beginPath();sector.generation.forEach((value,i)=>{const x=pad.left+chartWidth*i/11,y=pad.top+chartHeight*(1-value/12);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});ctx.stroke();});
}
window.addEventListener("resize",()=>{if(document.getElementById("page-energy").classList.contains("active"))drawEnergyChart();});
updateEnergyDashboard();
