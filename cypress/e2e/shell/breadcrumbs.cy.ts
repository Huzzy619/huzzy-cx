// S24 · IA-70: breadcrumbs name the record (agent, customer), never a UUID or a generic "Details", and aren't CSS-capitalised.

describe("Shell · breadcrumbs", () => {
  it("a voice agent and a customer appear by name in the trail", () => {
    cy.loginSession("owner").then((session) => {
      const agentName = `Crumb agent ${Date.now()}`;
      cy.createPublishedVoiceAgent(session, agentName).then((agent) => {
        cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
        cy.get('nav[aria-label="Breadcrumb"]').should("contain", agentName).and("not.contain", agent.id);
        cy.get('nav[aria-label="Breadcrumb"]').should("not.have.css", "text-transform", "capitalize");
      });
      const customerName = `Crumb customer ${Date.now()}`;
      cy.seedCustomerInteraction(session, { customerName }).then(({ customer_id }) => {
        cy.visitApp(`/app/customers/${customer_id}`);
        cy.get('nav[aria-label="Breadcrumb"]').should("contain", customerName).and("not.contain", "Details");
      });
    });
  });
});
