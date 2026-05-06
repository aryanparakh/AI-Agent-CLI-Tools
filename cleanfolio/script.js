/* Generated behavior */
document.addEventListener("DOMContentLoaded", () => {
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
