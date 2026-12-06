// MOB-WEB-02: Security → Devices lists browsers and phones; signing a phone out ends its session.

describe("Settings · Security · Devices", () => {
  const api = () => (Cypress.expose("apiBaseUrl") as string) || "http://localhost:8000";
  const phoneHeaders = {
    "X-Kora-Client": "mobile/1.0.0 (ios)",
    "X-Kora-Device-Id": "cypress-phone-0001",
    "X-Kora-Device-Name": "Cypress iPhone",
  };

  it("shows a signed-in phone and signs it out from the web", () => {
    const password = "Cypress1!Devices";
    // Own account: revoking sessions must not disturb the shared cached owner.
    cy.apiRegister({ password, fullName: "Cypress Devices Owner" }).then((account) => {
      // A phone signs in: body tokens, a mobile device row.
      cy.request({
        method: "POST",
        url: `${api()}/api/v1/auth/login`,
        headers: phoneHeaders,
        body: { email: account.email, password },
      }).then((login) => {
        expect(login.body.refresh_token, "mobile gets a body refresh token").to.be.a("string");
        const refreshToken = login.body.refresh_token as string;

        cy.loginSession("owner", { email: account.email, password });
        cy.visitApp("/app/settings/security");
        cy.get("[data-testid=device-sessions]").within(() => {
          cy.contains("This device").should("be.visible");
          cy.contains("[data-testid=device-row]", "Cypress iPhone")
            .should("contain.text", "Kora 1.0.0")
            .within(() => cy.contains("button", "Sign out").click());
        });
        cy.contains("button", "Sign out device").click();
        cy.contains(/Cypress iPhone was signed out/i).should("be.visible");
        cy.get("[data-testid=device-sessions]").should("not.contain.text", "Cypress iPhone");

        // The phone's refresh token no longer works.
        cy.request({
          method: "POST",
          url: `${api()}/api/v1/auth/refresh`,
          headers: phoneHeaders,
          body: { refresh_token: refreshToken, device_id: phoneHeaders["X-Kora-Device-Id"] },
          failOnStatusCode: false,
        })
          .its("status")
          .should("eq", 401);
      });
    });
  });
});
