// S34 · ACT-55: credit units in plain terms, a calculator matching the rate card, prices matching GET /plans.

export {};

describe("Pricing calculator", () => {
  it("1,000 voice conversations at 3 minutes match the rate card, and plan prices match the catalogue", () => {
    const api = (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
    cy.request(`${api}/api/v1/rate-card`).then(({ body: card }) => {
      cy.request(`${api}/api/v1/plans`).then(({ body: plans }) => {
        cy.visit("/pricing");
        cy.contains("button", "Monthly").click();
        for (const tier of ["starter", "business", "enterprise"]) {
          const plan = plans.find((row: { tier: string; interval: string }) => row.tier === tier && row.interval === "monthly");
          if (plan) {
            cy.get(`[data-cy="plan-price-${tier}"]`).should("have.attr", "data-amount-cents", String(plan.workspace_monthly_amount_cents));
          }
        }

        const voice = card.rates.find((row: { key: string }) => row.key === "voice_minute");
        const credits = 1000 * 3 * voice.credits;
        cy.get('[data-cy="rate-card"]').should("contain", `${voice.credits} credits per minute`);
        cy.get('[data-cy="calc-conversations"]').clear().type("1000");
        cy.get('[data-cy="calc-channel"]').select("voice_minute");
        cy.get('[data-cy="calc-minutes"]').clear().type("3");
        cy.get('[data-cy="calc-usage"]').should("contain", `${credits.toLocaleString("en-US")} credits`);

        const usage = credits * card.credit_price;
        const first = plans
          .filter((row: { interval: string }) => row.interval === "monthly")
          .sort((a: { rank: number }, b: { rank: number }) => a.rank - b.rank)[0];
        const total = usage + (first.workspace_monthly_amount_cents + first.seat_amount_cents) / 100;
        const expected = new Intl.NumberFormat("en-NG", { style: "currency", currency: card.currency, maximumFractionDigits: 0 }).format(total);
        cy.get('[data-cy="calc-total"]').should("have.text", expected);
      });
    });
  });
});
