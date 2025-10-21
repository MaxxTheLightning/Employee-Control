const CELL_W = 35;

let currentDate = new Date();
let employees = [{ name: "You" }];
let tasks = [];

/**
 * Освободить ячейки, которые занимала задача (если она была в таблице).
 * @param {HTMLElement} taskEl
 */
function freeTaskFromTable(taskEl) {
  if (!taskEl) return;
  const parentTd = taskEl.closest("td");
  if (!parentTd) return;

  const row = parentTd.parentElement;
  const cells = Array.from(row.querySelectorAll("td")).slice(1);
  const startIndex = cells.indexOf(parentTd);
  if (startIndex === -1) return;

  const days = Number(taskEl.dataset.days) || 1;
  const endIndex = startIndex + days - 1;
  for (let i = startIndex; i <= endIndex && i < cells.length; i++) {
    delete cells[i].dataset.busy;
  }

  if (taskEl.parentElement === parentTd) {
    parentTd.removeChild(taskEl);
  }
}

/**
 * Пометить диапазон ячеек занятой
 * @param {HTMLTableCellElement[]} cells - массив ячеек (без первой колонки с именем)
 * @param {number} startIndex
 * @param {number} days
 */
function markCellsBusy(cells, startIndex, days) {
  for (let i = startIndex; i < startIndex + days && i < cells.length; i++) {
    cells[i].dataset.busy = "true";
  }
}

// --------------------- РЕНДЕР ---------------------
function renderMonth() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  document.getElementById("currentMonth").innerText =
    `${currentDate.toLocaleString("default", { month: "long" })} ${year}`;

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
    if (date.getDay() === 0 || date.getDay() === 6) th.classList.add("weekend");
    headRow.appendChild(th);
  }
  head.appendChild(headRow);

  employees.forEach(emp => {
    const row = document.createElement("tr");
    if (emp.isSick)
    {
      row.classList.add("sick");
    }
    const label = document.createElement("td");
    label.innerHTML = `<span class="employee-link" data-empid="${employees.indexOf(emp)}">
  ${emp.displayName || emp.name}
</span>`; 
    label.className = "employee-label";
    row.appendChild(label);

    for (let i = 1; i <= daysInMonth; i++) {
      const cell = document.createElement("td");
      const date = new Date(year, month, i);
      if (date.getDay() === 0 || date.getDay() === 6) cell.classList.add("weekend");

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
        if (!taskEl) return;
        const taskData = tasks.find(t => t.id === taskId);
        if (!taskData) return;

        freeTaskFromTable(taskEl);

        const rowCells = Array.from(cell.parentElement.querySelectorAll("td")).slice(1);
        const startIndex = rowCells.indexOf(cell);
        if (startIndex === -1) return;
        const days = Number(taskData.days) || Number(taskEl.dataset.days) || 1;
        const endIndex = startIndex + days - 1;

        if (endIndex >= rowCells.length) {
          alert("Task doesn't fit in remaining days!");
          return;
        }

        for (let i = startIndex; i <= endIndex; i++) {
          if (rowCells[i].dataset.busy === "true") {
            alert("Some cells are already occupied!");
            return;
          }
        }

        markCellsBusy(rowCells, startIndex, days);

        taskEl.style.position = "absolute";
        taskEl.style.left = "0";
        taskEl.style.top = "0";
        taskEl.style.height = "100%";
        taskEl.style.width = `${days * CELL_W}px`;
        taskEl.dataset.days = days;
        taskEl.dataset.assigned = "true";

        cell.appendChild(taskEl);
      };

      row.appendChild(cell);
    }

    body.appendChild(row);

    // Добавляем обработчик клика по имени сотрудника
    setTimeout(() => {
      document.querySelectorAll(".employee-link").forEach(el => {
        el.onclick = () => openEmployeeViewModal(parseInt(el.dataset.empid));
      });
    }, 0);

  });
}

