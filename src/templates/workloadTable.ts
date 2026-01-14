import {
  ProcessedWorkloadData,
  SprintComparisonData,
  Task,
  TaskType,
} from "../use-cases/getWorkloadData";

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
  tasks: Task[],
  availableWorkload: number,
): TimeDistribution {
  const distribution: TimeDistribution = {
    completed: 0,
    inProgress: 0,
    notStarted: 0,
    free: availableWorkload,
    total: 0,
  };

  tasks.forEach((task) => {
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

export function generateSprintComparisonTable(
  comparisonData: SprintComparisonData,
): string {
  const { base, new: newData } = comparisonData;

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

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Team Workload Dashboard - Sprint Comparison</title>
    <link rel="stylesheet" href="/css/comparison.css">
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

        </div>

        <div class="comparison-content">
            <div class="state-column">
                <h2 style="text-align: center; margin-bottom: 20px; color: #2d3748;">🎯 Начало спринта</h2>
                ${generateStateContent(base, comparisonData)}
            </div>
            <div class="state-column">
                <h2 style="text-align: center; margin-bottom: 20px; color: #2d3748;">🏁 Конец спринта</h2>
                ${generateStateContent(newData, comparisonData)}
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
  comparisonData: SprintComparisonData,
): string {
  let html = "";

  Object.entries(stateData).forEach(([name, data]) => {
    const availableWidth = data.availableWorkload || 10;
    const timeDistribution = calculateTimeDistribution(
      data.tasks,
      availableWidth,
    );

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
          <button class="dropdown-toggle" onclick="toggleTasks('${name}', '${stateData === comparisonData.base ? "base" : "new"}')">
            Tasks
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="tasks-column" id="tasks-${stateData === comparisonData.base ? "base" : "new"}-${name}" style="display: none;">
    `;

    Object.values(data.tasks).forEach((task) => {
      const taskWorkload = task.developWorkload + task.testWorkload;
      if (taskWorkload > 0) {
        // Check if task is added or removed
        const isAddedTask = task.type === TaskType.NEW;
        const isRemovedTask = task.type === TaskType.REMOVED;

        const changeClass = isAddedTask
          ? "added-task"
          : isRemovedTask
            ? "removed-task"
            : "";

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
