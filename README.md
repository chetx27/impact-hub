# ImpactHub - Symptom Checker

A static, browser-based symptom guidance application built with HTML, CSS and JavaScript.

## Run locally

Open `index.html` directly, or serve this folder:

```bash
python3 -m http.server 4173
```

Then visit `http://127.0.0.1:4173`.

## Assessment flow

1. Choose up to four common symptoms.
2. Share duration and progression, then choose a severity for each symptom.
3. Review the answers and see preliminary guidance with a copyable consultation summary.

The assessment data remains in memory in the current page. It is not stored or sent to a service.

## Nearby care search

Users can search by city/postal code or explicitly request browser location permission. This creates a Google Maps query for doctors and clinics; no results are claimed to be verified, available, or the nearest. The area or coordinates are shared with Google Maps only when the user opens the generated link. Symptom answers are never included.

## Evaluation rules

The rules are simple, conservative demonstrations, not clinically validated triage:

- **Urgent attention:** chest pain; or breathing difficulty marked severe or sudden/severe/rapidly worsening. This takes precedence over other inputs.
- **Professional consultation:** severe or worsening symptoms, symptoms reported for four or more days, or missing/uncertain duration or severity.
- **General guidance:** when no rule above is triggered. This does not mean the user is medically safe.

No diagnosis, risk score, medication recommendation, or probability is provided. No external clinical source is claimed; qualified healthcare review is required before clinical use.

## Checks

- Empty symptom submission is blocked with an error.
- Symptom search/category filters work, selection is capped at four, and selections persist between steps.
- Duration/progression are captured once; severity is captured per symptom.
- Health answers are not sent to maps; only the chosen location query is shared when a result link is opened.
- Responsive layouts and JavaScript syntax are checked.
