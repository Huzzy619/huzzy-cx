import { createStudioAgent, STUDIO_CONFIG, studioApi } from "../../support/studio";

describe("Agent Studio performance (STUDIO-50)", () => {
  it("matches the fleet figures for this agent", () => {
    cy.loginSession("owner").then((session) => {
      createStudioAgent(session, STUDIO_CONFIG).then((agent) => {
        cy.task("db:seedAgentConversations", { agentId: agent.id, resolved: 3, abandoned: 1 });
        studioApi(session, "GET", "/analytics/agents").then((fleet) => {
          const row = fleet.body.items.find((item: { agent_id: string }) => item.agent_id === agent.id);
          expect(row.conversations).to.eq(4);
          cy.visitApp(`/app/designer/voice-agents/${agent.id}`);
          cy.get('[data-cy="studio-rail-performance"]').click();
          cy.get('[data-cy="perf-conversations"]').should("have.text", String(row.conversations));
          cy.get('[data-cy="perf-resolved"]').should("have.text", `${row.ai_resolved_rate}%`);
          cy.get('[data-cy="perf-escalated"]').should("have.text", `${row.escalated_rate}%`);
          cy.get('[data-cy="perf-versions"]').should("contain", "v1");
          cy.get('[data-cy="perf-cost"]').should("contain", "—");
        });
      });
    });
  });
});
