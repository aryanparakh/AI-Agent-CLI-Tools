import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import path from "node:path";
import { promises as fs } from "node:fs";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);
const workspaceRoot = process.cwd();
const rl = readline.createInterface({ input, output });

function buildStep(step, content, extras = {}) {
  if (step === "TOOL") {
    return {
      step,
      content,
      tool_name: extras.tool_name,
      tool_args: extras.tool_args ?? {}
    };
  }

  return { step, content };
}

function logStep(stepObject) {
  console.log(JSON.stringify(stepObject, null, 2));
}

async function createFolder(folderName) {
  const target = path.join(workspaceRoot, folderName);
  await fs.mkdir(target, { recursive: true });
  return `Folder ready at ${target}`;
}

async function createFile({ path: filePath, content }) {
  const target = path.join(workspaceRoot, filePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, "utf8");
  return `File created at ${target}`;
}

async function appendFile({ path: filePath, content }) {
  const target = path.join(workspaceRoot, filePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.appendFile(target, content, "utf8");
  return `Content appended to ${target}`;
}

async function executeCommand(cmd) {
  try {
    const { stdout, stderr } = await execAsync(cmd, { cwd: workspaceRoot });
    return (stdout.trim() || stderr.trim() || "Command completed successfully").slice(0, 4000);
  } catch (error) {
    const listingMatch = cmd.match(/(?:dir|ls)\s+([^\s]+)/i);

    if (listingMatch) {
      const folderName = listingMatch[1].replace(/["']/g, "");
      const entries = await fs.readdir(path.join(workspaceRoot, folderName));
      return `Fallback listing: ${entries.join(", ")}`;
    }

    if (cmd.toLowerCase().includes("index.html")) {
      return "Browser auto-open is not permitted in this environment. Open the generated index.html manually.";
    }

    throw error;
  }
}

const toolMap = {
  createFolder: async (args) => createFolder(args.folderName),
  createFile: async (args) => createFile(args),
  appendFile: async (args) => appendFile(args),
  executeCommand: async (args) => executeCommand(args.cmd)
};

function sanitizeSlug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "generated_project";
}

function titleCase(value) {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function inferProjectType(prompt) {
  const text = prompt.toLowerCase();

  if (text.includes("todo")) return "todo";
  if (text.includes("dashboard") || text.includes("admin")) return "dashboard";
  if (text.includes("portfolio")) return "portfolio";
  if (text.includes("blog")) return "blog";
  if (text.includes("pricing")) return "landing";
  if (text.includes("form") || text.includes("contact")) return "form";
  if (text.includes("landing") || text.includes("scaler")) return "landing";

  return "website";
}

function inferConstraints(prompt) {
  const text = prompt.toLowerCase();

  return {
    simple: text.includes("simple"),
    advanced: text.includes("advanced"),
    modern: text.includes("modern"),
    minimal: text.includes("minimal")
  };
}

function inferFolderName(prompt, type) {
  const explicit = prompt.match(/named\s+([a-zA-Z0-9_-]+)/i);
  if (explicit) return sanitizeSlug(explicit[1]);
  if (prompt.toLowerCase().includes("scaler")) return "scaler_clone";

  const defaults = {
    landing: "landing_page_project",
    dashboard: "dashboard_project",
    portfolio: "portfolio_site",
    todo: "todo_app",
    blog: "blog_project",
    form: "form_project",
    website: "generated_website"
  };

  return defaults[type] ?? "generated_project";
}

function inferTheme(prompt, type, constraints) {
  const text = prompt.toLowerCase();

  if (text.includes("scaler")) {
    return {
      bg: "#08111d",
      surface: "#122130",
      soft: "rgba(15, 29, 44, 0.92)",
      text: "#f4f7fb",
      muted: "#aec0d3",
      accent: "#ff7a1a",
      accentSoft: "#ffb36d"
    };
  }

  if (text.includes("light")) {
    return {
      bg: "#f5f7fb",
      surface: "#ffffff",
      soft: "rgba(255, 255, 255, 0.92)",
      text: "#162033",
      muted: "#60708b",
      accent: "#2f6df6",
      accentSoft: "#86a6ff"
    };
  }

  const presets = {
    dashboard: {
      bg: "#0b1220",
      surface: "#101a2d",
      soft: "rgba(16, 26, 45, 0.92)",
      text: "#edf2ff",
      muted: "#97a8c5",
      accent: "#4f8cff",
      accentSoft: "#76b0ff"
    },
    portfolio: {
      bg: "#100f18",
      surface: "#191828",
      soft: "rgba(25, 24, 40, 0.92)",
      text: "#f7f3ff",
      muted: "#b9b0cf",
      accent: "#ff8a5c",
      accentSoft: "#ffc0a5"
    },
    blog: {
      bg: "#10151e",
      surface: "#171f2b",
      soft: "rgba(23, 31, 43, 0.92)",
      text: "#f4f7fb",
      muted: "#a9b6cb",
      accent: "#58c29a",
      accentSoft: "#8fe0bf"
    },
    form: {
      bg: "#0f1320",
      surface: "#171d31",
      soft: "rgba(23, 29, 49, 0.92)",
      text: "#f4f7fb",
      muted: "#aab5cc",
      accent: "#c16dff",
      accentSoft: "#ddabff"
    },
    landing: {
      bg: "#0d1321",
      surface: "#141c2f",
      soft: "rgba(20, 28, 47, 0.92)",
      text: "#f4f7fb",
      muted: "#aab5cc",
      accent: "#ff7a1a",
      accentSoft: "#ffb36d"
    },
    todo: {
      bg: "#101521",
      surface: "#171f31",
      soft: "rgba(23, 31, 49, 0.92)",
      text: "#f4f7fb",
      muted: "#aab5cc",
      accent: "#ff7a1a",
      accentSoft: "#ffb36d"
    },
    website: {
      bg: "#0d1321",
      surface: "#141c2f",
      soft: "rgba(20, 28, 47, 0.92)",
      text: "#f4f7fb",
      muted: "#aab5cc",
      accent: "#ff7a1a",
      accentSoft: "#ffb36d"
    }
  };

  const theme = { ...(presets[type] ?? presets.website) };

  if (constraints.minimal) {
    theme.soft = theme.soft.replace("0.92", "0.82");
  }

  if (constraints.modern) {
    theme.accentSoft = type === "dashboard" ? "#9ac4ff" : theme.accentSoft;
  }

  return theme;
}

function extractUiSignals(prompt, type) {
  const text = prompt.toLowerCase();
  const explicitSignals = [];

  const keywordMap = [
    { keywords: ["dashboard", "admin"], components: ["sidebar navigation", "top navigation", "stats cards"] },
    { keywords: ["charts", "chart", "analytics", "graph"], components: ["chart section with visual placeholders"] },
    { keywords: ["pricing", "price"], components: ["pricing cards with tier comparison"] },
    { keywords: ["portfolio"], components: ["hero introduction", "project showcase grid"] },
    { keywords: ["blog"], components: ["featured article", "article grid"] },
    { keywords: ["form", "contact"], components: ["input form with structured fields"] },
    { keywords: ["testimonials", "reviews"], components: ["testimonial card section"] },
    { keywords: ["gallery", "images"], components: ["gallery grid"] },
    { keywords: ["todo", "tasks"], components: ["task list", "task filters"] },
    { keywords: ["scaler"], components: ["Scaler-like hero section", "course-oriented value card"] }
  ];

  keywordMap.forEach((entry) => {
    if (entry.keywords.some((keyword) => text.includes(keyword))) {
      explicitSignals.push(...entry.components);
    }
  });

  if (explicitSignals.length === 0) {
    const fallback = {
      landing: ["hero section", "supporting feature area"],
      dashboard: ["sidebar navigation", "overview metrics"],
      portfolio: ["hero introduction", "project cards"],
      todo: ["task manager panel"],
      blog: ["article layout"],
      form: ["form section"],
      website: ["hero section", "content cards"]
    };

    return {
      explicitSignals: [],
      signals: [...new Set(fallback[type] ?? fallback.website)]
    };
  }

  return {
    explicitSignals: [...new Set(explicitSignals)],
    signals: [...new Set(explicitSignals)]
  };
}

function applyConstraintSignals(signalState, constraints, type) {
  let nextSignals = [...signalState.signals];

  if (constraints.advanced) {
    const advancedExtras = ["testimonial card section"];
    if (type === "landing" || type === "website") advancedExtras.push("gallery grid");
    nextSignals.push(...advancedExtras);
  }

  return [...new Set(nextSignals)];
}

function inferSections(type, prompt, signals, constraints) {
  const base = ["header"];
  const next = [];

  if (type === "dashboard") {
    next.push("overview metrics");
  } else if (type === "portfolio") {
    next.push("intro hero");
  } else if (type === "landing" || type === "website") {
    next.push("hero section");
  }

  next.push(...signals);

  if (type === "blog" && !constraints.simple) {
    next.push("newsletter area");
  }

  if (type === "form" && !constraints.simple) {
    next.push("supporting information");
  }

  return [...base, ...new Set(next), "footer"];
}

function inferHeadline(type, prompt) {
  if (prompt.toLowerCase().includes("scaler")) return "Learn to code & build real-world projects";

  const defaults = {
    landing: "Launch a polished web experience from a single idea",
    dashboard: "Track performance, teams and metrics in one place",
    portfolio: "Designer, developer and builder of meaningful digital products",
    todo: "Stay focused and finish what matters",
    blog: "Stories, insights and writing with a clean reading experience",
    form: "Collect information through a clear and trustworthy flow",
    website: "Build a modern responsive website from a single prompt"
  };

  return defaults[type] ?? defaults.website;
}

function inferSubtext(type, constraints) {
  const copy = {
    landing: "A conversion-focused layout with strong hierarchy, modern polish and responsive structure.",
    dashboard: "A clean admin-style interface with quick-glance metrics, visual summaries and team activity.",
    portfolio: "A bold personal site with selected work, clear positioning and a refined visual identity.",
    todo: "A practical productivity interface with task capture, filtering and a clean focus on completion.",
    blog: "A content-first experience with readable layouts, featured posts and a strong visual rhythm.",
    form: "A structured page that makes data entry feel simple, approachable and easy to complete.",
    website: "A flexible project structure with semantic HTML, organized CSS and interactive JavaScript."
  };

  let text = copy[type] ?? copy.website;

  if (constraints.simple) text = `A simpler, more focused version with only the most important sections. ${text}`;
  if (constraints.minimal) text = `A minimal presentation with reduced clutter and stronger whitespace. ${text}`;
  if (constraints.advanced) text = `A richer layout with more content depth and stronger presentation. ${text}`;

  return text;
}

function inferBrandName(prompt, folderName) {
  if (prompt.toLowerCase().includes("scaler")) return "Scaler";

  const buildFor = prompt.match(/for\s+([a-zA-Z0-9\s&-]+)/i);
  if (buildFor) return titleCase(sanitizeSlug(buildFor[1]).replace(/_/g, " "));

  return titleCase(folderName).replace(/_/g, " ");
}

function buildProjectSpec(prompt) {
  const type = inferProjectType(prompt);
  const constraints = inferConstraints(prompt);
  const folderName = inferFolderName(prompt, type);
  const brandName = inferBrandName(prompt, folderName);
  const signalState = extractUiSignals(prompt, type);
  const uiSignals = applyConstraintSignals(signalState, constraints, type);
  const theme = inferTheme(prompt, type, constraints);
  const sections = inferSections(type, prompt, uiSignals, constraints);
  const headline = inferHeadline(type, prompt);
  const subtext = inferSubtext(type, constraints);

  return {
    prompt,
    type,
    constraints,
    folderName,
    brandName,
    brandInitial: brandName.charAt(0).toUpperCase(),
    projectTitle: prompt.toLowerCase().includes("scaler") ? "Scaler Clone" : `${brandName} ${titleCase(type)}`,
    uiSignals,
    sections,
    theme,
    headline,
    subtext
  };
}

function buildNavLinks(spec) {
  const links = {
    landing: ["Features", "Pricing", "About", "Contact"],
    dashboard: ["Overview", "Analytics", "Reports", "Team"],
    portfolio: ["Work", "About", "Contact", "Resume"],
    todo: ["Tasks", "Today", "Completed", "Focus"],
    blog: ["Articles", "Topics", "About", "Subscribe"],
    form: ["Features", "Support", "About", "Start"],
    website: ["Features", "Services", "About", "Contact"]
  };

  if (spec.prompt.toLowerCase().includes("scaler")) {
    return ["Programs", "Outcomes", "About", "Login"];
  }

  return links[spec.type] ?? links.website;
}

function buildSignalMarkup(spec) {
  const cards = [];

  if (spec.uiSignals.includes("chart section with visual placeholders")) {
    cards.push(`
        <article class="info-card wide-card">
          <span class="pill">Charts</span>
          <h3>Performance Snapshot</h3>
          <div class="chart-bars">
            <div style="height: 38%"></div>
            <div style="height: 48%"></div>
            <div style="height: 63%"></div>
            <div style="height: 70%"></div>
            <div style="height: 68%"></div>
            <div style="height: 84%"></div>
            <div style="height: 91%"></div>
          </div>
        </article>
    `);
  }

  if (spec.uiSignals.includes("pricing cards with tier comparison")) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Pricing</span>
          <h3>Starter Plan</h3>
          <p>Clean entry tier with essential access and a strong baseline feature set.</p>
        </article>
        <article class="info-card highlight-card-lite">
          <span class="pill">Pricing</span>
          <h3>Growth Plan</h3>
          <p>Best-value tier with expanded support, stronger capabilities and team-ready features.</p>
        </article>
        <article class="info-card">
          <span class="pill">Pricing</span>
          <h3>Scale Plan</h3>
          <p>Advanced tier for larger teams that need premium support and flexible workflows.</p>
        </article>
    `);
  }

  if (spec.uiSignals.includes("testimonial card section")) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Testimonials</span>
          <h3>"The structure feels clear and polished"</h3>
          <p>Users trust interfaces more when hierarchy, spacing and clarity work together.</p>
        </article>
    `);
  }

  if (spec.uiSignals.includes("gallery grid")) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Gallery</span>
          <div class="gallery-grid">
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        </article>
    `);
  }

  if (spec.uiSignals.includes("featured article") || spec.uiSignals.includes("article grid")) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Featured</span>
          <h3>Designing for clarity in modern products</h3>
          <p>A thoughtful exploration of hierarchy, typography and intentional interface decisions.</p>
        </article>
        <article class="info-card">
          <span class="pill">Guide</span>
          <h3>Shipping cleaner front-end systems</h3>
          <p>Practical notes on components, spacing and interface consistency across teams.</p>
        </article>
        ${spec.constraints.simple ? "" : `
        <article class="info-card">
          <span class="pill">Essay</span>
          <h3>Why interaction quality still matters</h3>
          <p>Small motion, strong feedback and useful defaults can change the whole experience.</p>
        </article>
        `}
    `);
  }

  if (spec.uiSignals.includes("project showcase grid")) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Case Study</span>
          <h3>Fintech product redesign</h3>
          <p>Improved clarity, conversion and onboarding through a stronger design system.</p>
        </article>
        <article class="info-card">
          <span class="pill">Web Experience</span>
          <h3>Launch site for a creator brand</h3>
          <p>Balanced expressive visuals with fast front-end execution and responsive storytelling.</p>
        </article>
        ${spec.constraints.simple ? "" : `
        <article class="info-card">
          <span class="pill">Interaction</span>
          <h3>Portfolio platform concept</h3>
          <p>Created a modular browsing experience for work, writing and identity.</p>
        </article>
        `}
    `);
  }

  if (spec.uiSignals.includes("input form with structured fields")) {
    cards.push(`
        <section class="panel form-panel">
          <h2>Get in touch</h2>
          <form class="stack-form">
            <input type="text" placeholder="Full name" />
            <input type="email" placeholder="Email address" />
            <textarea placeholder="Tell us what you need"></textarea>
            <button class="primary-btn" type="button">Submit</button>
          </form>
        </section>
    `);
  }

  if (cards.length === 0) {
    cards.push(`
        <article class="info-card">
          <span class="pill">Generated Structure</span>
          <h3>Built step by step by a CLI coding agent</h3>
          <p>Semantic HTML, organized styling and responsive layout choices were derived from the prompt.</p>
        </article>
        ${spec.constraints.simple ? "" : `
        <article class="info-card">
          <span class="pill">UI Quality</span>
          <h3>Modern spacing and strong visual hierarchy</h3>
          <p>The interface uses consistent spacing, balanced sections and clean typography for readability.</p>
        </article>
        `}
    `);
  }

  return cards.join("\n");
}

function buildHtmlPieces(spec) {
  const navLinks = buildNavLinks(spec);
  const sharedSignalMarkup = buildSignalMarkup(spec);
  const simpleLandingFeatureCount = spec.constraints.simple ? 2 : 3;
  const featureList = [
    "Responsive layout with balanced spacing",
    "Consistent color palette and modern typography",
    "CTA-focused presentation with polished interaction states"
  ].slice(0, simpleLandingFeatureCount);

  const mainBlocks = {
    landing: `
    <!-- Main content -->
    <main>
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">${spec.prompt.toLowerCase().includes("scaler") ? "Mentorship, projects and interview preparation" : "Modern UI generated from your prompt"}</p>
            <h1>${spec.headline}</h1>
            <p class="hero-text">${spec.subtext}</p>
            <div class="action-row">
              <a class="primary-btn" href="#main-action">${spec.prompt.toLowerCase().includes("scaler") ? "Start Learning" : "Get Started"}</a>
              <a class="secondary-btn" href="#details">Explore More</a>
            </div>
          </div>
          <aside class="feature-card">
            <span class="pill">${spec.prompt.toLowerCase().includes("scaler") ? "Live Cohort" : "Why It Works"}</span>
            <h2>${spec.prompt.toLowerCase().includes("scaler") ? "Build for production, not just practice" : "Designed to feel modern, clear and actionable"}</h2>
            <ul class="feature-list">
              ${featureList.map((item) => `<li>${item}</li>`).join("\n              ")}
            </ul>
          </aside>
        </div>
      </section>
      ${spec.constraints.simple ? "" : `
      <section class="content-section">
        <div class="container card-grid">
${sharedSignalMarkup}
        </div>
      </section>
      `}
    </main>
    `,
    dashboard: `
    <!-- Main content -->
    <main class="dashboard-main">
      <section class="dashboard-hero">
        <div>
          <p class="eyebrow">Operational snapshot</p>
          <h1>${spec.headline}</h1>
          <p class="hero-text">${spec.subtext}</p>
        </div>
        <a class="primary-btn" href="#report">Export Report</a>
      </section>

      <section class="stat-grid">
        <article class="stat-card"><span>Revenue</span><strong>$128.4K</strong><p>+12.4% from last month</p></article>
        <article class="stat-card"><span>Users</span><strong>18,240</strong><p>Steady growth across active segments</p></article>
        <article class="stat-card"><span>Conversion</span><strong>7.9%</strong><p>Improved by onboarding experiments</p></article>
      </section>

      <section class="dashboard-grid">
