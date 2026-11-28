// S32 STUDIO-61/62: the estimate shows credits and naira; the Start confirmation repeats both with the contact count.
import { createDraftCampaign } from "./_campaign";

describe("Campaign estimate", () => {
  it("Review shows credits + NGN and Start confirmation names contacts, window and cost", () => {
    createDraftCampaign().then((campaign) => {
      // Five consented contacts, no attempts yet.
      cy.task("db:seedCampaignAttempts", { campaignId: campaign.id, contacts: 5, attempts: [] });
      cy.tenantRequest("POST", `/campaigns/${campaign.id}/audiences`, {
        name: "Seeded",
        consent_attested: true,
        contacts: [
          {
            phone_number: "+2348035550001",
            consent_ref: "CRM-1",
            consent_at: new Date(Date.now() - 86400000).toISOString(),
            consent_purpose: "service",
            time_zone: "Africa/Lagos",
          },
        ],
      });
      cy.tenantRequest<{ expected_credits: number; expected_ngn: string; eligible_contacts: number }>("GET", `/campaigns/${campaign.id}/estimate`).then((estimate) => {
        expect(estimate.eligible_contacts).to.eq(6);
        cy.visitApp(`/app/designer/campaigns/${campaign.id}?tab=review`);
        cy.get('[data-cy="campaign-estimate"]').within(() => {
          cy.get('[data-cy="estimate-credits"]').should("contain", `${estimate.expected_credits.toLocaleString()} credits`);
          cy.get('[data-cy="estimate-ngn"]').should("contain", "₦");
        });
        cy.contains("button", /^Approve$/).should("not.be.disabled").click();
        cy.contains('[role="dialog"]', "Approve this campaign?").within(() => cy.contains("button", "Approve campaign").click());
        cy.get('[data-cy="campaign-start"]', { timeout: 20000 }).should("not.be.disabled").click();
        cy.get('[data-cy="start-summary"]').within(() => {
          cy.get('[data-cy="start-contacts"]').should("contain", "6");
          cy.contains("in each contact’s local time").should("be.visible");
          cy.get('[data-cy="start-cost"]').should("contain", `${estimate.expected_credits.toLocaleString()} credits`).and("contain", "₦");
        });
        cy.contains("button", "Go back").click();
      });
    });
  });
});
