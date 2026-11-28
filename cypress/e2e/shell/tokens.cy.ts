// S22 · TOK-01 / TOK-20: coral text uses the AA brand-text token; nothing in the console renders below 11px.

describe("Shell · tokens", () => {
  it("the active nav item uses --brand-text, not raw coral", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app");
      cy.get('aside a[aria-current="page"]').then(($a) => {
        const win = $a[0].ownerDocument.defaultView as Window;
        const expected = win.getComputedStyle(win.document.documentElement).getPropertyValue("--brand-text").trim();
        const probe = win.document.createElement("span");
        probe.style.color = expected;
        win.document.body.appendChild(probe);
        const expectedRgb = win.getComputedStyle(probe).color;
        probe.remove();
        expect(win.getComputedStyle($a[0]).color).to.eq(expectedRgb);
      });
    });
  });

  it("no visible text in the console shell is smaller than 11px", () => {
    cy.loginSession("owner").then(() => {
      cy.visitApp("/app/settings/billing");
      cy.document().then((doc) => {
        const tooSmall = Array.from(doc.querySelectorAll("aside *, header *, main *, [data-cy] *"))
          .filter((el) => (el as HTMLElement).offsetParent !== null && el.childNodes.length && Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent?.trim()))
          .map((el) => ({ el, size: parseFloat(getComputedStyle(el).fontSize) }))
          .filter(({ size }) => size < 11);
        expect(tooSmall.map(({ el, size }) => `${el.tagName}.${(el as HTMLElement).className} ${size}px`)).to.deep.eq([]);
      });
    });
  });
});