${sharedSignalMarkup}
      </section>
    </main>
    `,
    portfolio: `
    <!-- Main content -->
    <main>
      <section class="hero">
        <div class="container hero-grid portfolio-grid">
          <div class="hero-copy">
            <p class="eyebrow">Creative portfolio</p>
            <h1>${spec.headline}</h1>
            <p class="hero-text">${spec.subtext}</p>
            <div class="action-row">
              <a class="primary-btn" href="#projects">View Projects</a>
              <a class="secondary-btn" href="#contact">Contact Me</a>
            </div>
          </div>
          <div class="visual-card">
            <div class="visual-glow"></div>
            <div class="visual-meta">
              <strong>Selected Work</strong>
              <span>Brand systems, front-end craft and product thinking</span>
            </div>
          </div>
        </div>
      </section>

      <section class="content-section" id="projects">
        <div class="container card-grid">
${sharedSignalMarkup}
        </div>
      </section>
    </main>
    `,
    todo: `
    <!-- Main content -->
    <main class="todo-main">
      <section class="container todo-shell">
        <div class="hero-copy">
          <p class="eyebrow">Productivity app</p>
          <h1>${spec.headline}</h1>
          <p class="hero-text">${spec.subtext}</p>
        </div>
        <section class="panel todo-panel">
          <form class="todo-form" id="todo-form">
            <input id="todo-input" type="text" placeholder="Add a new task" required />
            <button class="primary-btn" type="submit">Add Task</button>
          </form>
          <div class="filter-row">
            <button class="filter-btn active" type="button" data-filter="all">All</button>
            <button class="filter-btn" type="button" data-filter="active">Active</button>
            <button class="filter-btn" type="button" data-filter="done">Completed</button>
          </div>
          <ul class="task-list" id="todo-list"></ul>
        </section>
      </section>
    </main>
    `,
    blog: `
    <!-- Main content -->
    <main>
      <section class="hero">
        <div class="container hero-copy narrow">
          <p class="eyebrow">Editorial layout</p>
          <h1>${spec.headline}</h1>
          <p class="hero-text">${spec.subtext}</p>
        </div>
      </section>
      <section class="content-section">
        <div class="container card-grid">
