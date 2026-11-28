export {};

// S20 DAG-22/51: an unlabelled branch is an error that blocks Publish; label it on the line to clear it.

describe("Workflow edge labels", () => {
  it("unlabelled condition branch blocks publish until it is named on the line", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", {
      name: `Labels ${Date.now()}`,
      draft: {
        schema_version: 1,
        nodes: [
          { id: "t", type: "cx", position: { x: 60, y: 120 }, data: { kind: "trigger", label: "Start", config: { event: "inbound.voice" } } },
          { id: "c", type: "cx", position: { x: 320, y: 120 }, data: { kind: "condition", label: "Big refund?", config: { expression: "state.amount > 100" } } },
          { id: "y", type: "cx", position: { x: 600, y: 40 }, data: { kind: "end", label: "Yes end", config: { outcome: "resolved" } } },
          { id: "n", type: "cx", position: { x: 600, y: 220 }, data: { kind: "end", label: "No end", config: { outcome: "resolved" } } },
        ],
        edges: [
          { id: "e1", source: "t", target: "c" },
          { id: "e2", source: "c", target: "y", label: "true" },
          { id: "e3", source: "c", target: "n" },
        ],
      },
    }).then((workflow) => {
      cy.visitApp(`/app/designer/workflows/${workflow.id}`);
      cy.get('[data-cy="save-state"]').should("contain", "All changes saved");
      cy.contains('[role="alert"]', /Big refund\?.*has a path with no label/).should("be.visible");
      cy.get('[data-cy="workflow-publish"]').should("be.disabled");

      cy.get('[data-cy="edge-label"][data-missing="true"]').should("have.length", 1).click();
      cy.get('[data-cy="edge-label-editor"]').should("be.visible");
      cy.selectByLabel('[data-cy="edge-label-editor"] [aria-label="Path label"]', /^false$/);
      cy.get('[data-cy="edge-label"][data-edge-id="e3"]').should("contain", "false");
      cy.get('[data-cy="edge-label"][data-missing="true"]').should("not.exist");
      cy.contains(/has a path with no label/).should("not.exist");
      cy.get('[data-cy="workflow-publish"]').should("not.be.disabled");
      // Autosave picks the label up.
      cy.get('[data-cy="save-state"]', { timeout: 20000 }).should("contain", "All changes saved");
    });
  });
});
