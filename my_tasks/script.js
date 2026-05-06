document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const list = document.getElementById("todo-list");
  const filterButtons = document.querySelectorAll(".filter-btn");

  const tasks = [
    { id: 1, text: "Plan the week", done: false },
    { id: 2, text: "Finish the landing page draft", done: true },
    { id: 3, text: "Review code before shipping", done: false }
  ];

  let currentFilter = "all";

  function renderTasks() {
    const visibleTasks = tasks.filter((task) => {
      if (currentFilter === "active") return !task.done;
      if (currentFilter === "done") return task.done;
      return true;
    });

    list.innerHTML = visibleTasks
      .map(
        (task) => `
          <li class="todo-item ${task.done ? "done" : ""}" data-id="${task.id}">
            <input type="checkbox" ${task.done ? "checked" : ""} />
            <span>${task.text}</span>
          </li>
        `
      )
      .join("");
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const value = input.value.trim();
    if (!value) return;

    tasks.unshift({
      id: Date.now(),
      text: value,
      done: false
    });

    input.value = "";
    renderTasks();
  });

  list.addEventListener("change", (event) => {
    const item = event.target.closest(".todo-item");
    if (!item) return;

    const taskId = Number(item.dataset.id);
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) return;

    task.done = event.target.checked;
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