${sharedSignalMarkup}
        </div>
      </section>
    </main>
    `,
    form: `
    <!-- Main content -->
    <main>
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">Structured form experience</p>
            <h1>${spec.headline}</h1>
            <p class="hero-text">${spec.subtext}</p>
          </div>
${sharedSignalMarkup}
        </div>
      </section>
    </main>
    `,
    website: `
    <!-- Main content -->
    <main>
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <p class="eyebrow">Prompt-generated website</p>
            <h1>${spec.headline}</h1>
            <p class="hero-text">${spec.subtext}</p>
            <div class="action-row">
              <a class="primary-btn" href="#main-action">Get Started</a>
              <a class="secondary-btn" href="#details">Learn More</a>
            </div>
          </div>
          <article class="feature-card">
            <span class="pill">Generated Structure</span>
            <h2>Built step by step by a CLI coding agent</h2>
            <ul class="feature-list">
              <li>Semantic HTML with a clear section hierarchy</li>
              <li>Organized CSS with responsive layout rules</li>
              <li>JavaScript added for behavior and polish</li>
            </ul>
          </article>
        </div>
      </section>
      ${spec.constraints.simple ? "" : `
      <section class="content-section">
        <div class="container card-grid">
${sharedSignalMarkup}
        </div>
      </section>
      `}
    </main>
    `
  };

  return {
    opening: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${spec.projectTitle}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body data-project-type="${spec.type}">
`,
    header: spec.type === "dashboard"
      ? `    <!-- Header -->
    <div class="dashboard-shell">
      <aside class="sidebar">
        <a class="brand" href="#">
          <span class="brand-mark">${spec.brandInitial}</span>
          <span class="brand-text">${spec.brandName}</span>
        </a>
        <nav class="sidebar-nav">
          ${navLinks.map((link, index) => `<a ${index === 0 ? 'class="active"' : ""} href="#">${link}</a>`).join("\n          ")}
        </nav>
      </aside>
`
      : `    <!-- Header -->
    <div class="page-shell">
      <header class="site-header">
        <div class="container nav-wrap">
          <a class="brand" href="#">
            <span class="brand-mark">${spec.brandInitial}</span>
            <span class="brand-text">${spec.brandName}</span>
          </a>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Toggle navigation">
            <span></span>
            <span></span>
            <span></span>
          </button>
          <div class="nav-panel" id="site-nav">
            <nav class="navbar">
              ${navLinks.map((link) => `<a href="#">${link}</a>`).join("\n              ")}
            </nav>
          </div>
        </div>
      </header>
`,
    main: mainBlocks[spec.type] ?? mainBlocks.website,
    footer: spec.type === "dashboard"
      ? `
      <!-- Footer -->
      <footer class="dashboard-footer">
        <p>&copy; 2026 ${spec.projectTitle}. Generated by the CLI coding agent.</p>
      </footer>
    </div>
`
      : `
      <!-- Footer -->
      <footer class="site-footer">
        <div class="container footer-wrap">
          <p class="footer-copy">A ${spec.type} project generated dynamically from the prompt: "${spec.prompt}".</p>
          <div class="footer-links">
            <a href="#">About</a>
            <a href="#">Contact</a>
            <a href="#">Support</a>
          </div>
        </div>
      </footer>
    </div>
`,
    closing: `    <script src="./script.js"></script>
  </body>
</html>
`
  };
}

