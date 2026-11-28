import { createStudioAgent, SCRIPTED_CONFIG, studioApi } from "../../support/studio";

describe("Suite allowance (STUDIO-33a)", () => {
  it("shows the cost and top-up when out of runs and credits; accepts the last passing run on the same draft", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, SCRIPTED_CONFIG, false).then((agent) => {
        studioApi(session, "POST", `/voice-agents/${agent.id}/suite/scenarios`, {
          name: "Simple",
          opening: "Hi",
          assertions: { outcome: "resolved" },
        });
        cy.task("db:setSuiteUsage", { organisationId: session.organisationId, textRuns: 500, credits: 0 });
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="try-it-suite"]').click();
        cy.get('[data-cy="suite-usage"]').should("contain", "500 of 500").and("contain", "costs 25 credits");
        cy.get('[data-cy="voice-agent-publish"]').should("be.enabled").click();
        cy.get('[data-cy="publish-usage"]').should("contain", "next run costs 25 credits");
        cy.get('[data-cy="gate-reasons"]').should("contain", "top up").find("a").should("have.attr", "href", "/app/settings/billing");
        cy.get('[role="dialog"]').contains("button", /Go back/i).click();

        // A passing run on this draft, then an edit, then out of runs and credits again.
        cy.task("db:setSuiteUsage", { organisationId: session.organisationId, textRuns: 0 });
        cy.reload();
        cy.get('[data-cy="try-it-suite"]').click();
        cy.get('[data-cy="suite-run"]').should("be.enabled").click();
        cy.get('[data-cy="suite-summary"]', { timeout: 30000 }).should("contain", "1/1 passing");
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").type(" Hi.");
        cy.get('[data-cy="save-state"]', { timeout: 5000 }).should("contain", "Saved");
        cy.task("db:setSuiteUsage", { organisationId: session.organisationId, textRuns: 500, credits: 0 });
        cy.get('[data-cy="voice-agent-publish"]').click();
        cy.get('[data-cy="publish-suite"]').should("contain", "last passing run on this draft");
        cy.get('[role="dialog"]').contains("button", /Confirm publish/i).should("be.enabled").click();
        cy.contains(/Version published/i).should("be.visible");
      });
    });
  });
});
