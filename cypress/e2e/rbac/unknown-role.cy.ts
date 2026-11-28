// S18 · IA-02: an unrecognised role fails closed to the persona gate, never the Agent workspace.

describe("RBAC · unknown role", () => {
  it("a member whose role the console doesn't recognise sees the gate, not the desk", () => {
    cy.apiRegister().then((owner) => {
      cy.task("db:setMembershipRole", { email: owner.email, role: "auditor" }).should("eq", "1");
      cy.loginSession("owner", { email: owner.email });
      cy.visitApp("/app/workspace/omnichannel");
      cy.get('[data-cy="persona-gate"]').should("contain", "isn’t recognised");
      cy.get('[data-cy="desk-offers"]').should("not.exist");
      cy.get("aside").contains("Escalation desk").should("not.exist");
    });
  });
});
