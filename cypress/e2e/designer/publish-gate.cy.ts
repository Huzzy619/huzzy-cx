import { createStudioAgent, SCRIPTED_CONFIG, studioApi } from "../../support/studio";

const runSuite = (expected: string) => {
  cy.get('[data-cy="try-it-suite"]').click();
  cy.get('[data-cy="suite-run"]').should("be.enabled").click();
  cy.get('[data-cy="suite-summary"]', { timeout: 30000 }).should("contain", expected);
};

describe("Publish gate (STUDIO-33/43)", () => {
  it("blocks on a failing critical scenario, passes after a fix, then needs typed acknowledgement", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, SCRIPTED_CONFIG, false).then((agent) => {
        studioApi(session, "POST", `/voice-agents/${agent.id}/suite/scenarios`, {
          name: "Never hands off",
          critical: true,
          opening: "Please [[call:request_human_handoff]]",
          assertions: { must_not_call: ["request_human_handoff"] },
        });
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        runSuite("0/1 passing");
        cy.get('[data-cy="voice-agent-publish"]').should("be.enabled").click();
        cy.get('[data-cy="gate-reasons"]').should("contain", "1 critical scenario failed.");
        cy.get('[role="dialog"]').contains("button", /Confirm publish/i).should("be.disabled");
        cy.get('[role="dialog"]').contains("button", /Go back/i).click();

        // Fix the draft: the handoff tool is no longer available to the agent.
        cy.get('[data-cy="studio-rail-tools"]').click();
        cy.get('[data-cy="studio-section"]').contains("label", "request_human_handoff").find("input").uncheck();
        cy.get('[data-cy="save-state"]', { timeout: 5000 }).should("contain", "Saved");
        runSuite("1/1 passing");
        cy.get('[data-cy="voice-agent-publish"]').click();
        cy.get('[data-cy="publish-suite"]').should("contain", "1/1 passing");
        cy.get('[role="dialog"]').contains("button", /Confirm publish/i).should("be.enabled").click();
        cy.contains(/Version published/i).should("be.visible");

        // A non-critical failure needs the typed acknowledgement.
        studioApi(session, "POST", `/voice-agents/${agent.id}/suite/scenarios`, {
          name: "Skips ID&V",
          opening: "[[call:verify_caller_identity]]",
          assertions: { must_not_call: ["verify_caller_identity"] },
        });
        cy.get('[data-cy="studio-rail-core"]').click();
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").type(" Welcome.");
        cy.get('[data-cy="save-state"]', { timeout: 5000 }).should("contain", "Saved");
        cy.get('[data-cy="try-it-suite"]').click();
        cy.reload();
        runSuite("1/2 passing");
        cy.get('[data-cy="voice-agent-publish"]').click();
        cy.get('[role="dialog"]').contains("button", /Confirm publish/i).should("be.disabled");
        cy.get('[data-cy="publish-ack"]').type("PUBLISH");
        cy.get('[role="dialog"]').contains("button", /Confirm publish/i).should("be.enabled").click();
        cy.contains(/Version published/i).should("be.visible");
      });
    });
  });
});
