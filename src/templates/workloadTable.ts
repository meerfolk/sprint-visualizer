import { ProcessedWorkloadData, SprintComparisonData, Task } from "../use-cases/getWorkloadData";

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

interface TimeDistribution {
  completed: number;
  inProgress: number;
  notStarted: number;
  free: number;
  total: number;
}

function calculateTimeDistribution(
  tasks: { [taskId: string]: Task },
  availableWorkload: number,
): TimeDistribution {
  const distribution: TimeDistribution = {
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    free: availableWorkload,
    total: 0,
  };

  Object.values(tasks).forEach((task) => {
    if (task.testWorkload > 0) {
      const taskWorkload = task.testWorkload;
      if (["Готово к релизу", "Пилот", "Завершено"].includes(task.status)) {
        distribution.completed += taskWorkload;
      } else if (task.status.includes("Беклог")) {
        distribution.notStarted += taskWorkload;
      } else {
        distribution.inProgress += taskWorkload;
      }

      distribution.total += taskWorkload;
      distribution.free -= taskWorkload;
    }

    if (task.developWorkload > 0) {
      const taskWorkload = task.developWorkload;
      if (
        [
          "Ждем подтверждения",
          "Можно тестировать",
          "Тестируется",
          "Готово к релизу",
          "Пилот",
          "Завершено",
        ].includes(task.status)
      ) {
        distribution.completed += taskWorkload;
      } else if (task.status.includes("Беклог")) {
        distribution.notStarted += taskWorkload;
      } else {
        distribution.inProgress += taskWorkload;
      }

      distribution.total += taskWorkload;
      distribution.free -= taskWorkload;
    }
  });

  return distribution;
}

function calculateSprintSummary(
  workloadData: ProcessedWorkloadData,
): TimeDistribution {
  const sprintSummary: TimeDistribution = {
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    free: 0,
    total: 0,
  };

  Object.entries(workloadData).forEach(([name, data]) => {
    if (["addedTasks", "removedTasks"].includes(name)) {
      return;
    }

    const availableWidth = data.availableWorkload || 10;
    const memberDistribution = calculateTimeDistribution(
      data.tasks,
      availableWidth,
    );

    sprintSummary.completed += memberDistribution.completed;
    sprintSummary.inProgress += memberDistribution.inProgress;
    sprintSummary.notStarted += memberDistribution.notStarted;
    sprintSummary.free += memberDistribution.free;
    sprintSummary.total += memberDistribution.total;
  });

  return sprintSummary;
}

