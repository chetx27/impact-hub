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

- Chest pain selected
- Breathing difficulty marked severe or sudden/severe/rapidly worsening

Emergency rules take precedence over every other rule.

### Professional medical consultation

- A symptom described as severe (unless the breathing warning triggers urgent guidance)
- A symptom described as lasting 4–7 days or more than 7 days
- A symptom reported as worsening
- Duration or severity is missing or marked “Not sure”

### General guidance

Used when the entered combination does not trigger the urgent or consultation rules.

## Rule sources and limitations

No external medical source is claimed. The rules are simple, safety-oriented software demonstrations for a student project and must be reviewed by a qualified healthcare professional before any clinical use. No symptom points or medically validated probability are calculated.

## Test cases

1. Navigate across every page.
2. Try to continue without a symptom: validation must show.
3. Search and filter the focused symptom list.
4. Select multiple symptoms; verify the fifth selection is declined and the 1–4 count updates.
5. Continue and confirm duration/progression are shared while severity is set per symptom.
6. Go back and confirm selections and answers remain.
7. Verify review includes selected symptoms and the shared details.
8. Select chest pain and verify urgent guidance takes precedence.
9. Select breathing difficulty and mark it severe or sudden/severe, then verify urgent guidance.
10. Submit severe or worsening symptoms and verify consultation guidance.
11. Submit mild, recent, improving symptoms and verify general guidance.
12. Leave duration or severity incomplete and verify the form asks for those details.
13. Copy and print the generated consultation summary.
14. Reset and verify in-memory answers are cleared.
15. Use mobile and desktop layouts and verify no horizontal overflow.
16. Check console for runtime errors.
17. Change clean-energy sectors and verify KPIs and charts update.
