const energyData = {
  solar: { name: "Solar", color: "#e3a64a", generation: [7.8,8.3,8.9,9.4,9.8,10.2,10.7,10.5,9.9,9.2,8.6,8.1], jobs: 1010, co2Factor: 0.44, careers: ["Solar panel technicians", "PV system designers"] },
  wind: { name: "Wind", color: "#4d7eb7", generation: [6.2,6.5,6.8,7.1,7.4,7.7,7.9,8.0,7.6,7.2,6.8,6.5], jobs: 760, co2Factor: 0.43, careers: ["Wind turbine technicians", "Renewable engineers"] },
  hydro: { name: "Hydro", color: "#16856b", generation: [6.8,7.0,7.1,7.2,7.5,7.8,8.1,8.3,8.0,7.7,7.4,7.2], jobs: 640, co2Factor: 0.46, careers: ["Plant operators", "Hydrology specialists"] }
};
const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
let selectedSector = "all";

function sum(values) { return values.reduce((total, value) => total + value, 0); }
function formatOne(value) { return value.toFixed(1); }
function activeSectors() {
  return selectedSector === "all" ? Object.keys(energyData) : [selectedSector];
}

function navigate(page) {
  document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
  document.querySelectorAll(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.page === page));
  const titles = { overview: "Overview", energy: "Clean Energy & Jobs", health: "Symptom Checker", impact: "Project Impact", about: "About the Project" };
  document.getElementById("breadcrumbCurrent").textContent = titles[page];
  document.getElementById("breadcrumbParent").textContent = page === "overview" ? "Workspace" : "Modules";
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("menuButton").setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "energy") requestAnimationFrame(drawEnergyChart);
}

document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.page)));
document.getElementById("menuButton").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  const open = sidebar.classList.toggle("open");
  document.getElementById("menuButton").setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".sector-filter button").forEach(button => {
  button.addEventListener("click", () => {
    selectedSector = button.dataset.sector;
    document.querySelectorAll(".sector-filter button").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    updateEnergyDashboard();
  });
});

function updateEnergyDashboard() {
  const sectors = activeSectors();
  const totals = {};
  let totalEnergy = 0, totalJobs = 0, totalCo2 = 0;

  sectors.forEach(key => {
    const sector = energyData[key];
    totals[key] = sum(sector.generation);
    totalEnergy += totals[key];
    totalJobs += sector.jobs;
    totalCo2 += totals[key] * sector.co2Factor;
  });

  const leading = sectors.reduce((best, key) => totals[key] > totals[best] ? key : best, sectors[0]);
  document.getElementById("kpiEnergy").textContent = `${formatOne(totalEnergy)} GWh`;
  document.getElementById("kpiContribution").textContent = sectors.length === 1
    ? `${energyData[leading].name} 100%`
    : `${energyData[leading].name} ${Math.round(totals[leading] / totalEnergy * 100)}%`;
  document.getElementById("kpiCo2").textContent = `${formatOne(totalCo2)} kt`;
  document.getElementById("kpiJobs").textContent = totalJobs.toLocaleString();
  document.getElementById("overviewEnergy").textContent = formatOne(totalEnergy);
  document.getElementById("overviewJobs").textContent = totalJobs.toLocaleString();

  const legend = document.getElementById("energyLegend");
  legend.innerHTML = sectors.map(key => `<span><i style="background:${energyData[key].color}"></i>${energyData[key].name}</span>`).join("");
  drawEnergyChart();
  updateJobsChart(sectors, totalJobs);
  updateEnvironmentalImpact(sectors, totalCo2, leading);
  updateInsights(sectors, totals, leading);
}

