// S32 STUDIO-61 Audience: CSV import with column mapping, a validation report, valid rows only, and an error file.
import { createDraftCampaign } from "./_campaign";

describe("Campaign audience import", () => {
  it("maps the fixture, reports 7 valid / 1 invalid / 1 duplicate / 1 missing consent, imports 7 and downloads the errors", () => {
    createDraftCampaign().then((campaign) => {
      cy.visitApp(`/app/designer/campaigns/${campaign.id}?tab=audience`);
      cy.get('[data-cy="tab-audience"]').should("have.attr", "data-state", "active");
      cy.get('[data-cy="audience-file"]').selectFile("cypress/fixtures/audience.csv");
      cy.get('[data-cy="column-mapping"]').should("be.visible");
      // Columns are guessed from the header; the phone guess is checked and the rest set explicitly.
      cy.get('[data-cy="map-phone_number"]').should("contain", "phone");
      cy.selectByLabel('[data-cy="map-consent_ref"]', /^consent_ref$/);
      cy.selectByLabel('[data-cy="map-time_zone"]', /^tz$/);
      cy.selectByLabel('[data-cy="map-name"]', /^name$/);
      cy.intercept("POST", "**/audience/imports").as("validate");
      cy.get('[data-cy="validate-import"]').click();
      cy.wait("@validate").its("response.statusCode").should("eq", 201);

      cy.get('[data-cy="import-report"]').within(() => {
        cy.get('[data-cy="report-valid"]').should("contain", "7");
        cy.get('[data-cy="report-invalid"]').should("contain", "1");
        cy.get('[data-cy="report-duplicate"]').should("contain", "1");
        cy.get('[data-cy="report-consent"]').should("contain", "1");
        cy.contains("Row 9: 12345 — Invalid phone number").should("be.visible");
      });

      cy.intercept("GET", "**/errors.csv").as("errors");
      cy.get('[data-cy="download-errors"]').click();
      cy.wait("@errors").then(({ response }) => {
        expect(response?.statusCode).to.eq(200);
        const text = String(response?.body);
        expect(text).to.contain("Invalid phone number");
        expect(text).to.contain("Duplicate phone number");
        expect(text).to.contain("Missing consent reference");
        expect(text.trim().split("\n")).to.have.length(4);
      });

      cy.get('[data-cy="commit-import"]').should("be.disabled");
      cy.get('[data-cy="attest-consent"]').check();
      cy.get('[data-cy="commit-import"]').should("contain", "Import 7").click();
      cy.get('[data-cy="import-done"]').should("contain", "Imported 7");
      cy.get('[data-cy="audience-row"]').should("have.length", 1).and("contain", "7");
      cy.tenantRequest<{ count: number }>("GET", `/campaigns/${campaign.id}/contacts?page_size=1`).its("count").should("eq", 7);
    });
  });
});
