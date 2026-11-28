export {};

// S20 DAG-41: diff before publish lists the changed step and its changed fields.

const line = {
  schema_version: 1,
  nodes: [
    { id: "t", type: "cx", position: { x: 80, y: 120 }, data: { kind: "trigger", label: "Start", config: { event: "interaction.completed" } } },
    { id: "e", type: "cx", position: { x: 360, y: 120 }, data: { kind: "end", label: "Finish", config: { outcome: "resolved" } } },
  ],
  edges: [{ id: "e1", source: "t", target: "e" }],
};

describe("Workflow diff before publish", () => {
  it("changing one step shows it in the publish summary and the diff list", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", { name: `Diff ${Date.now()}`, draft: line }).then((workflow) => {
      cy.tenantRequest("POST", `/workflows/definitions/${workflow.id}/publish`);
      cy.tenantRequest("POST", `/workflows/definitions/${workflow.id}/drafts?from_version=1`);
      cy.visitApp(`/app/designer/workflows/${workflow.id}`);
      cy.get('[data-cy="workflow-canvas"]').should("have.attr", "data-mode", "draft");
      cy.contains(".react-flow__node", "Finish").click();
      cy.get("#selected-node").clear().type("Finish v2");

      cy.get('[data-cy="workflow-publish"]').should("not.be.disabled").click();
      cy.get('[data-cy="publish-diff-summary"]').should("contain", "1 changed").and("contain", "since live v1");
      cy.get('[data-cy="review-changes"]').click();
      cy.get('[data-cy="diff-panel"]').within(() => {
        cy.get('[data-cy="diff-changed"]').should("have.length", 1).and("contain", "Finish v2").and("contain", "Label");
      });
      cy.get('.react-flow__node [data-diff="changed"]').should("have.length", 1);
      cy.get('[data-cy="diff-panel"]').contains("button", "Back to publish").click();
      cy.get('[data-cy="publish-dialog"]').should("be.visible");
    });
  });
});
