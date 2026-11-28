import { createStudioAgent, STUDIO_CONFIG } from "../../support/studio";

describe("Agent Studio layout (STUDIO-10, SPACE-60)", () => {
  it("shows rail, section and Try it together, and chats while editing the greeting", () => {
    cy.viewport(1440, 900);
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG).then((agent) => {
        cy.intercept("POST", "**/test-chat", {
          statusCode: 200,
          body: { thread_id: "t1", reply: "Hi there!", messages: [{ role: "user", content: "Hello" }, { role: "assistant", content: "Hi there!" }], voice_agent_version_id: "x", simulation: true },
        }).as("chat");
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('[data-cy="studio-rail"]').should("be.visible");
        cy.get('[data-cy="studio-section"]').should("be.visible");
        cy.get('[data-cy="studio-try-it"]').should("be.visible");
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").clear().type("Welcome to Kora");
        cy.get('[data-cy="try-it-chat"]').click();
        cy.get('textarea[placeholder*="customer message" i]').type("Hello{enter}");
        cy.wait("@chat");
        cy.get('[data-cy="try-it-timeline"]').should("contain", "Hi there!");
        // Still on the Core section, with the edit in place.
        cy.get('[data-cy="studio-rail-core"]').should("have.attr", "aria-current", "page");
        cy.get('[data-cy="studio-section"]').contains("Greeting").parent().find("input").should("have.value", "Welcome to Kora");
      });
    });
  });
});
