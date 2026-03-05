# PST Midterm - Playwright Tests

Minimal Playwright (JavaScript) automated tests for DemoQA Student Registration Form:
`https://demoqa.com/automation-practice-form`

## Setup

```bash
npm install
npx playwright install chromium
```

## Run

```bash
npm test
```

To run only the known bug test:

```bash
npx playwright test -g "@known-bug"
```

## Scope Covered

- Successful submission with valid data
- Mandatory field validation
- Dynamic State/City behavior
- Subjects multi-tag and remove behavior
- Modal summary data verification
- Field validation (Mobile, Email, Date of Birth)

## Testing Technique

Boundary Value Testing is applied in validation tests, mainly for mobile length limits (9, 10, 11 digits) and email validity boundaries.

## Known Issues

- Issue: After successful submission, clicking `Close` in the modal does not consistently close the modal and reset form fields to blank.
- Expected: Modal closes and form returns to blank state.
- Actual: Modal can remain visible and existing values can remain in the form.
- Reproduce:
  1. Submit valid form data.
  2. Click `Close` on the success modal.
  3. Observe modal visibility and field values.
- Test Evidence: `tests/student-registration.spec.js` (`@known-bug`, marked with `test.fail`).
- Verified on: March 4, 2026.
