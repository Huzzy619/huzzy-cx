// S24 · IA-21/22 · IA §3.2: each persona's sidebar has at most five groups; Settings and Developer are single entries.

type Role = "owner" | "admin" | "supervisor" | "agent" | "finance";

const expected: Record<Role, { groups: Record<string, string[]>; footer: string[] }> = {
  owner: {
    groups: {
      Home: ["Overview"],
      Build: ["Voice agents", "Workflows", "Campaigns"],
      Operate: ["Floor", "Escalation desk", "Approvals", "Quality reviews"],
      Insights: ["Conversations", "Reports", "Customers"],
    },
    footer: ["Settings", "Developer"],
  },
  supervisor: {
    groups: {
      Home: ["Overview"],
      Operate: ["Floor", "Escalation desk", "Approvals", "Quality reviews"],
      Insights: ["Conversations", "Reports", "Customers"],
    },
    footer: [],
  },
  agent: {
    groups: {
      Home: ["Overview"],
      Work: ["Escalation desk", "My conversations", "My performance"],
      Insights: ["Customers"],
    },
    footer: [],
  },
  admin: {
    groups: { Home: ["Overview"], Insights: ["Conversations", "Reports"] },
    footer: ["Settings"],
  },
  finance: { groups: { Billing: ["Billing"] }, footer: [] },
};

describe("Shell · navigation groups", () => {
  (Object.keys(expected) as Role[]).forEach((role) => {
    it(`${role}: sidebar groups and footer match the IA`, () => {
      cy.loginSession(role).then(() => {
        cy.visitApp(role === "finance" ? "/app/settings/billing" : "/app");
        const { groups, footer } = expected[role];
        cy.get('aside nav[aria-label="Console"] [data-cy="nav-group"]').should("have.length", Object.keys(groups).length);
        Object.entries(groups).forEach(([title, items]) => {
          cy.get(`aside [data-cy="nav-group"][data-title="${title}"]`).within(() => {
            cy.get("a").should("have.length", items.length);
            items.forEach((label, index) => cy.get("a").eq(index).should("contain", label));
          });
        });
        cy.get('aside [data-cy="nav-footer"] a').should("have.length", footer.length);
        footer.forEach((label) => cy.get('aside [data-cy="nav-footer"]').contains("a", label));
        // Settings pages are never listed one by one in the sidebar any more.
        cy.get("aside").contains("a", "Telephony").should("not.exist");
      });
    });
  });
});
