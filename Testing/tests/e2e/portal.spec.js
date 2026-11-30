"use strict";

const { test, expect } = require("@playwright/test");

const DEMO_PASSWORD = "HELLO WORLD";
const roles = [
  { id: "POL-1042", path: "/Police%20Dashboard/index.html", label: "POLICE DASHBOARD" },
  { id: "FSL-2076", path: "/FSL%20Dashboard/index.html", label: "FSL DASHBOARD" },
  { id: "COURT-0312", path: "/Court%20Dashboard/index.html", label: "COURT DASHBOARD" },
  { id: "ADM-0001", path: "/Admin%20Dashboard/index.html", label: "ADMIN DASHBOARD" }
];

async function signIn(page, employeeId) {
  await page.goto("/");
  await page.locator("#employee-id").fill(employeeId);
  await page.locator("#password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(new RegExp(employeeId.startsWith("POL") ? "Police" : employeeId.startsWith("FSL") ? "FSL" : employeeId.startsWith("COURT") ? "Court" : "Admin"));
}

async function signOut(page) {
  await page.locator("#sign-out").click();
  await expect(page).toHaveURL(/\/$/);
}

function evidenceFile(name, content) {
  return { name, mimeType: "application/pdf", buffer: Buffer.from(content, "utf8") };
}

async function createPoliceEvidence(page, fileName, content, title) {
  await signIn(page, "POL-1042");
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await page.locator("[data-open-register]").click();
  await page.locator('input[name="caseMode"][value="new"]').check();
  await page.locator("#new-case-title").fill(title);
  await page.locator("#new-case-priority").selectOption("High");
  await page.locator('input[name="evidenceFile"]').setInputFiles(evidenceFile(fileName, content));
  await page.locator('#register-form button[type="submit"]').click();
  const row = page.locator("tbody tr").filter({ hasText: fileName });
  await expect(row).toBeVisible();
  const evidenceId = (await row.locator(".evidence-name small").innerText()).split(" · ")[0];
  const caseId = (await row.locator(".case-link").innerText()).trim();
  await row.locator("[data-send-fsl]").click();
  await expect(row.getByRole("button", { name: "View" })).toBeVisible();
  return { evidenceId, caseId, row };
}

test("rejects invalid credentials with a clear message", async ({ page }) => {
  await page.goto("/");
  await page.locator("#employee-id").fill("POL-1042");
  await page.locator("#password").fill("incorrect password");
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.locator("#login-message")).toContainText(/incorrect|invalid/i);
  await expect(page).toHaveURL(/\/$/);
});

test("demo accounts open the correct dashboards", async ({ page }) => {
  for (const role of roles) {
    await signIn(page, role.id);
    await expect(page).toHaveURL(new RegExp(role.path.replaceAll("/", "\\/").replaceAll("%20", "%20")));
    await expect(page.locator("#dashboard-current")).toHaveText("Overview");
    await expect(page.getByText(role.label, { exact: true })).toBeVisible();
    await signOut(page);
  }
});

test("Police to FSL to Court: matching file hash is accepted and approved", async ({ page }) => {
  const token = `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  const fileName = `playwright-match-${token}.pdf`;
  const content = `ForensiChain e2e matching evidence ${token}`;
  const { evidenceId, caseId } = await createPoliceEvidence(page, fileName, content, `Playwright matching case ${token}`);
  await signOut(page);

  await signIn(page, "FSL-2076");
  await page.locator('.nav-link[data-view="intake"]').click();
  const intakeRow = page.locator("tbody tr").filter({ hasText: evidenceId });
  await expect(intakeRow).toBeVisible();
  await intakeRow.getByRole("button", { name: "Intake" }).click();
  await page.locator('#receive-form input[name="receivedFile"]').setInputFiles(evidenceFile(fileName, content));
  await page.locator('#receive-form button[type="submit"]').click();

  const caseCard = page.locator(".case-card").filter({ hasText: caseId });
  await expect(caseCard).toBeVisible();
  await expect(caseCard).toContainText("In progress");
  await caseCard.getByRole("button", { name: "Details" }).click();
  page.once("dialog", (dialog) => dialog.accept(`Examination completed for ${token}.`));
  await page.locator('[data-action="verify"]').click();
  await expect(page.locator("#case-detail-title")).toBeVisible();
  await page.locator('[data-action="final-verify"]').click();
  await page.locator('#final-verification-form input[name="receivedFile"]').setInputFiles(evidenceFile(fileName, content));
  await page.locator('#final-verification-form button[type="submit"]').click();
  await expect(page.locator(".case-card").filter({ hasText: caseId })).toContainText("FSL approved");

  await page.locator('.nav-link[data-view="custody"]').click();
  const approvedEvent = page.locator(".timeline-item").filter({ hasText: evidenceId }).filter({ hasText: "FSL approved after final SHA-256 verification" });
  await expect(approvedEvent).toBeVisible();
  await expect(approvedEvent).toContainText(caseId);
  await signOut(page);

  await signIn(page, "COURT-0312");
  await page.locator('.nav-link[data-view="custody"]').click();
  const courtApprovalEvent = page.locator(".timeline-item").filter({ hasText: evidenceId }).filter({ hasText: "FSL approved after final SHA-256 verification" });
  await expect(courtApprovalEvent).toBeVisible();
  await expect(courtApprovalEvent).toContainText(caseId);
});

test("FSL intake with a different file records an integrity alert", async ({ page }) => {
  const token = `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  const fileName = `playwright-mismatch-${token}.pdf`;
  const original = `Original police evidence ${token}`;
  const altered = `Different received evidence ${token}`;
  const { evidenceId } = await createPoliceEvidence(page, fileName, original, `Playwright mismatch case ${token}`);
  await signOut(page);

  await signIn(page, "FSL-2076");
  await page.locator('.nav-link[data-view="intake"]').click();
  const intakeRow = page.locator("tbody tr").filter({ hasText: evidenceId });
  await expect(intakeRow).toBeVisible();
  await intakeRow.getByRole("button", { name: "Intake" }).click();
  await page.locator('#receive-form input[name="receivedFile"]').setInputFiles(evidenceFile(fileName, altered));
  await page.locator('#receive-form button[type="submit"]').click();
  await expect(page.locator("tbody tr").filter({ hasText: evidenceId })).toContainText("Integrity alert");
  await page.locator('.nav-link[data-view="custody"]').click();
  await expect(page.locator(".timeline-item").filter({ hasText: evidenceId }).filter({ hasText: "Integrity mismatch at FSL intake" })).toBeVisible();
});
