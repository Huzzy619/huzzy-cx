export {};

// S20 DAG-61: a real run paints its path on the version it ran, tinted by each step's status.

const graph = {
  schema_version: 1,
  nodes: [
    { id: "t", type: "cx", position: { x: 60, y: 120 }, data: { kind: "trigger", label: "Start", config: { event: "interaction.completed" } } },
    { id: "w", type: "cx", position: { x: 320, y: 120 }, data: { kind: "timer", label: "Pause", config: { seconds: "5" } } },
    { id: "x", type: "cx", position: { x: 580, y: 40 }, data: { kind: "timer", label: "Retry pause", config: { seconds: "5" } } },
    { id: "e", type: "cx", position: { x: 840, y: 120 }, data: { kind: "end", label: "Finish", config: { outcome: "resolved" } } },
  ],
  edges: [
    { id: "e1", source: "t", target: "w" },
    { id: "e2", source: "w", target: "x" },
    { id: "e3", source: "x", target: "e" },
  ],
};

describe("Workflow run overlay", () => {
  it("node tints match the seeded step statuses and the inspector shows the step record", () => {
    cy.loginSession("owner");
    cy.tenantRequest<{ id: string }>("POST", "/workflows/definitions", { name: `Run ${Date.now()}`, draft: graph }).then((workflow) => {
      cy.tenantRequest("POST", `/workflows/definitions/${workflow.id}/publish`);
      cy.task<{ run_id: string }>("db:seedWorkflowRun", {
        definitionId: workflow.id,
        steps: [
          { node_id: "t", status: "succeeded" },
          { node_id: "w", status: "failed", error: "Timer service unavailable" },
          { node_id: "x", status: "running" },
        ],
        current: "x",
        phase: "waiting_timer",
      }).then(({ run_id }) => {
        cy.visitApp(`/app/designer/workflows/${workflow.id}/runs`);
        cy.get('[data-cy="run-row"]').should("have.length", 1).click();
        cy.location("search").should("contain", `run=${run_id}`);
        cy.get('[data-cy="workflow-canvas"]').should("have.attr", "data-mode", "run");
        cy.get('[data-cy="run-banner"]').should("contain", "v1");
        cy.contains(".react-flow__node", "Start").find("[data-run-state]").should("have.attr", "data-run-state", "done");
        cy.get('.react-flow__node:contains("Retry pause") [data-run-state]').should("have.attr", "data-run-state", "waiting");
        cy.get('[data-run-state="failed"]').should("have.length", 1).and("contain", "Pause");
        cy.contains(".react-flow__node", "Finish").find("[data-run-state]").should("not.exist");

        cy.get('[data-run-state="failed"]').click();
        cy.get('[data-cy="run-step"]').should("contain", "Failed").and("contain", "Timer service unavailable");
        cy.get('[data-cy="run-inspector"]').should("contain", run_id.slice(0, 8)).and("contain", "Not linked to a conversation");
      });
    });
  });
});
