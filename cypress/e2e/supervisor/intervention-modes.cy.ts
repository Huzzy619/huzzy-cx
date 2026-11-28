// S26 · SPACE-20 / INT-80 / INT-82: start Whisper, change to Barge in place, Stop — all through the API.

describe("Supervisor · intervention modes", () => {
  it("whispers to the agent, barges in place and stops, with the right colours and copy", () => {
    // Persona orgs are separate, so the accepted desk agent is seeded in the supervisor's own org.
    cy.loginSession("supervisor").then((supervisor) => {
      cy.seedDeskOffer(supervisor, { assignmentStatus: "accepted", simulation: false }).then((seed) => {
        cy.then(() => {
          cy.intercept("POST", "**/interactions/*/interventions").as("start");
          cy.intercept("PATCH", "**/interventions/*").as("change");
          cy.intercept("DELETE", "**/interventions/*").as("stop");
          cy.visitApp(`/app/interactions/${seed.interaction_id}`);
          cy.get('[data-cy="intervene-menu"]').should("be.visible").click();
          cy.get('[data-cy="intervene-whisper"]').click();

          cy.wait("@start").then(({ request, response }) => {
            expect(request.body.mode).to.eq("whisper");
            expect(response?.statusCode).to.eq(200);
            const first = String(response?.body.agent_name || "the agent").split(/\s+/)[0];
            cy.location("pathname").should("eq", `/app/supervisor/intervene/${seed.interaction_id}`);
            cy.get('[data-cy="intervention-strip"]')
              .should("have.attr", "data-mode", "whisper")
              .and("have.class", "text-degraded");
            cy.get('[data-cy="intervention-audience"]').should("have.text", `Only ${first} can hear you`);
          });
          // Same four zones as the agent desk, with the dock limited to what Whisper permits.
          cy.get('[data-cy="desk-identity"]').should("be.visible");
          cy.get('[data-cy="desk-timeline"]').should("be.visible");
          cy.get('[data-cy="intervention-dock-mic"]').should("be.visible");
          cy.get('[data-cy="intervention-dock-transfer"]').should("not.exist");

          cy.get('[data-cy="intervention-mode-barge"]').click();
          cy.wait("@change").its("request.body.mode").should("eq", "barge");
          cy.get('[data-cy="intervention-strip"]').should("have.attr", "data-mode", "barge").and("have.class", "text-critical");
          cy.get('[data-cy="intervention-audience"]').should("have.text", "Everyone on the call can hear you");
          cy.get('[data-cy="desk-timeline"]', { timeout: 20000 }).should("contain", "joined the call");

          cy.get('[data-cy="intervention-stop"]').click();
          cy.wait("@stop").its("response.statusCode").should("eq", 200);
          cy.get('[data-cy="intervention-strip"]').should("not.exist");
        });
      });
    });
  });
});