function drawEnergyChart() {
  const canvas = document.getElementById("energyChart");
  if (!canvas || !canvas.closest(".page").classList.contains("active")) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const width = rect.width, height = rect.height;
  const pad = { left: 34, right: 12, top: 12, bottom: 24 };
  const chartWidth = width - pad.left - pad.right, chartHeight = height - pad.top - pad.bottom;
  ctx.clearRect(0, 0, width, height);
  ctx.font = "9px Segoe UI";
  ctx.fillStyle = "#8a96a3";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + chartHeight * i / 4;
    ctx.strokeStyle = "#edf1f4";
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
    ctx.fillText(String(12 - i * 3), pad.left - 7, y + 3);
  }
  ctx.textAlign = "center";
  months.forEach((month, i) => {
    const x = pad.left + chartWidth * i / 11;
    ctx.fillText(month, x, height - 5);
  });

  activeSectors().forEach(key => {
    const sector = energyData[key];
    ctx.strokeStyle = sector.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    sector.generation.forEach((value, i) => {
      const x = pad.left + chartWidth * i / 11;
      const y = pad.top + chartHeight * (1 - value / 12);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
  });
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const i = Math.max(0, Math.min(11, Math.round((x - pad.left) / chartWidth * 11)));
    canvas.title = activeSectors().map(key => `${energyData[key].name}: ${energyData[key].generation[i]} GWh`).join(" · ");
  };
}

function updateJobsChart(sectors, totalJobs) {
  const chart = document.getElementById("jobsChart");
  const max = Math.max(...sectors.map(key => energyData[key].jobs));
  chart.innerHTML = sectors.map(key => {
    const sector = energyData[key];
    return `<div class="bar-row"><span>${sector.name}</span><div class="bar-track"><div class="bar-fill" style="width:${sector.jobs / max * 100}%;background:${sector.color}"></div></div><strong>${sector.jobs.toLocaleString()}</strong></div>`;
  }).join("");

  const careers = sectors.flatMap(key => energyData[key].careers);
  document.getElementById("careerList").innerHTML = careers.map(career => `<span>${career}</span>`).join("");
}

function updateEnvironmentalImpact(sectors, totalCo2, leading) {
  const ring = document.getElementById("impactRing");
  const title = document.getElementById("impactTitle");
  const explanation = document.getElementById("impactExplanation");
  document.getElementById("impactValue").textContent = formatOne(totalCo2);
  ring.style.borderColor = sectors.length === 1 ? energyData[leading].color : "#dceae5";
  title.textContent = sectors.length === 1 ? `${energyData[leading].name} sector impact` : "Combined sector impact";
  explanation.textContent = sectors.length === 1
    ? `Estimated as ${formatOne(sum(energyData[leading].generation) * energyData[leading].co2Factor)} kt CO2 from ${formatOne(sum(energyData[leading].generation))} GWh using the sector's illustrative factor.`
    : `Estimated from 124.8 GWh of combined demo generation using sector-specific illustrative avoided-emissions factors of 0.43–0.46 kt per GWh.`;
}

function updateInsights(sectors, totals, leading) {
  const insights = [];
  const jobLeader = sectors.reduce((best, key) => energyData[key].jobs > energyData[best].jobs ? key : best, sectors[0]);
  const first = sectors.map(key => sum(energyData[key].generation.slice(0, 3)));
  const last = sectors.map(key => sum(energyData[key].generation.slice(-3)));
  const change = (sum(last) - sum(first)) / sum(first) * 100;
  const highImpact = sectors.reduce((best, key) => totals[key] * energyData[key].co2Factor > totals[best] * energyData[best].co2Factor ? key : best, sectors[0]);

  insights.push(`<div class="insight"><strong>${energyData[leading].name}</strong><span>contributes the largest share of generation in the current view.</span></div>`);
  insights.push(`<div class="insight"><strong>${energyData[jobLeader].name}</strong><span>has the highest illustrated employment estimate.</span></div>`);
  insights.push(`<div class="insight"><strong>${change >= 0 ? "+" : ""}${formatOne(change)}%</strong><span>change from the first quarter to the final quarter of the demo year.</span></div>`);
  insights.push(`<div class="insight"><strong>${energyData[highImpact].name}</strong><span>contributes the largest estimated emissions reduction in this selection.</span></div>`);
  document.getElementById("insights").innerHTML = insights.join("");
}

