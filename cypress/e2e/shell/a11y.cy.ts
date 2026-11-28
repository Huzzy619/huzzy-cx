// S23 · CMP-50: no serious or critical axe violations on any console route (owner sees every route).

const routes = [
  "/app",
  "/app/designer/voice-agents",
  "/app/designer/workflows",
  "/app/designer/campaigns",
  "/app/workspace/omnichannel",
  "/app/workspace/history",
  "/app/workspace/performance",
  "/app/customers",
  "/app/supervisor/queues",
  "/app/supervisor/agents",
  "/app/supervisor/qa-studio",
  "/app/supervisor/approvals",
  "/app/developer/api-keys",
  "/app/developer/webhooks",
  "/app/settings/organisation",
  "/app/settings/team",
  "/app/settings/security",
  "/app/settings/contact-centres",
  "/app/settings/telephony",
  "/app/settings/messaging",
  "/app/settings/integrations",
  "/app/settings/billing",
  "/app/settings/compliance",
  "/app/activity",
  "/app/reports",
  "/app/profile",
];

describe("Accessibility · every console route", () => {
  routes.forEach((route) => {
    it(`${route} has no serious or critical axe violations`, () => {
      cy.loginSession("owner").then(() => {
        cy.visitApp(route);
        cy.get("aside").should("be.visible");
        // Let async content settle so axe sees the loaded page, not skeletons.
        cy.get('[data-slot="skeleton"]', { timeout: 20000 }).should("not.exist");
        cy.checkA11y({ exclude: ['[aria-label="Kora CX home"]', "nextjs-portal"] });
      });
    });
  });
});
