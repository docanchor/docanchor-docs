/* Runs before the first paint, so a saved theme does not flash. */
try {
  var saved = localStorage.getItem("docanchor-theme");
  if (saved === "light" || saved === "dark") document.documentElement.setAttribute("data-theme", saved);
} catch (error) { /* Storage can be off. */ }
document.documentElement.classList.add("js"); // Controls that need a script stay hidden without this.