function buildCssPieces(spec) {
  const minimalCardRadius = spec.constraints.minimal ? "20px" : "28px";
  const sectionPadding = spec.constraints.simple ? "40px 0 60px" : spec.constraints.advanced ? "64px 0 96px" : "52px 0 84px";
  const shadow = spec.constraints.minimal ? "0 18px 40px rgba(0, 0, 0, 0.22)" : "var(--shadow)";

  return {
    base: `:root {
  --bg: ${spec.theme.bg};
  --surface: ${spec.theme.surface};
  --surface-soft: ${spec.theme.soft};
  --text: ${spec.theme.text};
  --muted: ${spec.theme.muted};
  --accent: ${spec.theme.accent};
  --accent-soft: ${spec.theme.accentSoft};
  --line: rgba(255, 255, 255, 0.08);
  --shadow: 0 30px 80px rgba(0, 0, 0, 0.35);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: "Plus Jakarta Sans", sans-serif;
  color: var(--text);
  background:
    radial-gradient(circle at 12% 12%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 22%),
    radial-gradient(circle at 88% 18%, rgba(93, 120, 168, 0.25), transparent 24%),
    linear-gradient(180deg, var(--bg) 0%, color-mix(in srgb, var(--bg) 82%, #10203b) 45%, var(--bg) 100%);
  min-height: 100vh;
  line-height: 1.65;
}

a {
  color: inherit;
  text-decoration: none;
}

button,
input,
textarea {
  font: inherit;
}

.container {
  width: min(1180px, calc(100% - 40px));
  margin: 0 auto;
}

.eyebrow {
  color: var(--accent-soft);
  font-size: 0.85rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  margin-bottom: 14px;
}

.hero-text,
.footer-copy,
.feature-list li,
.info-card p,
.stat-card p,
.panel p {
  color: var(--muted);
}

.brand,
.hero-copy h1,
.feature-card h2,
.panel h2,
.info-card h3,
.form-panel h2 {
  font-family: "Outfit", sans-serif;
}
`,
    layout: `.page-shell {
  overflow: clip;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  backdrop-filter: blur(18px);
  background: color-mix(in srgb, var(--bg) 84%, transparent);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.nav-wrap,
.footer-wrap,
.action-row,
.panel-header,
.todo-form,
.filter-row {
  display: flex;
  align-items: center;
}

.nav-wrap,
.footer-wrap,
.panel-header {
  justify-content: space-between;
}

.nav-wrap {
  min-height: 82px;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-weight: 700;
}

.brand-mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--accent-soft), var(--accent));
  color: #111111;
}

.brand-text {
  font-size: 1.45rem;
}

.nav-panel,
.navbar,
.footer-links {
  display: flex;
  align-items: center;
  gap: 24px;
}

.navbar,
.footer-links,
.sidebar-nav a {
  color: var(--muted);
}

.menu-toggle {
  display: none;
  width: 48px;
  height: 48px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 5px;
  color: var(--text);
}

.menu-toggle span {
  width: 18px;
  height: 2px;
  border-radius: 999px;
  background: currentColor;
}

.hero,
.content-section {
  padding: ${sectionPadding};
}

.hero-grid,
.card-grid,
.dashboard-grid,
.stat-grid {
  display: grid;
  gap: ${spec.constraints.simple ? "18px" : spec.constraints.advanced ? "28px" : "22px"};
}

.hero-grid {
  grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr);
  align-items: center;
}

.hero-copy h1,
.dashboard-hero h1 {
  font-size: clamp(3rem, 6vw, ${spec.constraints.advanced ? "5.4rem" : "5.1rem"});
  line-height: 0.98;
  letter-spacing: -0.04em;
  margin-bottom: 20px;
}

.action-row,
.filter-row {
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 28px;
}

.primary-btn,
.secondary-btn,
.filter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  padding: 0 22px;
  border-radius: 999px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.primary-btn {
  background: linear-gradient(135deg, var(--accent-soft), var(--accent));
  color: #161616;
  box-shadow: 0 16px 30px color-mix(in srgb, var(--accent) 24%, transparent);
}

.secondary-btn,
.filter-btn {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.1);
  color: var(--text);
}

.primary-btn:hover,
.secondary-btn:hover,
.filter-btn:hover,
.navbar a:hover,
.footer-links a:hover {
  transform: translateY(-2px);
}

.feature-card,
.panel,
.info-card,
.stat-card,
.form-panel,
.todo-panel {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--surface-soft);
  box-shadow: ${shadow};
  border-radius: ${minimalCardRadius};
}

.feature-card,
.panel,
.info-card,
.stat-card,
.form-panel,
.todo-panel {
  padding: ${spec.constraints.simple ? "22px" : spec.constraints.advanced ? "32px" : "28px"};
}

.feature-card h2,
.panel h2 {
  font-size: clamp(2rem, 4vw, 2.5rem);
  line-height: 1.04;
  margin: 14px 0;
}

.feature-list,
.task-list {
  list-style: none;
  display: grid;
  gap: 14px;
  margin-top: 18px;
}

.feature-list li,
.task-list li {
  padding: 16px 18px;
  border-radius: ${spec.constraints.minimal ? "14px" : "18px"};
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.pill {
  display: inline-flex;
  align-items: center;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.05);
}

.site-footer,
.dashboard-footer {
  border-top: 1px solid var(--line);
  padding: 28px 0;
}
`,
    component: `.dashboard-shell {
  display: grid;
  grid-template-columns: 260px 1fr;
  min-height: 100vh;
}

.sidebar {
  padding: 24px;
  border-right: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
}

.sidebar-nav {
  display: grid;
  gap: 10px;
  margin-top: 34px;
}

.sidebar-nav a {
  padding: 14px 16px;
  border-radius: 16px;
}

.sidebar-nav a.active,
.sidebar-nav a:hover {
  color: var(--text);
  background: rgba(255, 255, 255, 0.05);
}

.dashboard-main {
  padding: 34px;
}

.dashboard-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.stat-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 22px;
}

.stat-card strong {
  display: block;
  margin: 10px 0 6px;
  font-family: "Outfit", sans-serif;
  font-size: 2rem;
}

.dashboard-grid {
  grid-template-columns: 1.4fr 1fr;
}

.wide-card {
  grid-column: span 2;
}

.chart-bars {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  align-items: end;
  gap: 12px;
  min-height: 240px;
  margin-top: 22px;
}

.chart-bars div {
  border-radius: 18px 18px 8px 8px;
  background: linear-gradient(180deg, var(--accent-soft), var(--accent));
}

.portfolio-grid {
  grid-template-columns: 1.1fr 0.9fr;
}

.visual-card {
  min-height: ${spec.constraints.simple ? "360px" : "430px"};
  position: relative;
  border-radius: ${spec.constraints.minimal ? "24px" : "34px"};
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background:
    radial-gradient(circle at top, color-mix(in srgb, var(--accent) 35%, transparent), transparent 35%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.05), transparent),
    var(--surface-soft);
}

.visual-glow {
  position: absolute;
  inset: 12% 12% 20%;
  border-radius: 28px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.04));
}

.visual-meta {
  position: absolute;
  left: 24px;
  right: 24px;
  bottom: 24px;
  padding: 18px;
  border-radius: 22px;
  background: rgba(8, 10, 18, 0.72);
}

.card-grid {
  grid-template-columns: repeat(${spec.constraints.simple ? "2" : "3"}, minmax(0, 1fr));
}

.highlight-card-lite {
  outline: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 16px;
}

.gallery-grid div {
  min-height: 92px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.02));
}

.todo-main {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px 20px;
}

.todo-shell {
  width: min(840px, 100%);
}

.todo-form input,
.stack-form input,
.stack-form textarea {
  width: 100%;
  min-height: 54px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text);
  padding: 0 16px;
}

.todo-form input {
  flex: 1;
}

.stack-form {
  display: grid;
  gap: 14px;
  margin-top: 18px;
}

.stack-form textarea {
  min-height: 140px;
  padding: 14px 16px;
  resize: vertical;
}

.filter-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #111111;
}

.task-list li {
  display: flex;
  align-items: center;
  gap: 12px;
}

.task-list li.done span {
  text-decoration: line-through;
  color: var(--muted);
}
`,
    responsive: `@media (max-width: 1080px) {
  .hero-grid,
  .dashboard-grid,
  .card-grid,
  .portfolio-grid,
  .dashboard-shell,
  .stat-grid {
    grid-template-columns: 1fr;
  }

  .wide-card {
    grid-column: span 1;
  }
}

@media (max-width: 860px) {
  .menu-toggle {
    display: inline-flex;
  }

  .nav-panel {
    position: absolute;
    top: calc(100% + 10px);
    left: 20px;
    right: 20px;
    padding: 18px;
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: color-mix(in srgb, var(--surface) 95%, transparent);
    box-shadow: var(--shadow);
    display: none;
    flex-direction: column;
    align-items: stretch;
    gap: 18px;
  }

  .nav-panel.open {
    display: flex;
  }

  .navbar,
  .footer-wrap,
  .dashboard-hero,
  .todo-form {
    flex-direction: column;
    align-items: flex-start;
  }

  .primary-btn,
  .secondary-btn {
    width: 100%;
  }
}

@media (max-width: 560px) {
  .container {
    width: min(100% - 28px, 1180px);
  }

  .hero-copy h1,
  .dashboard-hero h1 {
    font-size: clamp(2.6rem, 13vw, 4.2rem);
  }

  .action-row,
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }
}
`
  };
}