// --------------------- СОЗДАНИЕ СОТРУДНИКА (модалка) ---------------------
const employeeModal = document.getElementById("employeeModal");
const openEmployeeModal = () => {
  ["empSurname", "empName", "empPatronymic", "empPosition", "empNotes"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  if (employeeModal) employeeModal.style.display = "flex";
};
const closeEmployeeModal = () => {
  if (employeeModal) employeeModal.style.display = "none";
};

const btnAddEmployee = document.getElementById("addEmployee");
if (btnAddEmployee) btnAddEmployee.onclick = openEmployeeModal;
const empModalClose = document.querySelector("#employeeModal .close");
if (empModalClose) empModalClose.onclick = closeEmployeeModal;
window.addEventListener("click", e => {
  if (e.target === employeeModal) closeEmployeeModal();
});

// создание сотрудника (кнопка)
const createEmpBtn = document.getElementById("createEmployee");
if (createEmpBtn) {
  createEmpBtn.onclick = () => {
    const surname = (document.getElementById("empSurname")?.value || "").trim();
    const name = (document.getElementById("empName")?.value || "").trim();
    const patronymic = (document.getElementById("empPatronymic")?.value || "").trim();
    const position = (document.getElementById("empPosition")?.value || "").trim();
    const notes = document.getElementById("empNotes").value.trim();

    if (!surname || !name || !position) {
      alert("Пожалуйста, заполните фамилию, имя и должность!");
      return;
    }

    const shortName = `${surname} ${name.charAt(0)}.`;
    employees.push({ surname, name, patronymic, position, notes, displayName: shortName });
    renderMonth();
    closeEmployeeModal();
  };
}

// --------------------- СОЗДАНИЕ ЗАДАЧИ (модалка) ---------------------
const taskModal = document.getElementById("taskModal");

// ---------- выбор цвета ----------
let selectedColor = null;

function setupColorPicker() {
  const colorOptions = document.querySelectorAll("#colorPicker .color-option");
  colorOptions.forEach(option => {
    option.addEventListener("click", () => {
      colorOptions.forEach(o => o.classList.remove("selected"));
      option.classList.add("selected");
      selectedColor = option.dataset.color;
    });
  });
}

document.addEventListener("DOMContentLoaded", setupColorPicker);

const openCreateModal = () => {
  ["taskName", "taskDays", "taskColor", "taskDetails"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  if (taskModal) taskModal.style.display = "flex";
};
const closeCreateModal = () => { if (taskModal) taskModal.style.display = "none"; };

const addTaskBtn = document.getElementById("addTask");
if (addTaskBtn) addTaskBtn.onclick = openCreateModal;
const taskModalClose = document.querySelector("#taskModal .close");
if (taskModalClose) taskModalClose.onclick = closeCreateModal;
window.addEventListener("click", e => {
  if (e.target === taskModal) closeCreateModal();
});

// Создать задачу по кнопке
const createTaskBtn = document.getElementById("createTask");
if (createTaskBtn) {
  createTaskBtn.onclick = () => {
    const title = (document.getElementById("taskName")?.value || "").trim();
    const days = parseInt(document.getElementById("taskDays")?.value || "", 10);
    const color = selectedColor;
    const details = (document.getElementById("taskDetails")?.value || "").trim();

    if (!title || isNaN(days) || days <= 0 || !color) {
      alert("Please fill all required fields!");
      return;
    }

    const taskId = `task-${Date.now()}`;
    const taskEl = createTaskElement({ id: taskId, title, days, color, details });
    document.getElementById("taskList").appendChild(taskEl);
    tasks.push({ id: taskId, title, days, color, details });
    closeCreateModal();
    selectedColor = null;
    document.querySelectorAll("#colorPicker .color-option")
      .forEach(o => o.classList.remove("selected"));
  };
}

// --------------------- СОЗДАНИЕ DOM-ЭЛЕМЕНТА ЗАДАЧИ ---------------------
function createTaskElement(taskData) {
  const task = document.createElement("div");
  task.className = "task";
  task.id = taskData.id;
  task.draggable = true;
  task.dataset.days = taskData.days;
  task.dataset.assigned = "false";
  task.style.backgroundColor = taskData.color;
  task.style.width = `${taskData.days * CELL_W}px`;
  task.innerText = taskData.title;
  task.ondragstart = e => {
    e.dataTransfer.setData("text", taskData.id);
  };

  task.oncontextmenu = e => {
    e.preventDefault();
    const taskList = document.getElementById("taskList");
    if (!taskList) return;

    if (task.dataset.assigned === "true") {
      freeTaskFromTable(task);
      task.dataset.assigned = "false";
      task.style.position = "relative";
      task.style.left = "";
      task.style.top = "";
      task.style.height = "";
      task.style.marginRight = "10px";
      task.style.marginBottom = "10px";
      task.style.width = `${(task.dataset.days || taskData.days) * CELL_W}px`;
      taskList.appendChild(task);
    } else {
      tasks = tasks.filter(t => t.id !== taskData.id);
      task.remove();
    }
  };

  task.onclick = e => {
    if (e.button === 2) return;
    openViewModal(taskData.id);
  };

  return task;
}

// --------------------- МОДАЛКА ПРОСМОТРА / РЕДАКТИРОВАНИЯ ---------------------
function openViewModal(taskId) {
  const taskData = tasks.find(t => t.id === taskId);
  if (!taskData) return;
  const modal = document.getElementById("viewModal");
  if (!modal) return;

  document.getElementById("viewTitle").innerText = taskData.title;
  document.getElementById("viewDays").innerText = taskData.days;
  document.getElementById("viewColor").innerText = taskData.color;
  document.getElementById("viewDetails").innerText = taskData.details || "—";

  modal.style.display = "flex";

  const editSection = document.getElementById("editSection");
  const editBtn = document.querySelector("#viewModal .edit");
  const saveBtn = document.getElementById("saveEdit");
  const closeBtn = document.querySelector("#viewModal .close");

  closeBtn.onclick = () => {
    modal.style.display = "none";
    editSection.style.display = "none";
  };

  editBtn.onclick = () => {
    editSection.style.display = "block";
    document.getElementById("editName").value = taskData.title;
    document.getElementById("editDays").value = taskData.days;
    document.getElementById("editColor").value = taskData.color;
    document.getElementById("editDetails").value = taskData.details || "";
  };

  saveBtn.onclick = () => {
    const newTitle = (document.getElementById("editName").value || "").trim();
    const newDays = parseInt(document.getElementById("editDays").value || "", 10);
    const newColor = (document.getElementById("editColor").value || "").trim();
    const newDetails = (document.getElementById("editDetails").value || "").trim();

    if (!newTitle || isNaN(newDays) || newDays <= 0 || !newColor) {
      alert("Invalid data!");
      return;
    }

    taskData.title = newTitle;
    taskData.days = newDays;
    taskData.color = newColor;
    taskData.details = newDetails;

    const el = document.getElementById(taskData.id);
    if (el) {
      el.innerText = newTitle;
      el.style.backgroundColor = newColor;
      el.dataset.days = newDays;
      if (el.dataset.assigned === "true") {
        const parentTd = el.closest("td");
        if (parentTd) {
          const rowCells = Array.from(parentTd.parentElement.querySelectorAll("td")).slice(1);
          const startIndex = rowCells.indexOf(parentTd);
          const oldDays = Number(el.dataset.days) || 1;
        }
      } else {
        el.style.width = `${newDays * CELL_W}px`;
      }
    }

    modal.style.display = "none";
    editSection.style.display = "none";

    renderMonth();
  };
}

// ===== ПРОСМОТР / РЕДАКТИРОВАНИЕ СОТРУДНИКА =====
function openEmployeeViewModal(index) {
  const emp = employees[index];
  if (!emp) return;

  const modal = document.getElementById("employeeViewModal");
  const editSection = document.getElementById("empEditSection");
  editSection.style.display = "none";

  // Заполняем информацию
  document.getElementById("viewEmpSurname").innerText = emp.surname || "—";
  document.getElementById("viewEmpName").innerText = emp.name || "—";
  document.getElementById("viewEmpPatronymic").innerText = emp.patronymic || "—";
  document.getElementById("viewEmpPosition").innerText = emp.position || "—";
  document.getElementById("viewEmpNotes").innerText = emp.notes || "—";

  modal.style.display = "flex";

  const closeBtn = modal.querySelector(".close");
  const editBtn = modal.querySelector(".edit");
  const saveBtn = document.getElementById("saveEmpEdit");

  // Закрыть
  closeBtn.onclick = () => modal.style.display = "none";
  window.onclick = e => { if (e.target === modal) modal.style.display = "none"; };

  // Включить редактирование
  editBtn.onclick = () => {
    editSection.style.display = "block";
    document.getElementById("editEmpSurname").value = emp.surname || "";
    document.getElementById("editEmpName").value = emp.name || "";
    document.getElementById("editEmpPatronymic").value = emp.patronymic || "";
    document.getElementById("editEmpPosition").value = emp.position || "";
    document.getElementById("editEmpNotes").value = emp.notes || "";
  };

  // Сохранить изменения
  saveBtn.onclick = () => {
    const newSurname = document.getElementById("editEmpSurname").value.trim();
    const newName = document.getElementById("editEmpName").value.trim();
    const newPatronymic = document.getElementById("editEmpPatronymic").value.trim();
    const newPosition = document.getElementById("editEmpPosition").value.trim();
    const newNotes = document.getElementById("editEmpNotes").value.trim();

    if (!newSurname || !newName || !newPosition) {
      alert("Фамилия, имя и должность обязательны!");
      return;
    }

    // Обновляем данные сотрудника
    emp.surname = newSurname;
    emp.name = newName;
    emp.patronymic = newPatronymic;
    emp.position = newPosition;
    emp.notes = newNotes;
    emp.displayName = `${newSurname} ${newName.charAt(0)}.`;

    renderMonth(); // перерисовать таблицу, чтобы обновилось имя
    modal.style.display = "none";
  };

  const sickBtn = document.getElementById("toggleSickButton");

  if (emp.isSick)
    {
      sickBtn.classList.add("sick");
      sickBtn.textContent = "Болеет";
    }
    else
    {
      sickBtn.classList.remove("sick");
      sickBtn.textContent = "Не болеет";
    }

  // Устанавливаем визуальное состояние
  if (emp.isSick) sickBtn.classList.add("sick");
  else sickBtn.classList.remove("sick");

  // Обработчик переключения
  sickBtn.onclick = () => {
    emp.isSick = !emp.isSick;

    if (emp.isSick)
    {
      sickBtn.classList.add("sick");
      sickBtn.textContent = "Болеет";
    }
    else
    {
      sickBtn.classList.remove("sick");
      sickBtn.textContent = "Не болеет";
    }
    renderMonth(); // обновить отображение строки сотрудника
  };
}

// --------------------- СТРЕЛКИ ---------------------
document.getElementById("prevMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderMonth();
};
document.getElementById("nextMonth").onclick = () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderMonth();
};

// --------------------- ИНИЦИАЛИЗАЦИЯ ---------------------
renderMonth();