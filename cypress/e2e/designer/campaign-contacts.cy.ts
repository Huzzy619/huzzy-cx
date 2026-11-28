// Contacts: the audience CSV template (same columns as the importer) and adding/removing one contact without a CSV.
import { createDraftCampaign } from "./_campaign";

const HEADERS = "phone_number,name,consent_ref,consent_at,time_zone";

describe("Campaign contacts", () => {
  it("offers a template with the importer's headings, and a filled template imports with no column matching", () => {
    createDraftCampaign().then((campaign) => {
      cy.visitApp(`/app/designer/campaigns/${campaign.id}?tab=audience`);
      cy.get('[data-cy="audience-template"]').within(() => {
        cy.get('[data-cy="template-column-phone_number"]').should("contain", "Required");
        cy.get('[data-cy="template-column-consent_ref"]').should("contain", "Required");
        cy.get('[data-cy="template-column-name"]').should("contain", "Optional");
      });

      cy.intercept("GET", "**/campaigns/audience-template.csv").as("template");
      cy.get('[data-cy="download-template"]').click();
      cy.wait("@template").then(({ response }) => {
        expect(response?.statusCode).to.eq(200);
        const lines = String(response?.body).trim().split("\n");
        expect(lines[0]).to.eq(HEADERS);
        expect(lines[1]).to.contain("EXAMPLE-delete-this-row");

        // Fill the downloaded template under its headings, leaving the example row in.
        const filled = `${lines.join("\n")}\n+2348031110001,Ada,REF-1,2026-01-10,Africa/Lagos\n+2348031110002,,REF-2,,\n`;
        cy.get('[data-cy="audience-file"]').selectFile({ contents: Cypress.Buffer.from(filled), fileName: "filled.csv", mimeType: "text/csv" });
      });

      cy.get('[data-cy="column-mapping"]').should("be.visible");
      cy.get('[data-cy="map-phone_number"]').should("contain", "phone_number");
      cy.get('[data-cy="map-consent_ref"]').should("contain", "consent_ref");
      cy.get('[data-cy="map-consent_at"]').should("contain", "consent_at");
      cy.get('[data-cy="map-time_zone"]').should("contain", "time_zone");
      cy.get('[data-cy="map-name"]').should("contain", "name");
      cy.get('[data-cy="validate-import"]').should("be.enabled").click();
      cy.get('[data-cy="import-report"]').within(() => {
        cy.get('[data-cy="report-valid"]').should("contain", "2");
        cy.get('[data-cy="example-skipped"]').should("be.visible");
      });
    });
  });

  it("adds one contact, refuses a duplicate and an invalid number inline, and removes a contact", () => {
    createDraftCampaign().then((campaign) => {
      cy.visitApp(`/app/designer/campaigns/${campaign.id}?tab=audience`);
      cy.get('[data-cy="contacts-empty"]').should("contain", "No contacts yet");

      cy.get('[data-cy="add-contact"]').click();
      cy.get('[data-cy="add-contact-dialog"]').should("be.visible");
      cy.checkA11y({ context: '[data-cy="add-contact-dialog"]' });
      cy.get('[data-cy="add-contact-submit"]').should("be.disabled");
      cy.get('[data-cy="add-phone_number"]').type("0803 222 0001");
      cy.get('[data-cy="add-name"]').type("Bola Ade");
      cy.get('[data-cy="add-consent_ref"]').type("FORM-77");
      cy.get('[data-cy="add-attest"]').check();
      cy.intercept("POST", `**/campaigns/${campaign.id}/contacts`).as("add");
      cy.get('[data-cy="add-contact-submit"]').should("be.enabled").click();
      cy.wait("@add").its("response.statusCode").should("eq", 201);
      cy.get('[data-cy="add-contact-dialog"]').should("not.exist");
      cy.get('[data-cy="audience-contact"]').should("have.length", 1).first().should("contain", "+2348032220001").and("contain", "Bola Ade").and("contain", "Added one by one");
      cy.get('[data-cy="contact-count"]').should("contain", "1 contact");

      // The same number again, written differently: the API normalises it and says it already exists.
      cy.get('[data-cy="add-contact"]').click();
      cy.get('[data-cy="add-phone_number"]').type("+234 803 222 0001");
      cy.get('[data-cy="add-consent_ref"]').type("FORM-78");
      cy.get('[data-cy="add-attest"]').check();
      cy.get('[data-cy="add-contact-submit"]').click();
      cy.wait("@add").its("response.statusCode").should("eq", 409);
      cy.get("#add-phone_number-error").should("contain", "+2348032220001 is already in this campaign");
      cy.get('[data-cy="add-phone_number"]').should("have.attr", "aria-invalid", "true");

      // A number that looks like digits but is not a real phone number.
      cy.get('[data-cy="add-phone_number"]').clear().type("12345678");
      cy.get('[data-cy="add-contact-submit"]').click();
      cy.wait("@add").its("response.statusCode").should("eq", 400);
      cy.get("#add-phone_number-error").should("contain", "valid phone number");
      cy.get('[data-cy="add-contact-dialog"]').contains("button", "Cancel").click();
      cy.get('[data-cy="audience-contact"]').should("have.length", 1);

      cy.get('[data-cy="remove-contact"]').click();
      cy.intercept("DELETE", `**/campaigns/${campaign.id}/contacts/*`).as("remove");
      cy.contains("button", "Remove contact").click();
      cy.wait("@remove").its("response.statusCode").should("eq", 204);
      cy.get('[data-cy="contacts-empty"]').should("be.visible");
      cy.tenantRequest<{ count: number }>("GET", `/campaigns/${campaign.id}/contacts?page_size=1`).its("count").should("eq", 0);
    });
  });
});