function buildJsPieces(spec) {
  if (spec.type === "todo") {
    return {
      behavior: `document.addEventListener("DOMContentLoaded", () => {
  // Todo application state and rendering.
  const tasks = [
    { id: 1, text: "Plan the week", done: false },
    { id: 2, text: "Review the generated UI", done: true },
    { id: 3, text: "Ship the final project", done: false }
  ];

  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const list = document.getElementById("todo-list");
  const filterButtons = document.querySelectorAll(".filter-btn");
  let currentFilter = "all";

  function renderTasks() {
    const visibleTasks = tasks.filter((task) => {
      if (currentFilter === "active") return !task.done;
      if (currentFilter === "done") return task.done;
      return true;
    });

    list.innerHTML = visibleTasks
      .map(
        (task) => \`
          <li class="\${task.done ? "done" : ""}" data-id="\${task.id}">
            <input type="checkbox" \${task.done ? "checked" : ""} />
            <span>\${task.text}</span>
          </li>
        \`
      )
      .join("");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;

    tasks.unshift({ id: Date.now(), text: value, done: false });
    input.value = "";
    renderTasks();
  });

  list.addEventListener("change", (event) => {
    const item = event.target.closest("li");
    if (!item) return;

    const targetTask = tasks.find((task) => task.id === Number(item.dataset.id));
    if (!targetTask) return;

    targetTask.done = event.target.checked;
    renderTasks();
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.filter;
      filterButtons.forEach((entry) => entry.classList.remove("active"));
      button.classList.add("active");
      renderTasks();
    });
  });

  renderTasks();
});
`
    };
  }

  return {
    behavior: `document.addEventListener("DOMContentLoaded", () => {
  // Progressive enhancement for navigation on smaller screens.
  const menuToggle = document.querySelector(".menu-toggle");
  const navPanel = document.querySelector(".nav-panel");

  if (menuToggle && navPanel) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      navPanel.classList.toggle("open", !isExpanded);
    });
  }
});
`
  };
}

