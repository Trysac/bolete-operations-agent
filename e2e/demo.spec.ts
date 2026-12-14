import { expect, test, type Page } from "@playwright/test";

const BADGE = "IA en modo demo: respuestas grabadas, sin llamada al modelo";

async function runSample(page: Page) {
  await page.goto("/radiografia");
  await page.getByRole("button", { name: "Probar el agente (modo demo)" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("encontré 3 contradicciones");
}

test("sample -> 3 cited contradictions -> cited answer with demo badge", async ({ page }) => {
  await runSample(page);

  const items = page.getByRole("listitem").filter({ hasText: "Planilla · fila" });
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("Stock corto");
  await expect(items.nth(0)).toContainText("Chat · línea 11");
  await expect(items.nth(0)).toContainText("Planilla · fila 2");
  await expect(items.nth(1)).toContainText("Fecha");
  await expect(items.nth(1)).toContainText("Chat · línea 13");
  await expect(items.nth(1)).toContainText("Planilla · fila 3");
  await expect(items.nth(2)).toContainText("Cantidad");
  await expect(items.nth(2)).toContainText("Chat · línea 15");
  await expect(items.nth(2)).toContainText("Planilla · fila 4");

  await page
    .getByRole("group", { name: "Preguntas sugeridas" })
    .getByRole("button", { name: "¿Cuánto aceite pidió Bodega Sur?" })
    .click();
  const answer = page.locator("#ask-answer");
  await expect(answer).toContainText("40 cajas de aceite vegetal");
  await expect(page.getByText("Chat línea 11 · Planilla fila 2")).toBeVisible();
  await expect(page.getByTestId("demo-badge").first()).toHaveText(BADGE);
});

test("unrecorded question falls back to rules without crashing", async ({ page }) => {
  await runSample(page);

  await page.locator("#ask-question").fill("¿Cuánto arroz pidió Minimarket Los Pinos?");
  await page.getByRole("button", { name: "Preguntar", exact: true }).click();
  const answer = page.locator("#ask-answer");
  await expect(answer).toBeVisible();
  await expect(answer).toContainText("no tiene respuesta grabada en el modo demo");
  await expect(page.getByText(/Chat línea \d+|Planilla fila \d+/).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("contradicciones");
});
