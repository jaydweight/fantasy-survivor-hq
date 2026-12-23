(() => {
  const sidebar = document.getElementById("sidebar");
  const scrim = document.getElementById("sidebarScrim");
  const toggle = document.getElementById("menuToggle");

  const closeMenu = () => {
    sidebar?.classList.remove("open");
    scrim?.classList.remove("show");
  };

  toggle?.addEventListener("click", () => {
    sidebar?.classList.toggle("open");
    scrim?.classList.toggle("show");
  });

  scrim?.addEventListener("click", closeMenu);
  sidebar?.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
})();