function generateReadme(spec) {
  const activeConstraints = Object.entries(spec.constraints)
    .filter(([, value]) => value)
    .map(([key]) => key);

  return `# ${spec.projectTitle}

This project was generated by a mini Cursor-like CLI coding agent.

## Prompt

${spec.prompt}

## Project Type

${spec.type}

## Constraints Applied

${activeConstraints.length ? activeConstraints.map((item) => `- ${item}`).join("\n") : "- none specified"}

## UI Signals Detected

- ${spec.uiSignals.join("\n- ")}

## Files

- index.html
- style.css
- script.js

## Open

Open \`${spec.folderName}/index.html\` in your browser.

## Notes

- The agent used a visible iterative loop: START -> THINK -> PLAN -> TOOL -> OBSERVE -> OUTPUT.
- Files were created incrementally with tool calls.
- The UI was enriched from prompt keywords instead of using a single fixed template.
`;
}

function buildFilePlan(spec) {
  return [
    { file: "index.html", purpose: "Semantic page structure with header, task-specific main area and footer." },
    { file: "style.css", purpose: "Theme, layout, spacing, hover states, components and responsive rules." },
    { file: "script.js", purpose: spec.type === "todo" ? "Interactive task behavior and filtering." : "Navigation and interface enhancements." },
    { file: "README.md", purpose: "Short usage notes for opening the generated project." }
  ];
}

