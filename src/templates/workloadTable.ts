import { ProcessedWorkloadData } from "../use-cases/getWorkloadData";

function getTaskStatusClass(status: string): string {
  // Map status to CSS class
  const statusMap: Record<string, string> = {
    "Готово к релизу": "task-status-completed",
    Пилот: "task-status-completed",
    Завершено: "task-status-completed",
    // Add more status mappings here as needed
  };

  return statusMap[status] || "";
}

export function generateWorkloadTable(
  workloadData: ProcessedWorkloadData & { addedTasks?: any[]; removedTasks?: any[] },
): string {
  const entries = Object.entries(workloadData);

  // Calculate totals
  const totals = entries.reduce(
    (acc, [name, data]) => {
      acc.test += data.testWorkload || 0;
      acc.develop += data.developWorkload || 0;
      acc.total += data.totalWorkload || 0;
      return acc;
    },
    { test: 0, develop: 0, total: 0 },
  );

  let html = `
    <div class="stats">
      <div class="stat-card">
        <div class="stat-value">${entries.length}</div>
        <div class="stat-label">Team Members</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totals.test.toFixed(1)}</div>
        <div class="stat-label">Total Test Workload</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totals.develop.toFixed(1)}</div>
        <div class="stat-label">Total Dev Workload</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totals.total.toFixed(1)}</div>
        <div class="stat-label">Total Workload</div>
      </div>
    </div>

    <div class="workload-visualization">
  `;

  entries.forEach(([name, data]) => {
    if (['addedTasks', 'removedTasks'].includes(name)) {
      return;
    }

    const availableWidth = data.availableWorkload || 10; // Default to 10 if not available

    html += `
      <div class="team-member-row">
        <div class="member-info">
          <div class="member-name">${name}</div>
          <div class="member-stats">
            <span class="stat">Available: ${availableWidth}</span>
            <span class="stat">Dev: ${data.developWorkload || 0}</span>
            <span class="stat">Test: ${data.testWorkload || 0}</span>
            <span class="stat">Total: ${data.totalWorkload || 0}</span>
          </div>
        </div>
        <div class="workload-bar" style="width: ${availableWidth * 100}px;">
    `;

    // Add task bars
    Object.values(data.tasks).forEach((task, index) => {
      const taskWidth = (task.developWorkload + task.testWorkload) * 100; // Scale factor for visibility
      if (taskWidth > 0) {
        const statusClass = getTaskStatusClass(task.status);

        // Check if task is added or removed
        const isAddedTask = workloadData.addedTasks?.some(addedTask => addedTask.taskKey === task.taskKey);
        const isRemovedTask = workloadData.removedTasks?.some(removedTask => removedTask.taskKey === task.taskKey);

        let changeClass = '';
        if (isAddedTask) {
          changeClass = 'added-task';
        } else if (isRemovedTask) {
          changeClass = 'removed-task';
        }

        html += `
          <div class="task-bar ${statusClass} ${changeClass}"
               style="width: ${taskWidth}px;"
               data-task-key="${task.taskKey}"
               data-summary="${task.summary}"
               data-develop-workload="${task.developWorkload}"
               data-test-workload="${task.testWorkload}"
               data-status="${task.status}"
               onclick="showTaskDetails(this)">
            <span class="task-label">${task.taskKey}</span>
          </div>
        `;
      }
    });

    html += `
        </div>
      </div>
    `;
  });

  html += `
    </div>

    <!-- Task Details Modal -->
    <div id="task-modal" class="modal" style="display: none;">
      <div class="modal-content">
        <span class="close" onclick="closeTaskModal()">&times;</span>
        <h3 id="modal-task-key"></h3>
        <p id="modal-summary"></p>
        <div class="task-stats">
          <div>Status: <span id="modal-status"></span></div>
          <div>Development Workload: <span id="modal-develop-workload"></span></div>
          <div>Test Workload: <span id="modal-test-workload"></span></div>
        </div>
      </div>
    </div>

    <script src="workloadTableScript.js"></script>
  `;

  return html;
}
