// S21 · SPACE-17 / PRIN-21 / SPACE-70: WhatsApp uses the same four zones; the dock is a composer with templates and the 24h window.

describe("Desk · WhatsApp conversations", () => {
  // The full four-zone desk needs ≥ 1280px (S21 · SPACE-36); narrower widths have their own spec.
  beforeEach(() => cy.viewport(1400, 900));

  function goAvailable() {
    cy.visitApp("/app/workspace/omnichannel");
    cy.get('header [data-cy="presence-select"]').click();
    cy.contains('[role="menuitem"]', /^Available$/).click();
  }

  it("shows the thread in the same zones and sends a reply inside the window", () => {
    cy.loginSession("agent").then((agent) => {
      cy.task("db:setOrganisationPlan", { organisationId: agent.organisationId });
      goAvailable();
      cy.seedDeskOffer(agent, { channel: "whatsapp" });
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="desk-identity"]').should("be.visible");
      cy.get('[data-cy="desk-timeline"]').should("contain", "my card was declined");
      cy.get('[data-cy="desk-tools"]').should("be.visible");
      cy.get('[data-cy="desk-dock"]').within(() => {
        cy.get('[data-cy="window-indicator"]').should("have.attr", "data-open", "true");
        cy.get('[data-cy="dock-mute"]').should("not.exist");
      });
      cy.intercept("POST", "**/interactions/*/messages").as("send");
      const reply = `Sorry about that, checking now ${Date.now()}`;
      cy.get('[data-cy="composer"]').type(reply);
      cy.get('[data-cy="composer-send"]').click();
      cy.wait("@send").its("response.statusCode").should("eq", 200);
      cy.get('[data-cy="desk-timeline"] [data-cy="thread-message"]').should("contain", reply);
      cy.get('[data-cy="composer"]').should("have.value", "");
    });
  });

  it("blocks free-form replies once the window closes and offers templates", () => {
    cy.loginSession("agent").then((agent) => {
      cy.task("db:setOrganisationPlan", { organisationId: agent.organisationId });
      goAvailable();
      cy.seedDeskOffer(agent, { channel: "whatsapp", windowExpired: true });
      cy.get('[data-cy="offer-accept"]').first().click();
      cy.get('[data-cy="window-indicator"]').should("have.attr", "data-open", "false").and("contain", "24-hour reply window has closed");
      cy.get('[data-cy="composer"]').should("be.disabled");
      cy.get('[data-cy="composer-send"]').should("be.disabled");
      cy.get('[data-cy="template-select"]').click();
      cy.contains('[role="option"]', "follow_up").click();
      cy.intercept("POST", "**/interactions/*/messages").as("send");
      cy.get('[data-cy="template-send"]').click();
      cy.wait("@send").its("request.body.template_name").should("eq", "follow_up");
      cy.get('[data-cy="desk-timeline"]').should("contain", "Template “follow_up” sent");
    });
  });
});