export function generateWorkloadTable(
  workloadData: ProcessedWorkloadData & {
    addedTasks?: any[];
    removedTasks?: any[];
  },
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

  // Calculate sprint summary
  const sprintSummary = calculateSprintSummary(workloadData);

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Team Workload Dashboard</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            overflow: hidden;
        }

        h1 {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
            color: white;
            padding: 30px;
            text-align: center;
            font-size: 2.5rem;
            font-weight: 700;
            margin: 0;
        }

        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px;
            background: #f8fafc;
        }

        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            border-left: 4px solid #4facfe;
        }

        .stat-value {
            font-size: 2rem;
            font-weight: bold;
            color: #2d3748;
        }

        .stat-label {
            color: #718096;
            font-size: 0.9rem;
            margin-top: 5px;
        }

        .workload-visualization {
            padding: 30px;
        }

        .team-member-row {
            margin-bottom: 30px;
            padding: 20px;
            background: #f7fafc;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        .member-info {
            margin-bottom: 15px;
        }

        .member-name {
            font-weight: bold;
            font-size: 1.2rem;
            color: #2d3748;
            margin-bottom: 8px;
        }

        .member-stats {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            font-size: 0.9rem;
            color: #718096;
        }

        .stat {
            background: white;
            padding: 4px 12px;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
        }

        .tasks-dropdown {
            margin-top: 15px;
        }

        .dropdown-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            background: #4facfe;
            color: white;
            border: none;
            border-radius: 6px;
            padding: 12px 16px;
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .dropdown-toggle:hover {
            background: #3b9ce5;
            transform: translateY(-1px);
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
        }

        .dropdown-arrow {
            font-size: 0.8rem;
            transition: transform 0.3s ease;
        }

        .tasks-column {
            display: flex;
            flex-direction: column;
            gap: 8px;
            max-width: 800px;
            margin-top: 10px;
        }

        .task-item {
            display: flex;
            align-items: center;
            background: white;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
            padding: 10px 15px;
            transition: all 0.3s ease;
            position: relative;
        }

        .task-item:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10;
        }


        .task-info {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .task-key {
            font-weight: bold;
            font-size: 0.9rem;
            color: #2d3748;
        }

        .task-summary {
            font-size: 0.8rem;
            color: #718096;
            line-height: 1.3;
        }

        .task-stats {
            display: flex;
            gap: 10px;
            font-size: 0.75rem;
            color: #718096;
        }

        .task-stat {
            background: #f7fafc;
            padding: 2px 6px;
            border-radius: 3px;
        }

        .task-status-completed {
            background: #48bb78 !important;
        }

        .added-task {
            border: 2px solid #48bb78;
            box-shadow: 0 0 10px rgba(72, 187, 120, 0.3);
        }

        .added-task:hover {
            box-shadow: 0 4px 15px rgba(72, 187, 120, 0.4);
        }

        .removed-task {
            border: 2px solid #f56565;
            box-shadow: 0 0 10px rgba(245, 101, 101, 0.3);
        }

        .removed-task:hover {
            box-shadow: 0 4px 15px rgba(245, 101, 101, 0.4);
        }

        .time-summary {
            margin: 15px 0;
            padding: 15px;
            background: white;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        .time-chart {
            margin-bottom: 10px;
        }

        .chart-title {
            font-size: 0.9rem;
            font-weight: 600;
            color: #2d3748;
            margin-bottom: 8px;
        }

        .chart-bar {
            height: 20px;
            background: #f7fafc;
            border-radius: 10px;
            overflow: hidden;
            display: flex;
            border: 1px solid #e2e8f0;
        }

        .segment {
            height: 100%;
            transition: all 0.3s ease;
            position: relative;
        }

        .segment:hover {
            transform: scaleY(1.1);
            z-index: 1;
        }

        .segment:hover::after {
            content: attr(data-tooltip);
            position: absolute;
            bottom: 25px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 5px 10px;
            border-radius: 4px;
            font-size: 0.75rem;
            white-space: nowrap;
            z-index: 100;
        }

        .segment.completed {
            background: linear-gradient(135deg, #48bb78, #38a169);
        }

        .segment.in-progress {
            background: linear-gradient(135deg, #ed8936, #dd6b20);
        }

        .segment.not-started {
            background: linear-gradient(135deg, #f56565, #e53e3e);
        }

        .segment.free {
            background: linear-gradient(135deg, #9f7aea, #805ad5);
        }

        .time-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            font-size: 0.75rem;
            color: #718096;
        }

        .legend-item {
            display: flex;
            align-items: center;
            gap: 5px;
        }

        .legend-color {
            width: 12px;
            height: 12px;
            border-radius: 2px;
        }

        .legend-color.completed {
            background: #48bb78;
        }

        .legend-color.in-progress {
            background: #ed8936;
        }

        .legend-color.not-started {
            background: #f56565;
        }

        .legend-color.free {
            background: #9f7aea;
        }

        .sprint-summary {
            margin: 20px 0;
            padding: 20px;
            background: white;
            border-radius: 12px;
            border: 2px solid #4facfe;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
        }

        .sprint-summary .chart-title {
            font-size: 1.1rem;
            font-weight: 700;
            color: #2d3748;
            margin-bottom: 12px;
        }

        .sprint-summary .chart-bar {
            height: 25px;
            border-radius: 12px;
        }

        .sprint-summary .time-legend {
            font-size: 0.8rem;
            margin-top: 12px;
        }


        @media (max-width: 768px) {
            .team-member-row {
                padding: 15px;
            }

            .tasks-column {
                max-width: 100%;
            }

            .dropdown-toggle {
                padding: 10px 12px;
                font-size: 0.85rem;
            }

            .task-item {
                flex-direction: column;
                align-items: flex-start;
                gap: 8px;
            }


            .stats {
                grid-template-columns: 1fr 1fr;
            }

            h1 {
                font-size: 2rem;
                padding: 20px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📊 Team Workload Dashboard</h1>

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

        <!-- Sprint Summary -->
        <div class="sprint-summary">
          <div class="time-chart">
            <div class="chart-title">📊 Общая сводка спринта</div>
            <div class="chart-bar">
              <div class="segment completed"
                   style="width: ${(sprintSummary.completed / sprintSummary.total) * 100}%"
                   data-tooltip="Завершено: ${sprintSummary.completed.toFixed(1)}ед (${((sprintSummary.completed / sprintSummary.total) * 100).toFixed(1)}%)"></div>
              <div class="segment in-progress"
                   style="width: ${(sprintSummary.inProgress / sprintSummary.total) * 100}%"
                   data-tooltip="В работе: ${sprintSummary.inProgress.toFixed(1)}ед (${((sprintSummary.inProgress / sprintSummary.total) * 100).toFixed(1)}%)"></div>
              <div class="segment not-started"
                   style="width: ${(sprintSummary.notStarted / sprintSummary.total) * 100}%"
                   data-tooltip="Не начато: ${sprintSummary.notStarted.toFixed(1)}ед (${((sprintSummary.notStarted / sprintSummary.total) * 100).toFixed(1)}%)"></div>
              <div class="segment free"
                   style="width: ${(sprintSummary.free / sprintSummary.total) * 100}%"
                   data-tooltip="Свободно: ${sprintSummary.free.toFixed(1)}ед (${((sprintSummary.free / sprintSummary.total) * 100).toFixed(1)}%)"></div>
            </div>
          </div>
          <div class="time-legend">
            <div class="legend-item">
              <div class="legend-color completed"></div>
              <span>Завершено: ${sprintSummary.completed.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color in-progress"></div>
              <span>В работе: ${sprintSummary.inProgress.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color not-started"></div>
              <span>Не начато: ${sprintSummary.notStarted.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color free"></div>
              <span>Свободно: ${sprintSummary.free.toFixed(1)}ед</span>
            </div>
          </div>
        </div>

        <div class="workload-visualization">
  `;

  entries.forEach(([name, data]) => {
    if (["addedTasks", "removedTasks"].includes(name)) {
      return;
    }

    const availableWidth = data.availableWorkload || 10; // Default to 10 if not available

    // Calculate time distribution
    const timeDistribution = calculateTimeDistribution(
      data.tasks,
      availableWidth,
    );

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

        <!-- Time Distribution Summary -->
        <div class="time-summary">
          <div class="time-chart">
            <div class="chart-bar">
              <div class="segment completed"
                   style="width: ${(timeDistribution.completed / timeDistribution.total) * 100}%"
                   data-tooltip="Завершено: ${timeDistribution.completed.toFixed(1)}ед (${((timeDistribution.completed / timeDistribution.total) * 100).toFixed(1)}%)"></div>
              <div class="segment in-progress"
                   style="width: ${(timeDistribution.inProgress / timeDistribution.total) * 100}%"
                   data-tooltip="В работе: ${timeDistribution.inProgress.toFixed(1)}ед (${((timeDistribution.inProgress / timeDistribution.total) * 100).toFixed(1)}%)"></div>
              <div class="segment not-started"
                   style="width: ${(timeDistribution.notStarted / timeDistribution.total) * 100}%"
                   data-tooltip="Не начато: ${timeDistribution.notStarted.toFixed(1)}ед (${((timeDistribution.notStarted / timeDistribution.total) * 100).toFixed(1)}%)"></div>
              <div class="segment free"
                   style="width: ${(timeDistribution.free / timeDistribution.total) * 100}%"
                   data-tooltip="Свободно: ${timeDistribution.free.toFixed(1)}ед (${((timeDistribution.free / timeDistribution.total) * 100).toFixed(1)}%)"></div>
            </div>
          </div>
          <div class="time-legend">
            <div class="legend-item">
              <div class="legend-color completed"></div>
              <span>Завершено: ${timeDistribution.completed.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color in-progress"></div>
              <span>В работе: ${timeDistribution.inProgress.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color not-started"></div>
              <span>Не начато: ${timeDistribution.notStarted.toFixed(1)}ед</span>
            </div>
            <div class="legend-item">
              <div class="legend-color free"></div>
              <span>Свободно: ${timeDistribution.free.toFixed(1)}ед</span>
            </div>
          </div>
        </div>

        <div class="tasks-dropdown">
          <button class="dropdown-toggle" onclick="toggleTasks('${name}')">
            Tasks
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="tasks-column" id="tasks-${name}" style="display: none;">
    `;

    // Add task items
    Object.values(data.tasks).forEach((task, index) => {
      const taskWorkload = task.developWorkload + task.testWorkload;
      if (taskWorkload > 0) {
        const statusClass = getTaskStatusClass(task.status);

        // Check if task is added or removed
        const isAddedTask = workloadData.addedTasks?.some(
          (addedTask) => addedTask.taskKey === task.taskKey,
        );
        const isRemovedTask = workloadData.removedTasks?.some(
          (removedTask) => removedTask.taskKey === task.taskKey,
        );

        let changeClass = "";
        if (isAddedTask) {
          changeClass = "added-task";
        } else if (isRemovedTask) {
          changeClass = "removed-task";
        }

        // Calculate width based on workload (scaled for better visibility)
        const indicatorWidth = Math.max(20, taskWorkload * 50); // Minimum 20px, scale by 50

        html += `
          <div class="task-item ${changeClass}">
            <div class="task-info">
              <div class="task-key">${task.taskKey}</div>
              <div class="task-summary">${task.summary}</div>
              <div class="task-stats">
                <span class="task-stat">Dev: ${task.developWorkload}</span>
                <span class="task-stat">Test: ${task.testWorkload}</span>
                <span class="task-stat">Status: ${task.status}</span>
              </div>
            </div>
          </div>
        `;
      }
    });

    html += `
          </div>
        </div>
      </div>
    `;
  });

  html += `
        </div>
    </div>

    <script>
        function toggleTasks(memberName) {
          const tasksElement = document.getElementById('tasks-' + memberName);
          const arrow = tasksElement.parentElement.querySelector('.dropdown-arrow');

          if (tasksElement.style.display === 'none') {
            tasksElement.style.display = 'block';
            arrow.textContent = '▲';
          } else {
            tasksElement.style.display = 'none';
            arrow.textContent = '▼';
          }
        }
    </script>

</body>
</html>`;

  return html;
}

export function generateSprintComparisonTable(
  comparisonData: SprintComparisonData,
): string {
  const { base, new: newData, changes } = comparisonData;

  // Calculate totals for both states
  const baseTotals = Object.values(base).reduce(
    (acc, data) => {
      acc.test += data.testWorkload || 0;
      acc.develop += data.developWorkload || 0;
      acc.total += data.totalWorkload || 0;
      return acc;
    },
    { test: 0, develop: 0, total: 0 },
  );

  const newTotals = Object.values(newData).reduce(
    (acc, data) => {
      acc.test += data.testWorkload || 0;
      acc.develop += data.developWorkload || 0;
      acc.total += data.totalWorkload || 0;
      return acc;
    },
    { test: 0, develop: 0, total: 0 },
  );

  // Calculate sprint summaries
  const baseSprintSummary = calculateSprintSummary(base);
  const newSprintSummary = calculateSprintSummary(newData);

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Team Workload Dashboard - Sprint Comparison</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            overflow: hidden;
        }

        h1 {
            background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
            color: white;
            padding: 30px;
            text-align: center;
            font-size: 2.5rem;
            font-weight: 700;
            margin: 0;
        }

        .comparison-header {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            padding: 30px;
            background: #f8fafc;
        }

        .state-header {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }

        .state-title {
            font-size: 1.5rem;
            font-weight: bold;
            color: #2d3748;
            margin-bottom: 10px;
        }

        .state-stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            margin-top: 15px;
        }

        .stat-item {
            background: #f7fafc;
            padding: 10px;
            border-radius: 6px;
            text-align: center;
        }

        .stat-value {
            font-size: 1.2rem;
            font-weight: bold;
            color: #2d3748;
        }

        .stat-label {
            color: #718096;
            font-size: 0.8rem;
            margin-top: 3px;
        }

        .changes-summary {
            grid-column: 1 / -1;
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-top: 20px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }

        .changes-title {
            font-size: 1.2rem;
            font-weight: bold;
            color: #2d3748;
            margin-bottom: 15px;
        }

        .changes-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
        }

        .change-list {
            background: #f7fafc;
            padding: 15px;
            border-radius: 6px;
            border-left: 4px solid;
        }

        .added-tasks {
            border-left-color: #48bb78;
        }

        .removed-tasks {
            border-left-color: #f56565;
        }

        .change-list-title {
            font-weight: bold;
            margin-bottom: 10px;
        }

        .change-item {
            padding: 5px 0;
            font-size: 0.9rem;
        }

        .comparison-content {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0;
            min-height: 400px;
        }

        .state-column {
            padding: 20px;
            border-right: 2px solid #e2e8f0;
        }

        .state-column:last-child {
            border-right: none;
        }

        .team-member-row {
            margin-bottom: 25px;
            padding: 15px;
            background: #f7fafc;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        .member-name {
            font-weight: bold;
            font-size: 1.1rem;
            color: #2d3748;
            margin-bottom: 8px;
        }

        .member-stats {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            font-size: 0.85rem;
            color: #718096;
            margin-bottom: 10px;
        }

        .stat {
            background: white;
            padding: 3px 8px;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
        }

        .time-summary {
            margin: 10px 0;
            padding: 12px;
            background: white;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
        }

        .chart-title {
            font-size: 0.85rem;
            font-weight: 600;
            color: #2d3748;
            margin-bottom: 6px;
        }

        .chart-bar {
            height: 16px;
            background: #f7fafc;
            border-radius: 8px;
            overflow: hidden;
            display: flex;
            border: 1px solid #e2e8f0;
        }

        .segment {
            height: 100%;
            transition: all 0.3s ease;
            position: relative;
        }

        .segment:hover {
            transform: scaleY(1.1);
            z-index: 1;
        }

        .segment:hover::after {
            content: attr(data-tooltip);
            position: absolute;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 4px 8px;
            border-radius: 3px;
            font-size: 0.7rem;
            white-space: nowrap;
            z-index: 100;
        }

        .segment.completed {
            background: linear-gradient(135deg, #48bb78, #38a169);
        }

        .segment.in-progress {
            background: linear-gradient(135deg, #ed8936, #dd6b20);
        }

        .segment.not-started {
            background: linear-gradient(135deg, #f56565, #e53e3e);
        }

        .segment.free {
            background: linear-gradient(135deg, #9f7aea, #805ad5);
        }

        .time-legend {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            font-size: 0.7rem;
            color: #718096;
            margin-top: 8px;
        }

        .legend-item {
            display: flex;
            align-items: center;
            gap: 4px;
        }

        .legend-color {
            width: 10px;
            height: 10px;
            border-radius: 2px;
        }

        .legend-color.completed {
            background: #48bb78;
        }

        .legend-color.in-progress {
            background: #ed8936;
        }

        .legend-color.not-started {
            background: #f56565;
        }

        .legend-color.free {
            background: #9f7aea;
        }

        .tasks-dropdown {
            margin-top: 10px;
        }

        .dropdown-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            background: #4facfe;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 8px 12px;
            font-size: 0.8rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .dropdown-toggle:hover {
            background: #3b9ce5;
        }

        .dropdown-arrow {
            font-size: 0.7rem;
            transition: transform 0.3s ease;
        }

        .tasks-column {
            display: flex;
            flex-direction: column;
            gap: 6px;
            margin-top: 8px;
            max-width: 100%;
        }

        .task-item {
            display: flex;
            align-items: center;
            background: white;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
            padding: 8px 12px;
            transition: all 0.3s ease;
            position: relative;
        }

        .task-item:hover {
            transform: translateY(-1px);
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        .task-info {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 3px;
        }

        .task-key {
            font-weight: bold;
            font-size: 0.8rem;
            color: #2d3748;
        }

        .task-summary {
            font-size: 0.75rem;
            color: #718096;
            line-height: 1.2;
        }

        .task-stats {
            display: flex;
            gap: 8px;
            font-size: 0.7rem;
            color: #718096;
        }

        .task-stat {
            background: #f7fafc;
            padding: 2px 5px;
            border-radius: 2px;
        }

        .task-status-completed {
            background: #48bb78 !important;
        }

        .added-task {
            border: 2px solid #48bb78;
            box-shadow: 0 0 8px rgba(72, 187, 120, 0.3);
        }

        .removed-task {
            border: 2px solid #f56565;
            box-shadow: 0 0 8px rgba(245, 101, 101, 0.3);
        }

        @media (max-width: 768px) {
            .comparison-content {
                grid-template-columns: 1fr;
            }

            .state-column {
                border-right: none;
                border-bottom: 2px solid #e2e8f0;
            }

            .state-column:last-child {
                border-bottom: none;
            }

            .comparison-header {
                grid-template-columns: 1fr;
            }

            .changes-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📊 Sprint Comparison Dashboard</h1>

        <div class="comparison-header">
            <div class="state-header">
                <div class="state-title">🎯 Начало спринта</div>
                <div class="state-stats">
                    <div class="stat-item">
                        <div class="stat-value">${baseTotals.test.toFixed(1)}</div>
                        <div class="stat-label">Test</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${baseTotals.develop.toFixed(1)}</div>
                        <div class="stat-label">Dev</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${baseTotals.total.toFixed(1)}</div>
                        <div class="stat-label">Total</div>
                    </div>
                </div>
            </div>

            <div class="state-header">
                <div class="state-title">🏁 Конец спринта</div>
                <div class="state-stats">
                    <div class="stat-item">
                        <div class="stat-value">${newTotals.test.toFixed(1)}</div>
                        <div class="stat-label">Test</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${newTotals.develop.toFixed(1)}</div>
                        <div class="stat-label">Dev</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value">${newTotals.total.toFixed(1)}</div>
                        <div class="stat-label">Total</div>
                    </div>
                </div>
            </div>

            <div class="changes-summary">
                <div class="changes-title">📈 Изменения в спринте</div>
                <div class="changes-grid">
                    <div class="change-list added-tasks">
                        <div class="change-list-title">➕ Добавлено задач: ${changes.added.length}</div>
                        ${changes.added.map(task => `
                            <div class="change-item">${task.taskKey}: ${task.summary}</div>
                        `).join('')}
                    </div>
                    <div class="change-list removed-tasks">
                        <div class="change-list-title">➖ Удалено задач: ${changes.removed.length}</div>
                        ${changes.removed.map(task => `
                            <div class="change-item">${task.taskKey}: ${task.summary}</div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>

        <div class="comparison-content">
            <div class="state-column">
                <h2 style="text-align: center; margin-bottom: 20px; color: #2d3748;">🎯 Начало спринта</h2>
                ${generateStateContent(base, changes, comparisonData)}
            </div>
            <div class="state-column">
                <h2 style="text-align: center; margin-bottom: 20px; color: #2d3748;">🏁 Конец спринта</h2>
                ${generateStateContent(newData, changes, comparisonData)}
            </div>
        </div>
    </div>

    <script>
        function toggleTasks(memberName, state) {
          const tasksElement = document.getElementById('tasks-' + state + '-' + memberName);
          const arrow = tasksElement.parentElement.querySelector('.dropdown-arrow');

          if (tasksElement.style.display === 'none') {
            tasksElement.style.display = 'block';
            arrow.textContent = '▲';
          } else {
            tasksElement.style.display = 'none';
            arrow.textContent = '▼';
          }
        }
    </script>
</body>
</html>`;

  return html;
}

function generateStateContent(
  stateData: ProcessedWorkloadData,
  changes: { added: Task[]; removed: Task[] },
  comparisonData: SprintComparisonData,
): string {
  let html = '';

  Object.entries(stateData).forEach(([name, data]) => {
    const availableWidth = data.availableWorkload || 10;
    const timeDistribution = calculateTimeDistribution(data.tasks, availableWidth);

    html += `
      <div class="team-member-row">
        <div class="member-name">${name}</div>
        <div class="member-stats">
          <span class="stat">Available: ${availableWidth}</span>
          <span class="stat">Dev: ${data.developWorkload || 0}</span>
          <span class="stat">Test: ${data.testWorkload || 0}</span>
          <span class="stat">Total: ${data.totalWorkload || 0}</span>
        </div>

        <div class="time-summary">
          <div class="chart-bar">
            <div class="segment completed"
                 style="width: ${(timeDistribution.completed / timeDistribution.total) * 100}%"
                 data-tooltip="Завершено: ${timeDistribution.completed.toFixed(1)}ед (${((timeDistribution.completed / timeDistribution.total) * 100).toFixed(1)}%)"></div>
            <div class="segment in-progress"
                 style="width: ${(timeDistribution.inProgress / timeDistribution.total) * 100}%"
                 data-tooltip="В работе: ${timeDistribution.inProgress.toFixed(1)}ед (${((timeDistribution.inProgress / timeDistribution.total) * 100).toFixed(1)}%)"></div>
            <div class="segment not-started"
                 style="width: ${(timeDistribution.notStarted / timeDistribution.total) * 100}%"
                 data-tooltip="Не начато: ${timeDistribution.notStarted.toFixed(1)}ед (${((timeDistribution.notStarted / timeDistribution.total) * 100).toFixed(1)}%)"></div>
            <div class="segment free"
                 style="width: ${(timeDistribution.free / timeDistribution.total) * 100}%"
                 data-tooltip="Свободно: ${timeDistribution.free.toFixed(1)}ед (${((timeDistribution.free / timeDistribution.total) * 100).toFixed(1)}%)"></div>
          </div>
          <div class="time-legend">
            <div class="legend-item">
              <div class="legend-color completed"></div>
              <span>Завершено</span>
            </div>
            <div class="legend-item">
              <div class="legend-color in-progress"></div>
              <span>В работе</span>
            </div>
            <div class="legend-item">
              <div class="legend-color not-started"></div>
              <span>Не начато</span>
            </div>
            <div class="legend-item">
              <div class="legend-color free"></div>
              <span>Свободно</span>
            </div>
          </div>
        </div>

        <div class="tasks-dropdown">
          <button class="dropdown-toggle" onclick="toggleTasks('${name}', '${stateData === comparisonData.base ? 'base' : 'new'}')">
            Tasks
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="tasks-column" id="tasks-${stateData === comparisonData.base ? 'base' : 'new'}-${name}" style="display: none;">
    `;

    Object.values(data.tasks).forEach((task) => {
      const taskWorkload = task.developWorkload + task.testWorkload;
      if (taskWorkload > 0) {
        const statusClass = getTaskStatusClass(task.status);

        // Check if task is added or removed
        const isAddedTask = changes.added.some(
          (addedTask) => addedTask.taskKey === task.taskKey,
        );
        const isRemovedTask = changes.removed.some(
          (removedTask) => removedTask.taskKey === task.taskKey,
        );

        let changeClass = '';
        if (isAddedTask) {
          changeClass = 'added-task';
        } else if (isRemovedTask) {
          changeClass = 'removed-task';
        }

        html += `
          <div class="task-item ${changeClass}">
            <div class="task-info">
              <div class="task-key">${task.taskKey}</div>
              <div class="task-summary">${task.summary}</div>
              <div class="task-stats">
                <span class="task-stat">Dev: ${task.developWorkload}</span>
                <span class="task-stat">Test: ${task.testWorkload}</span>
                <span class="task-stat">Status: ${task.status}</span>
              </div>
            </div>
          </div>
        `;
      }
    });

    html += `
          </div>
        </div>
      </div>
    `;
  });

  return html;
}
