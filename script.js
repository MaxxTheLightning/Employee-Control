// script.js
let currentDate = new Date();
let employees = [{ name: "You" }];
let tasks = [];

function renderMonth() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  document.getElementById("currentMonth").innerText = `${currentDate.toLocaleString("default", {
    month: "long",
  })} ${year}`;

  const head = document.getElementById("timelineHead");
  const body = document.getElementById("timelineBody");
  head.innerHTML = "";
  body.innerHTML = "";

  const headRow = document.createElement("tr");
  headRow.appendChild(document.createElement("th"));
  for (let i = 1; i <= daysInMonth; i++) {
    const th = document.createElement("th");
    const date = new Date(year, month, i);
    th.innerText = i;
    if (date.getDay() === 0 || date.getDay() === 6) {
      th.classList.add("weekend");
    }
    headRow.appendChild(th);
  }
  head.appendChild(headRow);

  employees.forEach(emp => {
    const row = document.createElement("tr");
    const label = document.createElement("td");
    label.innerText = emp.name;
    label.className = "employee-label";
    row.appendChild(label);

    for (let i = 1; i <= daysInMonth; i++) {
      const cell = document.createElement("td");
      const date = new Date(year, month, i);
      if (date.getDay() === 0 || date.getDay() === 6) {
        cell.classList.add("weekend");
      }
      cell.ondragover = e => {
        e.preventDefault();
        cell.classList.add("drag-over");
      };
      cell.ondragleave = () => cell.classList.remove("drag-over");
      cell.ondrop = e => {
        e.preventDefault();
        cell.classList.remove("drag-over");
      
        const taskId = e.dataTransfer.getData("text");
        const taskEl = document.getElementById(taskId);
        const taskData = tasks.find(t => t.id === taskId);
        if (!taskData) return;
      
        // Убираем задачу из предыдущего контейнера, если она где-то стояла
        if (taskEl.parentElement && taskEl.parentElement !== document.getElementById("taskList")) {
          taskEl.parentElement.innerHTML = "";
        }
      
        // Находим индекс ячейки
        const cells = Array.from(cell.parentElement.querySelectorAll("td")).slice(1); // без первой (имя)
        const startIndex = cells.indexOf(cell);
        if (startIndex === -1) return;
      
        const endIndex = startIndex + taskData.days - 1;
        if (endIndex >= cells.length) {
          alert("Task doesn't fit in remaining days!");
          return;
        }
      
        // Проверяем, что все ячейки свободны
        for (let i = startIndex; i <= endIndex; i++) {
          if (cells[i].children.length > 0) {
            alert("Some cells are already occupied!");
            return;
          }
        }
      
        // Создаём визуальный элемент задачи
        taskEl.style.position = "absolute";
        taskEl.style.left = "0";
        taskEl.style.top = "0";
        taskEl.style.height = "100%";
        taskEl.style.width = `${taskData.days * 35}px`;
        taskEl.draggable = true;
        taskEl.ondragstart = ev => ev.dataTransfer.setData("text", taskId);
      
        // Добавляем задачу в первую ячейку
        cell.appendChild(taskEl);
      
        // Отмечаем ячейки как занятые
        for (let i = startIndex; i <= endIndex; i++) {
          cells[i].dataset.busy = "true";
        }
      };      
      row.appendChild(cell);
    }
    body.appendChild(row);
  });
}

function addEmployee() {
  const name = prompt("Enter employee name:");
  if (name) {
    employees.push({ name });
    renderMonth();
  }
}

  // --- Модальное окно ---
const modal = document.getElementById("taskModal");
const closeBtn = document.querySelector(".close");
const createTaskBtn = document.getElementById("createTask");

function openModal() {
  document.getElementById("taskName").value = "";
  document.getElementById("taskDays").value = "";
  document.getElementById("taskColor").value = "";
  modal.style.display = "flex";
}

function closeModal() {
  modal.style.display = "none";
}

// Закрытие крестиком
closeBtn.onclick = closeModal;

// Закрытие при клике вне окна
window.onclick = e => {
  if (e.target === modal) closeModal();
};

// Кнопка “Add Task” теперь просто открывает модалку
document.getElementById("addTask").onclick = openModal;

// --- Создание задачи ---
createTaskBtn.onclick = () => {
  const title = document.getElementById("taskName").value.trim();
  const days = parseInt(document.getElementById("taskDays").value, 10);
  const color = document.getElementById("taskColor").value.trim();

  if (!title || isNaN(days) || days <= 0 || !color) {
    alert("Please fill in all fields correctly!");
    return;
  }

  const taskId = `task-${Date.now()}`;
  const task = document.createElement("div");
  task.className = "task";
  task.id = taskId;
  task.draggable = true;
  task.dataset.days = days;
  task.style.backgroundColor = color;
  task.style.width = `${days * 35}px`;
  task.innerText = title;

  // drag
  task.ondragstart = e => e.dataTransfer.setData("text", taskId);

  // правая кнопка
  task.oncontextmenu = e => {
    e.preventDefault();
    const taskList = document.getElementById("taskList");

    if (task.parentElement && task.parentElement.id !== "taskList") {
      task.parentElement.innerHTML = "";
      task.style.position = "relative";
      taskList.appendChild(task);
    } else {
      task.remove();
      const idx = tasks.findIndex(t => t.id === taskId);
      if (idx !== -1) tasks.splice(idx, 1);
    }
  };

  document.getElementById("taskList").appendChild(task);
  tasks.push({ id: taskId, title, days, color });
  closeModal();
};

// Event bindings
document.getElementById("addEmployee").onclick = addEmployee;
document.getElementById("prevMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderMonth();
};
document.getElementById("nextMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderMonth();
};

// Initial render
renderMonth();