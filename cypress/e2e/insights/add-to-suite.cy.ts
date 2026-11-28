import { createStudioAgent, STUDIO_CONFIG, studioApi } from "../../support/studio";

describe("Add to test suite from a conversation (INS-34, STUDIO-30)", () => {
  it("creates a PII-masked scenario that appears in the agent's suite", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG, true, `Suite target ${Date.now()}`).then((agent) => {
        cy.task("db:seedAgentConversations", {
          agentId: agent.id,
          resolved: 1,
          abandoned: 0,
          transcript: "My account 0123456789 is blocked, email me at ada@example.com",
        }).then((ids) => {
          const interactionId = (ids as string[])[0];
          cy.intercept("POST", "**/suite/scenarios/derive").as("derive");
          cy.visitApp(`/app/interactions/${interactionId}`);
          cy.contains("section", "Turn this into a test").find("select").select(agent.name);
          cy.get('[data-cy="add-to-suite"]').click();
          cy.wait("@derive").its("response.statusCode").should("eq", 201);
          cy.contains(`’s test suite`).should("be.visible");
          studioApi(session, "GET", `/voice-agents/${agent.id}/suite/scenarios`).then((res) => {
            expect(res.body).to.have.length(1);
            const text = `${res.body[0].opening} ${res.body[0].persona}`;
            expect(text).not.to.contain("0123456789");
            expect(text).not.to.contain("ada@example.com");
            expect(text).to.contain("[redacted-number]");
          });
          cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
          cy.get('[data-cy="try-it-suite"]').click();
          cy.get('[data-cy="suite-scenario"]').should("contain", "From conversation");
        });
      });
    });
  });
});
