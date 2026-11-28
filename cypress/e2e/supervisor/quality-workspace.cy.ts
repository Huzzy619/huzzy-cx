// S29 quality review workspace (INS-40): evidence, reviewer notes, agent acknowledgement.

const api = (path: string) => `${(Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000"}${path}`;

describe("Quality review workspace", () => {
  it("shows evidence per dimension, takes a reviewer note, and the agent acknowledges", () => {
    const agentEmail = `qa-agent-${Date.now()}@example.com`;
    const note = `Verify ID before quoting fees ${Date.now()}`;

    // One workspace: the owner reviews, an invited agent handled the conversation.
    cy.apiRegister().then((owner) => {
      cy.task("db:setOrganisationPlan", { organisationId: owner.organisationId, planCode: "kora_business_monthly" });
      cy.request({
        method: "POST",
        url: api(`/api/v1/${owner.organisationId}/organisations/me/users/invite`),
        headers: { Authorization: `Bearer ${owner.accessToken}` },
        body: { email: agentEmail, full_name: "Cypress agent", role: "agent" },
      }).then((invite) => {
        cy.request({
          method: "POST",
          url: api("/api/v1/auth/invitations/accept"),
          body: { token: invite.body.invitation_token, password: owner.password, full_name: "Cypress agent" },
        });
      });

      cy.seedDeskOffer(
        { ...owner, email: agentEmail },
        { interactionStatus: "completed", assignmentStatus: "ended" },
      ).then((offer) => {
        cy.task<{ evaluation_id: string }>("db:seedGradedReview", {
          organisationId: owner.organisationId,
          interactionId: offer.interaction_id,
        }).then(({ evaluation_id }) => {
          cy.loginSession("owner", { email: owner.email });
          cy.visitApp(`/app/supervisor/qa-studio/${evaluation_id}`);
          cy.contains("li", "Greeting & ID&V", { timeout: 20000 }).should("contain", "8/20");
          cy.get('[role="progressbar"]').should("have.length", 5);
          cy.get('[data-cy="qa-evidence"]').should("have.length", 2);
          cy.contains('[data-cy="qa-evidence"]', "Skipped the date-of-birth check").should("contain", "0:06");
          cy.contains('[data-cy="qa-agent-response"]', /hasn.t responded yet/i).should("be.visible");

          cy.intercept("POST", "**/interactions/quality/*/notes").as("saveNote");
          cy.get('[data-cy="qa-note-input"]').type(note);
          cy.get('[data-cy="qa-note-save"]').click();
          cy.wait("@saveNote").its("response.statusCode").should("eq", 200);
          cy.get('[data-cy="qa-note-input"]').should("have.value", "");
          cy.contains('[data-cy="qa-notes"] li', note).should("be.visible");

          cy.loginSession("agent", { email: agentEmail });
          cy.visitApp(`/app/interactions/${offer.interaction_id}`);
          cy.get('[data-cy="conversation-quality"]', { timeout: 20000 }).within(() => {
            cy.contains("61/100").should("be.visible");
            cy.get('[data-cy="qa-note-input"]').should("not.exist");
            cy.contains("li", note).scrollIntoView().should("be.visible");
            cy.get('[data-cy="qa-ack"]').click();
            cy.contains(/Acknowledged by the agent/i).should("be.visible");
            cy.get('[data-cy="qa-ack"]').should("not.exist");
          });
        });
      });
    });
  });
});
