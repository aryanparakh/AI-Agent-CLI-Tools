document.addEventListener("DOMContentLoaded", () => {
  const animatedSections = document.querySelectorAll(
    ".hero-copy, .highlight-card, .floating-metric, .site-footer, .stat-card, .panel, .project-card"
  );
  const menuToggle = document.querySelector(".menu-toggle");
  const navPanel = document.querySelector(".nav-panel");

  animatedSections.forEach((section, index) => {
    if (!section) return;

    section.classList.add("reveal");
    setTimeout(() => {
      section.classList.add("visible");
    }, 120 * (index + 1));
  });

  if (menuToggle && navPanel) {
    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      navPanel.classList.toggle("open", !isExpanded);
    });
  }
});
