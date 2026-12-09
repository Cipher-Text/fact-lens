// The NavBar's `fit` (components/header/NavBar.tsx), run from the root layout before hydration,
// so the items that do not fit are hidden before the first paint (DR-359, IMP-90). Without it
// the centred row moves when React hides them after first paint (CLS on slow loads).
//
// The script adds one <style> rule, not a `hidden` attribute: React renders these <li> elements,
// and an attribute changed before hydration makes React log a hydration mismatch. The NavBar
// removes this rule (by `navFitStyleId`) at the start of its own `fit`, then sets `hidden`.
// Items wrap in order, so the ones that do not fit are the last ones: hide from the first
// item past the first line. Keep it in step with `fit`.
export const navFitStyleId = "nav-fit";

export const navFitScript = [
  "(function(){",
  "var l=document.querySelector('[data-nav-row] ul');",
  "if(!l)return;",
  "var e=Array.prototype.slice.call(l.children);",
  "var f=e[0];",
  "if(!f||l.getClientRects().length===0)return;",
  "var t=f.offsetTop;",
  "var k=e.filter(function(x){return x.offsetTop<=t}).length;",
  "if(k>=e.length)return;",
  "var s=document.createElement('style');",
  `s.id='${navFitStyleId}';`,
  "s.textContent='[data-nav-row] li:nth-child(n+'+(k+1)+'){display:none}';",
  "document.head.appendChild(s);",
  "})();",
].join("");
