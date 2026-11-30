// Declared conformance inventory for visual-engineering/UI-LAYOUT-INTERACTION@1.0.0
// (pinned at visual-engineering 8da8fbc) for diagnostic.echelonfoundry.com:
// the five hand-written pages in static-site/, styled by the pinned Forma
// marketing bundle (forma.lock) plus static-site/styles.css. No scripts.
// Data only.

export const STANDARD = Object.freeze({ id: "visual-engineering/UI-LAYOUT-INTERACTION", version: "1.0.0", source: "kemiller2002/visual-engineering@8da8fbc" });

export const REPOSITORY = "kemiller2002/echelon-diagnostic-framework";
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;

const link = name => ({ role: "link", name });

// kind: "navigate" (same-site page), "anchor" (in-page target) or
// "external" (another origin: the navigation is observed without leaving the
// sandbox, and a blob/main link must name a file that exists in this repository).
const navigate = (id, name, destination, scope, extra = {}) =>
  ({ id, control: link(name), kind: "navigate", destination, scope, intent: `Navigate to ${destination}`, expectedOutcome: `URL becomes ${destination} and the destination's level-one heading is shown`, ...extra });

const anchor = (id, name, destination, scope) =>
  ({ id, control: link(name), kind: "anchor", destination, scope, intent: `Move to ${destination}`, expectedOutcome: `URL hash becomes ${destination} and the target is in view` });

const external = (id, name, destination, scope) =>
  ({ id, control: link(name), kind: "external", destination, scope, intent: `Open ${destination}`, expectedOutcome: `The browser navigates to ${destination}${destination.includes("/blob/main/") ? ", a file that exists in this repository" : ""}` });

export const ROUTES = Object.freeze([
  { id: "home", path: "/", heading: "Understand the system. Then change it." },
  { id: "learn", path: "/learn.html", heading: "Diagnosis before prescription." },
  { id: "examples", path: "/examples.html", heading: "One grammar. Very different systems." },
  { id: "evidence", path: "/evidence.html", heading: "Trust should be earned in public." },
  { id: "start", path: "/start.html", heading: "Bring one real outcome." }
]);

// The header and footer render on every page. The footer omits the link to
// the page it is on, so those entries are optional on that page only.
const footer = (id, name, destination) => ({ ...navigate(id, name, destination, "footer"), optionalOn: destination });

export const CHROME = Object.freeze([
  anchor("skip-link", "Skip to main content", "#main-content"),
  navigate("brand-home", "Echelon Diagnostic Framework", "/", "banner"),
  navigate("nav-home", "Home", "/", "primary"),
  navigate("nav-learn", "Learn", "/learn.html", "primary"),
  navigate("nav-examples", "Examples", "/examples.html", "primary"),
  navigate("nav-evidence", "Evidence", "/evidence.html", "primary"),
  navigate("nav-start", "Start a diagnosis", "/start.html", "primary"),
  footer("footer-home", "Home", "/"),
  footer("footer-learn", "Learn", "/learn.html"),
  footer("footer-examples", "Examples", "/examples.html"),
  footer("footer-evidence", "Evidence", "/evidence.html"),
  footer("footer-start", "Start", "/start.html"),
  external("footer-source", "Source on GitHub", REPOSITORY_URL, "footer")
]);

const blob = path => `${REPOSITORY_URL}/blob/main/${path}`;

// Peer actions that share a row. Forma's .ef-actions keeps them side by side
// from 390px up; at 320px they wrap and stack (ULI-L10), which is checked as a
// shared left edge with the declared order preserved.
const heroPair = (id, first, second) => ([
  { id: `${id}-row`, relation: "top-edge", edge: "top", ruleId: "ULI-L10", widths: [390, 768, 1280], peers: [link(first), link(second)], rationale: "The hero's primary and secondary actions share one row and align at their top edges" },
  { id: `${id}-stack`, relation: "left-edge", edge: "left", ruleId: "ULI-L10", widths: [320], peers: [link(first), link(second)], rationale: "Where the hero actions wrap, they stack on a shared left edge in the same order" }
]);

export const SURFACES = Object.freeze([
  { id: "chrome", path: "/* (shared header and footer on every page)", kind: "catalog", actions: CHROME, groups: [] },
  { id: "home", path: "/", kind: "catalog", actions: [
    navigate("home-learn", "Learn the framework", "/learn.html", "main"),
    navigate("home-examples", "See it in practice", "/examples.html", "main"),
    navigate("home-claims", "See the current claim registry", "/evidence.html", "main"),
    navigate("home-start", "Build your first diagnosis", "/start.html", "main")
  ], groups: heroPair("home-hero-actions", "Learn the framework", "See it in practice") },
  { id: "learn", path: "/learn.html", kind: "catalog", actions: [
    anchor("learn-begin", "Begin lesson 01", "#lesson-1", "main"),
    navigate("learn-prefer-examples", "Prefer examples?", "/examples.html", "main"),
    anchor("learn-map-1", "Three distinctions", "#lesson-1", "main"),
    anchor("learn-map-2", "Seven moves", "#lesson-2", "main"),
    anchor("learn-map-3", "Choosing depth", "#lesson-3", "main"),
    anchor("learn-map-4", "Knowing when to stop", "#lesson-4", "main"),
    navigate("learn-explore", "Explore examples", "/examples.html", "main")
  ], groups: heroPair("learn-hero-actions", "Begin lesson 01", "Prefer examples?") },
  { id: "examples", path: "/examples.html", kind: "catalog", actions: [
    navigate("examples-try", "Try EDF on your system", "/start.html", "main")
  ], groups: [] },
  { id: "evidence", path: "/evidence.html", kind: "catalog", actions: [
    external("evidence-hypotheses", "Current hypotheses", blob("research/registries/hypothesis-registry.json"), "main"),
    external("evidence-reproducibility", "Reproducibility", blob("docs/edf/validation/reproducibility-findings.md"), "main"),
    external("evidence-claim-rules", "Claim and confidence rules", blob("docs/framework-engineering/claim-and-confidence-policy.md"), "main"),
    external("evidence-protocol", "Validation Protocol v1.2", blob("docs/framework-engineering/validation-protocol-v1.2.md"), "main")
  ], groups: [] },
  { id: "start", path: "/start.html", kind: "catalog", actions: [
    anchor("start-worksheet", "Use the worksheet", "#worksheet", "main"),
    // ULI-A01: the label must describe what the link does. GitHub's blob view
    // is a page that shows the file; it is not a download.
    external("start-template", "Open the Markdown template", blob("docs/edf/templates/edf-0-quick-card.md"), "main")
  ], groups: [] }
]);

export const surfaceForRoute = route => SURFACES.find(surface => surface.id === route.id);

export const declaredActionsFor = route => [
  ...CHROME.map(action => ({ ...action, surfaceId: "chrome" })),
  ...(surfaceForRoute(route)?.actions ?? []).map(action => ({ ...action, surfaceId: route.id }))
];

// Shared Forma defects are reported upstream, not patched here. None is
// expected at present: styles.css already carries the documented MKT-CONTAIN
// bridge (kemiller2002/forma#177).
export const UPSTREAM_DEFECTS = Object.freeze({});