window.addEventListener("resize", () => {
  if (document.getElementById("page-energy").classList.contains("active")) drawEnergyChart();
});

const symptomForm = document.getElementById("symptomForm");
symptomForm.addEventListener("submit", event => {
  event.preventDefault();
  const selected = [...symptomForm.querySelectorAll('input[name="symptom"]:checked')].map(input => input.value);
  const duration = document.getElementById("duration").value;
  const severity = document.getElementById("severity").value;
  let valid = true;
  document.getElementById("symptomError").textContent = "";
  document.getElementById("durationError").textContent = "";
  document.getElementById("severityError").textContent = "";
  if (!selected.length) { document.getElementById("symptomError").textContent = "Select at least one symptom."; valid = false; }
  if (!duration) { document.getElementById("durationError").textContent = "Choose a duration."; valid = false; }
  if (!severity) { document.getElementById("severityError").textContent = "Choose a severity."; valid = false; }
  if (!valid) return;
  evaluateSymptoms(selected, severity, duration);
});

symptomForm.addEventListener("reset", () => {
  setTimeout(() => {
    document.querySelectorAll(".field-error").forEach(error => error.textContent = "");
    document.getElementById("resultPanel").innerHTML = `<div class="result-empty"><div class="result-icon"><svg viewBox="0 0 32 32"><path d="M16 28c7 0 12-5 12-12S23 4 16 4 4 9 4 16s5 12 12 12z"/><path d="M16 9v8l5 3"/></svg></div><h2>Ready for an assessment</h2><p>Complete the form to receive educational next-step guidance.</p><div class="notice"><strong>Important</strong><span>This tool does not diagnose conditions or prescribe medication.</span></div></div>`;
  }, 0);
});

function evaluateSymptoms(symptoms, severity, duration) {
  const emergency = symptoms.includes("Chest pain") || symptoms.includes("Breathing difficulty");
  const prolonged = duration === "over7";
  const severe = severity === "severe";
  let category, title, summary, actions;

  if (emergency) {
    category = "urgent"; title = "Urgent medical attention";
    summary = "Chest pain or significant breathing difficulty can be an emergency warning sign.";
    actions = ["Seek immediate medical assistance or call your local emergency number.", "Do not delay care while waiting for this tool to provide more guidance.", "Ask another person to remain with you if possible."];
  } else if (severe || prolonged || (severity === "moderate" && ["Dizziness","Fever","Nausea"].some(item => symptoms.includes(item)))) {
    category = "consultation"; title = "Medical consultation";
    summary = "Your combination of symptoms, severity or duration may benefit from assessment by a qualified healthcare professional.";
    actions = ["Contact a doctor, clinic or local health service.", "Describe the symptoms and how long they have lasted.", "Seek urgent care if symptoms suddenly worsen."];
  } else {
    category = "general"; title = "General guidance";
    summary = "The selected symptoms appear to be mild or short-term, but monitoring is still important.";
    actions = ["Rest and maintain fluids and regular meals where appropriate.", "Monitor whether symptoms improve or worsen.", "Arrange professional advice if symptoms persist, recur or become concerning."];
  }

  const age = symptomForm.querySelector('input[name="age"]:checked');
  const ageText = age ? ` · Age range: ${age.nextElementSibling.textContent}` : "";
  document.getElementById("resultPanel").innerHTML = `
    <div class="guidance-category ${category}"><span>GUIDANCE CATEGORY</span><h2>${title}</h2></div>
    <p class="result-summary">${summary}</p>
    <h3>Selected symptoms</h3>
    <p class="result-summary">${symptoms.join(", ")}${ageText}</p>
    <h3>Recommended next step</h3>
    <ul>${actions.map(action => `<li>${action}</li>`).join("")}</ul>
    <p class="result-disclaimer">Educational information only. This tool does not diagnose a condition or prescribe medication. Call local emergency services for immediate danger.</p>`;
}

updateEnergyDashboard();
