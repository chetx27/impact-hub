# ImpactHub

A static, browser-based project with two independent modules:

- A structured preliminary symptom assessment
- A clean-energy and green-employment sample dashboard

## Run locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 4173
```

Then visit `http://127.0.0.1:4173`.

## Evaluation rules

The symptom evaluator in `app.js` is intentionally cautious and not clinically validated.

### Urgent medical attention

- Chest discomfort
- Fainting
- Confusion
- A reported sudden, severe or rapidly worsening shortness of breath

Emergency rules take precedence over every other rule.

### Professional medical consultation

- A symptom described as severe
- A symptom described as lasting 4–7 days or more than 7 days
- A symptom reported as worsening
- Missing details for a selected symptom
- Relevant vulnerable age or pregnancy context
- Relevant optional medical history

### General guidance

Used when the entered combination does not trigger the urgent or consultation rules.

## Rule sources and limitations

No external medical source is claimed. The rules are simple, safety-oriented software demonstrations for a student project and must be reviewed by a qualified healthcare professional before any clinical use. No symptom points or medically validated probability are calculated.

## Test cases

1. Navigate across every page.
2. Start the assessment and attempt to continue without symptoms: validation must show.
3. Search and category-filter symptoms.
4. Select multiple symptoms and verify retained selection across steps.
5. Confirm the shared quick-details step asks only duration, severity and progression.
6. Edit an earlier step from review.
7. Submit chest discomfort and verify urgent guidance.
8. Submit breathing difficulty with the severe breathing warning and verify urgent guidance.
9. Submit severe symptoms and verify consultation guidance.
10. Submit mild, improving, recent symptoms and verify general guidance.
11. Verify missing symptom details produce conservative consultation guidance.
12. Copy and print the generated consultation summary.
13. Reset and verify in-memory answers are cleared.
14. Use mobile and desktop layouts and verify no horizontal overflow.
15. Check console for runtime errors.
16. Change clean-energy sectors and verify KPIs and charts update.
