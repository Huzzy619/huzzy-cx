export {};

// S20 DAG-30/31: a published version is read-only; "Create draft from vN" makes it editable and the switcher shows both.

const line = (outcome: string) => ({
  schema_version: 1,
  nodes: [
    { id: "t", type: "cx", position: { x: 80, y: 120 }, data: { kind: "trigger", label: "Start", config: { event: "interaction.completed" } } },
    { id: "e", type: "cx", position: { x: 360, y: 120 }, data: { kind: "end", label: "Finish", config: { outcome } } },
  ],
  edges: [{ id: "e1", source: "t", target: "e" }],
});

describe("Workflow draft from published", () => {
  it("v1 opens read-only → create draft from v1 → editable, switcher shows draft and live", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", { name: `Live ${Date.now()}`, draft: line("resolved") }).then((workflow) => {
      cy.tenantRequest("POST", `/workflows/definitions/${workflow.id}/publish`);
      cy.visitApp(`/app/designer/workflows/${workflow.id}`);
      cy.get('[data-cy="workflow-canvas"]').should("have.attr", "data-mode", "live");
      cy.get('[data-cy="version-badge"]').should("contain", "PUBLISHED v1");
      cy.get('[data-cy="published-note"]').should("contain", "Version 1 is live").and("contain", "read-only");
      cy.get('[data-cy="step-library"]').should("not.exist");
      cy.get('[data-cy="workflow-publish"]').should("not.exist");
      cy.contains(".react-flow__node", "Finish").click();
      cy.get("#selected-node").should("be.disabled");

      cy.get('[data-cy="create-draft"]').should("contain", "Create draft from v1").click();
      cy.get('[data-cy="workflow-canvas"]').should("have.attr", "data-mode", "draft");
      cy.get('[data-cy="version-switcher"]').within(() => {
        cy.get('[data-cy="version-switch-draft"]').should("have.attr", "aria-selected", "true").and("contain", "from v1");
        cy.get('[data-cy="version-switch-live"]').should("contain", "PUBLISHED v1");
      });
      cy.get('[data-cy="step-library"]').should("be.visible");
      cy.contains(".react-flow__node", "Finish").click();
      cy.get("#selected-node").should("not.be.disabled").clear().type("Finish edited");
      cy.get('[data-cy="save-state"]', { timeout: 20000 }).should("contain", "All changes saved");

      cy.get('[data-cy="version-switch-live"]').click();
      cy.get('[data-cy="workflow-canvas"]').should("have.attr", "data-mode", "live");
      cy.contains(".react-flow__node", "Finish").should("not.contain", "edited");
      cy.get('[data-cy="version-switch-draft"]').click();
      cy.contains(".react-flow__node", "Finish edited").should("be.visible");
    });
  });
});
