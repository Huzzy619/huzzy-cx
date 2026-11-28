// Rewritten for S34 · ACT-52: the form sends. A submission creates a lead (POST /public/leads → 201).

export {};

function fill(email = "jamie@example.com") {
  cy.get("#firstName").type("Jamie");
  cy.get("#lastName").type("Taylor");
  cy.get("#email").type(email);
  cy.get("#company").type("Acme CX");
  cy.get("#role").select("Customer operations");
  cy.get("#message").type("Interested in voice agents.");
}

describe("Contact form", () => {
  it("sends a lead and says what happens next", () => {
    cy.intercept("POST", "**/api/v1/public/leads").as("lead");
    cy.visit("/contact");
    cy.get('[data-cy="demo-form"]').within(() => {
      fill(`jamie+${Date.now()}@example.com`);
      cy.get('[data-cy="demo-form-submit"]').click();
    });
    cy.wait("@lead").its("response.statusCode").should("eq", 201);
    cy.get('[data-cy="demo-form-success"]').should("contain", "We'll reply within one business day");
    cy.contains("Nothing was sent").should("not.exist");
  });

  it("shows an inline error for an invalid email and sends nothing", () => {
    cy.intercept("POST", "**/api/v1/public/leads").as("lead");
    cy.visit("/contact");
    cy.get('[data-cy="demo-form"]').within(() => {
      fill("not-an-email");
      cy.get('[data-cy="demo-form-submit"]').click();
    });
    cy.get('[data-cy="demo-form-email-error"]').should("be.visible");
    cy.get('[data-cy="demo-form-success"]').should("not.exist");
    cy.get("@lead.all").should("have.length", 0);
  });

  it("a filled honeypot gets a 400 and no success state", () => {
    cy.intercept("POST", "**/api/v1/public/leads").as("lead");
    cy.visit("/contact");
    cy.get('[data-cy="demo-form"]').within(() => {
      fill();
      cy.get('[data-cy="demo-form-honeypot"]').type("spam.example", { force: true });
      cy.get('[data-cy="demo-form-submit"]').click();
    });
    cy.wait("@lead").its("response.statusCode").should("eq", 400);
    cy.get('[data-cy="demo-form-error"]').should("be.visible");
    cy.get('[data-cy="demo-form-success"]').should("not.exist");
  });

  it("Book demo lands on the same form as a demo request", () => {
    cy.visit("/book-demo");
    cy.location("pathname").should("eq", "/contact");
    cy.get('[data-cy="demo-form-submit"]').should("contain", "Book a demo");
  });
});
