const { test, expect } = require('@playwright/test');

const validData = {
  firstName: 'Nisita',
  lastName: 'Tester',
  email: 'nisita.tester@example.com',
  mobile: '0891234567',
  address: '99 Test Street, Bangkok',
  state: 'NCR',
  city: 'Delhi',
  picture: 'fixtures/avatar.png',
};

async function openForm(page) {
  await page.goto('/automation-practice-form');
  await page.evaluate(() => {
    document.querySelector('#fixedban')?.remove();
    document.querySelector('footer')?.remove();
  });
}

async function pickDate(page, { day, month, year }) {
  const dayClass = String(Number(day)).padStart(3, '0');
  await page.locator('#dateOfBirthInput').click();
  await page.locator('.react-datepicker__year-select').selectOption(String(year));
  await page.locator('.react-datepicker__month-select').selectOption({ label: month });
  await page
    .locator(`.react-datepicker__day--${dayClass}:not(.react-datepicker__day--outside-month)`)
    .first()
    .click();
}

async function pickStateAndCity(page, state, city) {
  await page.locator('#state').click();
  await page.locator('#stateCity-wrapper').getByText(state, { exact: true }).click();
  await page.locator('#city').click();
  await page.locator('#stateCity-wrapper').getByText(city, { exact: true }).click();
}

async function addSubject(page, subject) {
  const input = page.locator('#subjectsInput');
  await input.click();
  await input.fill(subject);
  const option = page.locator('div[id^="react-select-2-option"]').filter({ hasText: subject }).first();
  await option.waitFor({ state: 'visible' });
  await option.click();
}

async function fillValidForm(page) {
  await page.fill('#firstName', validData.firstName);
  await page.fill('#lastName', validData.lastName);
  await page.fill('#userEmail', validData.email);
  await page.locator('label[for="gender-radio-2"]').click();
  await page.fill('#userNumber', validData.mobile);
  await pickDate(page, { day: 15, month: 'January', year: 2000 });
  await addSubject(page, 'Maths');
  await addSubject(page, 'Chemistry');
  await page.locator('label[for="hobbies-checkbox-1"]').click();
  await page.locator('label[for="hobbies-checkbox-3"]').click();
  await page.setInputFiles('#uploadPicture', validData.picture);
  await page.fill('#currentAddress', validData.address);
  await pickStateAndCity(page, validData.state, validData.city);
}

async function readSummaryRows(page) {
  return page.locator('.table-responsive tbody tr').evaluateAll((rows) =>
    Object.fromEntries(
      rows.map((row) => {
        const cols = row.querySelectorAll('td');
        return [cols[0].textContent.trim(), cols[1].textContent.trim()];
      })
    )
  );
}

