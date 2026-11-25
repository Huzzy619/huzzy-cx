// ***********************************************************
// Global E2E support — loaded before every spec.
// ***********************************************************

import "./commands";

// Keep auth/console noise from failing unrelated marketing specs.
Cypress.on("uncaught:exception", (error) => {
  // React dev-only perf.measure noise raised by server-component redirects; not a product error.
  if (/ResizeObserver loop|Hydration|loading chunk|cannot have a negative time stamp/i.test(error.message)) {
    return false;
  }
  return undefined;
});

// Hide Next.js portal overlays that intercept clicks during local E2E.
beforeEach(() => {
  cy.on("window:load", () => {
    cy.document({ log: false }).then((doc) => {
      if (doc.head.querySelector("[data-cy-hide-overlays]")) return;
      const style = doc.createElement("style");
      style.setAttribute("data-cy-hide-overlays", "1");
      style.textContent = `
        [data-next-badge-root],
        [data-nextjs-dev-indicator],
        [data-issues-collapse],
        nextjs-portal {
          display: none !important;
          pointer-events: none !important;
        }
      `;
      doc.head.appendChild(style);
    });
  });
});