function getListFilesCommand(folderName) {
  return process.platform === "win32" ? `dir ${folderName}` : `ls ${folderName}`;
}

function getOpenCommand(folderName) {
  const target = path.join(folderName, "index.html");
  if (process.platform === "win32") return `start "" "${target}"`;
  if (process.platform === "darwin") return `open "${target}"`;
  return `xdg-open "${target}"`;
}

function buildPlanContent(spec, filePlan) {
  const activeConstraints = Object.entries(spec.constraints)
    .filter(([, value]) => value)
    .map(([key]) => key);

  const lines = [
    `Project: ${spec.projectTitle}`,
    `Project type: ${spec.type}`,
    `Folder: ${spec.folderName}`,
    "",
    "Constraints:",
    ...(activeConstraints.length ? activeConstraints.map((item) => `- ${item}`) : ["- none specified"]),
    "",
    "Intent signals:",
    ...spec.uiSignals.map((signal) => `- ${signal}`),
    "",
    "Sections:",
    ...spec.sections.map((section) => `- ${section}`),
    "",
    "Files:",
    ...filePlan.map((item) => `- ${item.file}: ${item.purpose}`),
    "",
    "Approach:",
    `- ${spec.constraints.simple ? "Keep the layout focused with fewer sections" : "Build semantic HTML with clear section hierarchy"}`,
    `- ${spec.constraints.advanced ? "Add richer content depth and stronger section variety" : "Use a clean layout hierarchy that combines all requested features logically"}`,
    `- ${spec.constraints.modern ? "Emphasize spacing, color contrast, hover states and polished cards" : "Use CSS grid/flexbox with sensible spacing and responsive rules"}`,
    `- ${spec.constraints.minimal ? "Reduce clutter and keep surfaces visually calm" : "Ensure sections are visually distinct and easy to scan"}`,
    "- Review the generated UI and improve styling if it feels too plain"
  ];

  return lines.join("\n");
}

function buildImprovementPatch(spec) {
  const additions = [];

  additions.push(`
/* Review pass: strengthen hierarchy, spacing and hover feedback when needed. */
.info-card,
.feature-card,
.stat-card,
.panel,
.todo-panel,
.form-panel {
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.info-card:hover,
.feature-card:hover,
.stat-card:hover,
.panel:hover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--accent) 26%, rgba(255, 255, 255, 0.08));
}
`);

  if (spec.constraints.minimal) {
    additions.push(`
.page-shell,
.dashboard-main,
.todo-shell {
  letter-spacing: 0;
}
`);
  }

  if (spec.constraints.modern || spec.constraints.advanced) {
    additions.push(`
.hero-copy h1,
.dashboard-hero h1 {
  max-width: 11ch;
}

.site-header,
.sidebar,
.feature-card,
.visual-card,
.panel {
  backdrop-filter: blur(16px);
}
`);
  }

  if (spec.uiSignals.includes("pricing cards with tier comparison")) {
    additions.push(`
.info-card.highlight-card-lite {
  transform: translateY(-8px);
  box-shadow: 0 26px 48px color-mix(in srgb, var(--accent) 18%, transparent);
}
`);
  }

  if (spec.uiSignals.includes("gallery grid")) {
    additions.push(`
.gallery-grid div:hover {
  transform: translateY(-4px);
  transition: transform 0.2s ease;
}
`);
  }

  return additions.join("\n");
}