test.describe('Student registration form', () => {
  test.beforeEach(async ({ page }) => {
    await openForm(page);
  });

  test('AC1 + AC5: submit valid data and verify modal summary', async ({ page }) => {
    await fillValidForm(page);
    await page.click('#submit');

    await expect(page.locator('#example-modal-sizes-title-lg')).toHaveText(
      'Thanks for submitting the form'
    );

    const summary = await readSummaryRows(page);
    expect(summary).toEqual({
      'Student Name': 'Nisita Tester',
      'Student Email': 'nisita.tester@example.com',
      Gender: 'Female',
      Mobile: '0891234567',
      'Date of Birth': '15 January,2000',
      Subjects: 'Maths, Chemistry',
      Hobbies: 'Sports, Music',
      Picture: 'avatar.png',
      Address: '99 Test Street, Bangkok',
      'State and City': 'NCR Delhi',
    });

    await expect(page.locator('#closeLargeModal')).toBeVisible();
    await page.click('#closeLargeModal');
  });

  test('AC2: cannot submit when mandatory fields are blank', async ({ page }) => {
    await page.click('#submit');

    await expect(page.locator('#example-modal-sizes-title-lg')).toBeHidden();

    const validity = await page.evaluate(() => ({
      firstName: document.querySelector('#firstName').checkValidity(),
      lastName: document.querySelector('#lastName').checkValidity(),
      mobile: document.querySelector('#userNumber').checkValidity(),
      genderSelected: Boolean(document.querySelector('input[name="gender"]:checked')),
    }));

    expect(validity).toEqual({
      firstName: false,
      lastName: false,
      mobile: false,
      genderSelected: false,
    });
  });

  test('AC3 + AC7: city depends on state and is disabled before choosing state', async ({ page }) => {
    const cityInput = page.locator('#react-select-4-input');
    await expect(cityInput).toBeDisabled();

    await page.locator('#state').click();
    await page.locator('#stateCity-wrapper').getByText('Uttar Pradesh', { exact: true }).click();
    await expect(cityInput).toBeEnabled();

    await page.locator('#city').click();
    const cityOptions = page.locator('div[id^="react-select-4-option"]');
    const cityTexts = await cityOptions.allTextContents();
    expect(cityTexts).toEqual(['Agra', 'Lucknow', 'Merrut']);
    expect(cityTexts).not.toContain('Delhi');
  });

  test('AC4: subjects supports multiple tags and removable tag behavior', async ({ page }) => {
    await addSubject(page, 'Maths');
    await addSubject(page, 'Chemistry');

    const subjectTags = page.locator('.subjects-auto-complete__multi-value__label');
    await expect(subjectTags).toHaveText(['Maths', 'Chemistry']);

    await page
      .locator('.subjects-auto-complete__multi-value')
      .filter({ hasText: 'Chemistry' })
      .locator('.subjects-auto-complete__multi-value__remove')
      .click();

    await expect(subjectTags).toHaveText(['Maths']);
  });

  test('AC6.1 + AC6.2 (Boundary Value): mobile and email validation', async ({ page }) => {
    const mobileInput = page.locator('#userNumber');
    const emailInput = page.locator('#userEmail');

    await mobileInput.fill('123456789');
    expect(await mobileInput.evaluate((el) => el.checkValidity())).toBe(false);

    await mobileInput.fill('1234567890');
    expect(await mobileInput.evaluate((el) => el.checkValidity())).toBe(true);

    await mobileInput.fill('12345678901');
    await expect(mobileInput).toHaveValue('1234567890');

    await mobileInput.fill('12345abcde');
    expect(await mobileInput.evaluate((el) => el.checkValidity())).toBe(false);

    await mobileInput.fill('12345@#$%^');
    expect(await mobileInput.evaluate((el) => el.checkValidity())).toBe(false);

    await emailInput.fill('student@demoqa.com');
    expect(await emailInput.evaluate((el) => el.checkValidity())).toBe(true);

    await emailInput.fill('student.demoqa.com');
    expect(await emailInput.evaluate((el) => el.checkValidity())).toBe(false);

    await emailInput.fill('student@demoqa.');
    expect(await emailInput.evaluate((el) => el.checkValidity())).toBe(false);
  });

  test('AC6.3: date defaults to current date and can be manually changed', async ({ page }) => {
    const expectedToday = await page.evaluate(() =>
      new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    );

    await expect(page.locator('#dateOfBirthInput')).toHaveValue(expectedToday);

    await pickDate(page, { day: 1, month: 'December', year: 1999 });
    await expect(page.locator('#dateOfBirthInput')).toHaveValue('01 Dec 1999');
  });

  test('Known issue: close modal should reset form to blank state @known-bug', async ({ page }) => {
    // This case currently fails; kept as expected fail for defect evidence.
    test.fail(true, 'Known issue on DemoQA: close may not hide modal/reset form');

    await page.fill('#firstName', 'Nisita');
    await page.fill('#lastName', 'Tester');
    await page.locator('label[for="gender-radio-2"]').click();
    await page.fill('#userNumber', '0891234567');
    await page.click('#submit');

    await expect(page.locator('#example-modal-sizes-title-lg')).toHaveText(
      'Thanks for submitting the form'
    );
    await page.click('#closeLargeModal');

    await expect(page.locator('.modal.show')).toHaveCount(0);
    await expect(page.locator('#firstName')).toHaveValue('');
    await expect(page.locator('#lastName')).toHaveValue('');
    await expect(page.locator('#userNumber')).toHaveValue('');
  });
});
