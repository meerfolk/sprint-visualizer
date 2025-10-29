function showTaskDetails(taskElement) {
  const taskKey = taskElement.getAttribute('data-task-key');
  const summary = taskElement.getAttribute('data-summary');
  const developWorkload = taskElement.getAttribute('data-develop-workload');
  const testWorkload = taskElement.getAttribute('data-test-workload');
  const status = taskElement.getAttribute('data-status');

  document.getElementById('modal-task-key').textContent = taskKey;
  document.getElementById('modal-summary').textContent = summary;
  document.getElementById('modal-status').textContent = status;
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