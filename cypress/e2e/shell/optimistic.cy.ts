// S23 · INT-41 / CMP-22: low-risk mutations are optimistic and roll back with a named error; load failures aren't "empty".

describe("Optimistic updates", () => {
  it("marking a notification read shows at once, and rolls back with an error if the server refuses", () => {
    cy.apiRegister().then((owner) => {
      const title = `Ping ${Date.now()}`;
      cy.task("db:seedNotification", { organisationId: owner.organisationId, email: owner.email, title });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");

      // The server is slow and then refuses.
      cy.intercept("POST", "**/notifications/*/read", (req) => {
        req.reply({ delay: 1500, statusCode: 500, body: { detail: "boom" } });
      }).as("read");
      cy.get('button[aria-label="Notifications"]').click();
      cy.contains("1 unread").should("be.visible");
      cy.contains(title).click();
      // Optimistic: unread drops before the server answers…
      cy.contains("1 unread").should("not.exist");
      cy.wait("@read");
      // …and comes back, with an error that says what failed.
      cy.contains("1 unread").should("be.visible");
      cy.contains("Couldn’t mark the notification as read").should("be.visible");
    });
  });

  it("a failed inbox load says so instead of showing an empty inbox", () => {
    cy.loginSession("owner").then(() => {
      // The page's first load is slow and succeeds; it must not wipe the newer, failed load's error.
      cy.intercept({ method: "GET", url: "**/notifications*", times: 1 }, (req) => {
        req.on("response", (res) => {
          res.setDelay(2500);
        });
      }).as("slowFirst");
      cy.visitApp("/app");
      cy.intercept("GET", "**/notifications*", { statusCode: 500, body: {} }).as("inbox");
      cy.get('button[aria-label="Notifications"]').click();
      cy.wait("@inbox");
      cy.wait("@slowFirst");
      cy.get('[data-cy="notifications-error"]').should("contain", "Couldn’t load notifications");
    });
  });
});

describe("Lists load every page", () => {
  it("25 notifications show as 25 unread, not the API's default page of 20", () => {
    cy.apiRegister().then((owner) => {
      cy.task("db:seedNotification", { organisationId: owner.organisationId, email: owner.email, title: `Bulk ${Date.now()}`, count: 25 });
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app");
      cy.get('button[aria-label="Notifications"]').click();
      cy.contains("25 unread").should("be.visible");
    });
  });
});
