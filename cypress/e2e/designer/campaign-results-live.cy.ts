// S32 STUDIO-64: the Results funnel shows seeded attempts and updates live when another attempt lands.
import { createDraftCampaign } from "./_campaign";

describe("Campaign results live", () => {
  it("funnel numbers match the seed and update without a reload; a contact opens its drawer", () => {
    createDraftCampaign().then((campaign) => {
      cy.task("db:seedCampaignAttempts", {
        campaignId: campaign.id,
        contacts: 5,
        markRunning: true,
        attempts: [
          { status: "completed", connected: true, disposition: "resolved" },
          { status: "connected", connected: true },
          { status: "failed" },
        ],
      });
      cy.visitApp(`/app/designer/campaigns/${campaign.id}`);
      // Running campaigns land on Results.
      cy.get('[data-cy="tab-results"]').should("have.attr", "data-state", "active");
      cy.get('[data-cy="funnel-dialled"]').should("contain", "3");
      cy.get('[data-cy="funnel-reached"]').should("contain", "2");
      cy.get('[data-cy="funnel-completed"]').should("contain", "1");
      cy.get('[data-cy="funnel-resolved"]').should("contain", "1");
      cy.get('[data-cy="campaign-dispositions"]').should("contain", "Resolved");
      cy.window().then((win) => cy.wrap((win as unknown as { __marker?: number }).__marker = 1));

      // Wait until the socket is live, then add an attempt from the server side.
      cy.window().its("__koraRealtime").invoke("state").should("eq", "live");
      cy.task("db:seedCampaignAttempts", { campaignId: campaign.id, attempts: [{ status: "completed", connected: true, disposition: "resolved" }] });
      cy.get('[data-cy="funnel-dialled"]', { timeout: 20000 }).should("contain", "4");
      cy.get('[data-cy="funnel-resolved"]').should("contain", "2");
      // Same page: no reload happened.
      cy.window().its("__marker").should("eq", 1);

      cy.get('[data-cy="result-contact"]').first().click();
      cy.get('[data-cy="contact-drawer"]').should("be.visible").within(() => {
        cy.get('[data-cy="drawer-attempt"]').should("have.length.at.least", 1);
      });
    });
  });
});
