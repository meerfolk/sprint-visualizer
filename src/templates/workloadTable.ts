import { ProcessedWorkloadData } from '../use-cases/getWorkloadData';

export function generateWorkloadTable(workloadData: ProcessedWorkloadData): string {
  const entries = Object.entries(workloadData);

  // Calculate totals
  const totals = entries.reduce((acc, [name, data]) => {
    acc.test += data.testWorkload || 0;
    acc.develop += data.developWorkload || 0;
    acc.total += data.totalWorkload || 0;
    return acc;
  }, { test: 0, develop: 0, total: 0 });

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
    data.tasks.forEach((task, index) => {
      const taskWidth = (task.developWorkload + task.testWorkload) * 100; // Scale factor for visibility
      if (taskWidth > 0) {
        html += `
          <div class="task-bar"
               style="width: ${taskWidth}px;"
               data-task-key="${task.taskKey}"
               data-summary="${task.summary}"
               data-develop-workload="${task.developWorkload}"
               data-test-workload="${task.testWorkload}"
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
          <div>Development Workload: <span id="modal-develop-workload"></span></div>
          <div>Test Workload: <span id="modal-test-workload"></span></div>
        </div>
      </div>
    </div>

    <script>
      function showTaskDetails(taskElement) {
        const taskKey = taskElement.getAttribute('data-task-key');
        const summary = taskElement.getAttribute('data-summary');
        const developWorkload = taskElement.getAttribute('data-develop-workload');
        const testWorkload = taskElement.getAttribute('data-test-workload');

        document.getElementById('modal-task-key').textContent = taskKey;
        document.getElementById('modal-summary').textContent = summary;
        document.getElementById('modal-develop-workload').textContent = developWorkload;
        document.getElementById('modal-test-workload').textContent = testWorkload;

        document.getElementById('task-modal').style.display = 'block';
      }

      function closeTaskModal() {
        document.getElementById('task-modal').style.display = 'none';
      }

      // Close modal when clicking outside
      window.onclick = function(event) {
        const modal = document.getElementById('task-modal');
        if (event.target === modal) {
          closeTaskModal();
        }
      }
    </script>
  `;

  return html;
}
