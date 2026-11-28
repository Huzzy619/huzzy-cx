// S18 · IA-32 / IA-50…56: supervisors reach the desk from the nav; each persona's Overview leads with its own job.

const cases: { role: "agent" | "supervisor" | "admin"; primary: RegExp; href: string }[] = [
  { role: "agent", primary: /Go to escalation desk/, href: "/app/workspace/omnichannel" },
  { role: "supervisor", primary: /Open floor/, href: "/app/supervisor" },
  { role: "admin", primary: /Invite team/, href: "/app/settings/team" },
];

/** Route prefixes each persona may not open (lib/persona.ts accessRules). */
const FORBIDDEN: Record<"agent" | "supervisor" | "admin", string[]> = {
  agent: ["/app/settings", "/app/designer", "/app/developer", "/app/supervisor"],
  supervisor: ["/app/settings", "/app/designer", "/app/developer"],
  admin: ["/app/workspace", "/app/designer", "/app/developer", "/app/supervisor"],
};

describe("RBAC · persona Overview and nav", () => {
  it("supervisors see Escalation desk in the sidebar and can open it", () => {
    cy.loginSession("supervisor").then(() => {
      cy.visitApp("/app");
      cy.get("aside").contains("a", "Escalation desk").click();
      cy.location("pathname").should("eq", "/app/workspace/omnichannel");
      cy.get('[data-cy="persona-gate"]').should("not.exist");
    });
  });

  cases.forEach(({ role, primary, href }) => {
    it(`${role} Overview leads with "${primary.source}"`, () => {
      cy.loginSession(role).then(() => {
        cy.visitApp("/app");
        cy.get('[data-cy="onboarding-checklist"]').should("not.exist");
        cy.get('[data-cy="overview-primary-cta"]').should("match", "a").and("have.attr", "href", href).invoke("text").should("match", primary);
        cy.contains("a", "New voice agent").should("not.exist");
        // No Overview link may lead into the access gate for this persona.
        cy.get("[data-cy='overview'] a[href^='/app']").each(($a) => {
          const href = $a.attr("href") as string;
          FORBIDDEN[role].forEach((prefix) => expect(href.startsWith(prefix), `${role} link ${href}`).to.eq(false));
        });
        if (role === "admin") cy.get("[data-cy='overview'] a[href='/app/workspace/history']").should("not.exist");
      });
    });
  });
});
