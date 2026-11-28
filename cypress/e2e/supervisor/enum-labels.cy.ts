// S18 · CMP-03 / CMP-66: domain enums render as words, never as raw codes like round_robin.

const RAW_ENUM = /\b[a-z]+_[a-z_]+\b/;

function expectNoRawEnums() {
  cy.get("main, [data-slot='card'], table").should(($els) => {
    const text = $els.toArray().map((el) => el.innerText).join("\n");
    expect(text.match(RAW_ENUM)?.[0] ?? null, "raw enum on screen").to.eq(null);
  });
}

describe("Supervisor · enum labels", () => {
  it("queues show routing strategy as words", () => {
    cy.loginSession("supervisor").then(() => {
      cy.visitApp("/app/supervisor/queues");
      cy.contains("td", /Round robin/).should("be.visible");
      expectNoRawEnums();
    });
  });

  it("agents and agent detail show status and delivery as words", () => {
    cy.loginSession("supervisor").then((session) => {
      // A desk offer gives this member a desk profile, so the roster has a row.
      cy.seedDeskOffer(session);
      cy.visitApp("/app/supervisor/agents");
      cy.get("tbody tr").should("have.length.at.least", 1);
      cy.get("tbody tr").first().should("contain", "Active").and("contain", "Browser softphone");
      expectNoRawEnums();
      cy.get("tbody tr").first().find("a").first().click();
      cy.location("pathname").should("match", /\/app\/supervisor\/agents\/.+/);
      cy.contains("Checking your session…").should("not.exist");
      cy.contains("Browser softphone").should("be.visible");
      expectNoRawEnums();
    });
  });
});
