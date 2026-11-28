export {};

// S20 DAG-21: marquee selects several steps; copy/paste and undo work on the group.

const node = (id: string, kind: string, label: string, x: number) => ({
  id,
  type: "cx",
  position: { x, y: 120 },
  data: { kind, label, config: {} },
});

describe("Workflow multi-select", () => {
  it("marquee selects 3 steps → copy + paste makes 6 → undo returns to 3", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", {
      name: `Multi ${Date.now()}`,
      draft: {
        schema_version: 1,
        nodes: [node("a", "timer", "Wait A", 80), node("b", "timer", "Wait B", 340), node("c", "end", "Done", 600)],
        edges: [
          { id: "e1", source: "a", target: "b" },
          { id: "e2", source: "b", target: "c" },
        ],
      },
    }).then((workflow) => {
      cy.visitApp(`/app/designer/workflows/${workflow.id}`);
      cy.get('[data-cy="save-state"]').should("contain", "All changes saved");
      cy.get(".react-flow__node").should("have.length", 3);
      // Give the canvas the full width, then bring every step into view.
      cy.get('[data-cy="toggle-library"]').click();
      cy.get('[data-cy="toggle-settings"]').click();
      cy.get('[data-cy="workflow-canvas"]').scrollIntoView();
      cy.get("body").type("{meta}0");

      // Hold Shift and drag a box around every step.
      cy.get("body").type("{shift}", { release: false });
      // Box around all three steps, from just outside the first to just past the last.
      cy.get(".react-flow__node").then(($nodes) => {
        const rects = [...$nodes].map((el) => el.getBoundingClientRect());
        const left = Math.min(...rects.map((r) => r.left)) - 20;
        const top = Math.min(...rects.map((r) => r.top)) - 20;
        const right = Math.max(...rects.map((r) => r.right)) + 10;
        const bottom = Math.max(...rects.map((r) => r.bottom)) + 10;
        const opts = { button: 0, pointerId: 1, isPrimary: true, pointerType: "mouse", shiftKey: true, force: true };
        cy.get(".react-flow__pane")
          .trigger("pointerdown", { ...opts, clientX: left, clientY: top })
          .trigger("pointermove", { ...opts, clientX: (left + right) / 2, clientY: (top + bottom) / 2 })
          .trigger("pointermove", { ...opts, clientX: right, clientY: bottom })
          .trigger("pointerup", { ...opts, clientX: right, clientY: bottom });
      });
      cy.get("body").type("{shift}");
      cy.get(".react-flow__node.selected").should("have.length", 3);
      cy.get('[data-cy="toggle-settings"]').click();
      cy.get('[data-cy="multi-selection"]').should("contain", "3 steps selected");

      cy.get("body").type("{meta}c").type("{meta}v");
      cy.get(".react-flow__node").should("have.length", 6);
      // Lines between copied steps come along.
      cy.get(".react-flow__edge").should("have.length", 4);

      cy.get('[data-cy="undo"]').click();
      cy.get(".react-flow__node").should("have.length", 3);
    });
  });

  it("shift-click adds to the selection and the group deletes together", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", {
      name: `Shift ${Date.now()}`,
      draft: { schema_version: 1, nodes: [node("a", "timer", "Wait A", 80), node("b", "timer", "Wait B", 340), node("c", "end", "Done", 600)], edges: [] },
    }).then((workflow) => {
      cy.visitApp(`/app/designer/workflows/${workflow.id}`);
      cy.get('[data-cy="save-state"]').should("contain", "All changes saved");
      cy.contains(".react-flow__node", "Wait A").click();
      // React Flow tracks the Shift key itself (keydown), as a real keyboard does.
      cy.get("body").type("{shift}", { release: false });
      cy.contains(".react-flow__node", "Wait B").click({ shiftKey: true });
      cy.get("body").type("{shift}");
      cy.get(".react-flow__node.selected").should("have.length", 2);
      cy.get('[data-cy="multi-selection"]').within(() => cy.contains("button", /Delete 2 steps/).click());
      cy.get(".react-flow__node").should("have.length", 1).and("contain", "Done");
    });
  });
});