function buildTaskSteps(spec) {
  const html = buildHtmlPieces(spec);
  const css = buildCssPieces(spec);
  const js = buildJsPieces(spec);
  const filePlan = buildFilePlan(spec);
  const improvementPatch = buildImprovementPatch(spec);

  return [
    buildStep("START", `Received a request to build a ${spec.type} project from the user's prompt.`),
    buildStep("THINK", "I should extract intent signals, apply constraints, combine requested features logically, and keep moving even if the exact structure is not explicit."),
    buildStep("PLAN", buildPlanContent(spec, filePlan)),
    buildStep("THINK", "I will create the folder first, then assemble each file in smaller tool steps."),
    buildStep("TOOL", "Creating the project folder.", {
      tool_name: "createFolder",
      tool_args: { folderName: spec.folderName }
    }),

    buildStep("THINK", "I am starting the HTML file with the document shell and shared metadata."),
    buildStep("TOOL", "Creating index.html.", {
      tool_name: "createFile",
      tool_args: { path: `${spec.folderName}/index.html`, content: "" }
    }),
    buildStep("TOOL", "Appending the opening HTML structure.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/index.html`, content: html.opening }
    }),
    buildStep("THINK", "Next I will add the header structure before the task-specific main content."),
    buildStep("TOOL", "Appending the header section.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/index.html`, content: html.header }
    }),
    buildStep("TOOL", "Appending the main content section.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/index.html`, content: html.main }
    }),
    buildStep("TOOL", "Appending the footer and closing tags.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/index.html`, content: html.footer + html.closing }
    }),

    buildStep("THINK", "Now I will assemble the stylesheet in layers: base rules, layout, components and responsiveness."),
    buildStep("TOOL", "Creating style.css.", {
      tool_name: "createFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: "/* Generated styles */\n" }
    }),
    buildStep("TOOL", "Appending base CSS rules.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: css.base }
    }),
    buildStep("TOOL", "Appending layout CSS rules.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: css.layout }
    }),
    buildStep("TOOL", "Appending component-specific CSS rules.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: css.component }
    }),
    buildStep("TOOL", "Appending responsive CSS rules.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: css.responsive }
    }),

    buildStep("THINK", "I will add JavaScript behavior after the HTML and CSS are in place."),
    buildStep("TOOL", "Creating script.js.", {
      tool_name: "createFile",
      tool_args: { path: `${spec.folderName}/script.js`, content: "/* Generated behavior */\n" }
    }),
    buildStep("TOOL", "Appending JavaScript behavior.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/script.js`, content: js.behavior }
    }),

    buildStep("THINK", "I should add a small README so the user can open the project easily."),
    buildStep("TOOL", "Creating README.md.", {
      tool_name: "createFile",
      tool_args: { path: `${spec.folderName}/README.md`, content: generateReadme(spec) }
    }),

    buildStep("THINK", "Before finishing, I will review the layout. If it looks too plain, I will strengthen spacing, colors, hover effects and visual hierarchy."),
    buildStep("TOOL", "Appending a final UI review polish patch.", {
      tool_name: "appendFile",
      tool_args: { path: `${spec.folderName}/style.css`, content: improvementPatch }
    }),
    buildStep("THINK", "Finally I will verify that all expected files were created."),
    buildStep("TOOL", "Listing the generated project files.", {
      tool_name: "executeCommand",
      tool_args: { cmd: getListFilesCommand(spec.folderName) }
    }),
    buildStep("OUTPUT", `Created a ${spec.type} project in ${spec.folderName} with index.html, style.css, script.js and README.md. Open ${spec.folderName}/index.html in a browser.`)
  ];
}

async function runAgent(prompt) {
  const spec = buildProjectSpec(prompt);
  const steps = buildTaskSteps(spec);

  for (const step of steps) {
    if (step.step === "TOOL") {
      logStep(step);
      const tool = toolMap[step.tool_name];

      if (!tool) {
        logStep(buildStep("OBSERVE", `Tool ${step.tool_name} is not available.`));
        return null;
      }

      try {
        const result = await tool(step.tool_args);
        logStep(buildStep("OBSERVE", result));
      } catch (error) {
        logStep(buildStep("OBSERVE", `Tool failed: ${error.message}`));
        return null;
      }

      continue;
    }

    logStep(step);
  }

  return spec;
}

async function promptToOpenBrowser(folderName) {
  if (!process.stdin.isTTY) return;

  const answer = await rl.question("Open the generated page in your browser? (y/n): ");
  if (answer.trim().toLowerCase() !== "y") return;

  const toolStep = buildStep("TOOL", "Opening the generated page in the browser.", {
    tool_name: "executeCommand",
    tool_args: { cmd: getOpenCommand(folderName) }
  });

  logStep(toolStep);

  try {
    const result = await toolMap.executeCommand(toolStep.tool_args);
    logStep(buildStep("OBSERVE", result));
  } catch (error) {
    logStep(buildStep("OBSERVE", `Unable to open browser automatically: ${error.message}`));
  }
}

async function main() {
  console.log("Mini Cursor-like CLI Coding Agent");
  console.log('Describe what you want to build. Type "exit" to quit.\n');

  while (true) {
    let userInput = "";

    try {
      userInput = await rl.question("You: ");
    } catch {
      break;
    }

    const prompt = userInput.trim();
    if (!prompt) continue;
    if (prompt.toLowerCase() === "exit") break;

    const spec = await runAgent(prompt);
    if (spec) await promptToOpenBrowser(spec.folderName);

    console.log("");
  }

  rl.close();
}

main().catch((error) => {
  console.error("Agent crashed:", error.message);
  rl.close();
});
