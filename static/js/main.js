// Global variables
let taskModal;
let isEditMode = false;
let currentEditId = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    taskModal = new bootstrap.Modal(document.getElementById('taskModal'));
    initializeSortable();
    loadTasks();
});

// Initialize SortableJS on all task containers
function initializeSortable() {
    const containers = document.querySelectorAll('.task-container');

    containers.forEach(container => {
        new Sortable(container, {
            group: 'shared',
            animation: 150,
            ghostClass: 'sortable-ghost',
            dragClass: 'sortable-drag',
            onEnd: function(evt) {
                const taskId = evt.item.dataset.taskId;
                const newPriority = evt.to.dataset.priority;

                updateTaskPriority(taskId, newPriority);
            }
        });
    });
}

// Load all tasks from API
async function loadTasks() {
    try {
        const response = await fetch('/api/tasks');
        const tasks = await response.json();

        // Clear all containers
        document.querySelectorAll('.task-container').forEach(container => {
            container.innerHTML = '';
        });

        // Render tasks in their respective buckets
        Object.keys(tasks).forEach(priority => {
            const container = document.getElementById(`${priority}-tasks`);
            tasks[priority].forEach(task => {
                renderTask(task, container);
            });
            updateTaskCount(priority, tasks[priority].length);
        });
    } catch (error) {
        console.error('Error loading tasks:', error);
        showError('Failed to load tasks');
    }
}

// Render a single task card
function renderTask(task, container) {
    const taskCard = document.createElement('div');
    taskCard.className = `task-card ${task.completed ? 'completed' : ''}`;
    taskCard.dataset.taskId = task.id;
    taskCard.dataset.priority = task.priority;

    const description = task.description ?
        `<div class="task-description">${escapeHtml(task.description)}</div>` : '';

    taskCard.innerHTML = `
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${description}
        <div class="task-actions">
            <input type="checkbox" class="task-checkbox"
                   ${task.completed ? 'checked' : ''}
                   onchange="toggleComplete(${task.id}, this.checked)">
            <button class="btn btn-sm btn-outline-primary" onclick="editTask(${task.id})">
                <i class="bi bi-pencil"></i> Edit
            </button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteTask(${task.id})">
                <i class="bi bi-trash"></i> Delete
            </button>
        </div>
    `;

    container.appendChild(taskCard);
}

// Update task count badge
function updateTaskCount(priority, count) {
    const badge = document.getElementById(`${priority}-count`);
    if (badge) {
        badge.textContent = count;
    }
}

// Show add task modal
function showAddTaskModal() {
    isEditMode = false;
    currentEditId = null;
    document.getElementById('taskModalLabel').textContent = 'Add Task';
    document.getElementById('taskForm').reset();
    document.getElementById('taskId').value = '';
}

// Show edit task modal
async function editTask(taskId) {
    try {
        const response = await fetch('/api/tasks');
        const tasks = await response.json();

        let task = null;
        for (const priority in tasks) {
            task = tasks[priority].find(t => t.id === taskId);
            if (task) break;
        }

        if (!task) {
            showError('Task not found');
            return;
        }

        isEditMode = true;
        currentEditId = taskId;
        document.getElementById('taskModalLabel').textContent = 'Edit Task';
        document.getElementById('taskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskPriority').value = task.priority;

        taskModal.show();
    } catch (error) {
        console.error('Error loading task:', error);
        showError('Failed to load task');
    }
}

// Save task (add or update)
async function saveTask() {
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const priority = document.getElementById('taskPriority').value;

    if (!title) {
        showError('Title is required');
        return;
    }

    const taskData = {
        title: title,
        description: description,
        priority: priority
    };

    try {
        let response;
        if (isEditMode && currentEditId) {
            // Update existing task
            response = await fetch(`/api/tasks/${currentEditId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(taskData)
            });
        } else {
            // Create new task
            response = await fetch('/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(taskData)
            });
        }

        if (response.ok) {
            taskModal.hide();
            loadTasks();
        } else {
            showError('Failed to save task');
        }
    } catch (error) {
        console.error('Error saving task:', error);
        showError('Failed to save task');
    }
}

// Update task priority (for drag-drop)
async function updateTaskPriority(taskId, newPriority) {
    try {
        const response = await fetch(`/api/tasks/${taskId}/priority`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ priority: newPriority })
        });

        if (response.ok) {
            loadTasks();
        } else {
            showError('Failed to update priority');
            loadTasks(); // Reload to revert visual change
        }
    } catch (error) {
        console.error('Error updating priority:', error);
        showError('Failed to update priority');
        loadTasks();
    }
}

// Toggle task completion status
async function toggleComplete(taskId, completed) {
    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ completed: completed })
        });

        if (response.ok) {
            loadTasks();
        } else {
            showError('Failed to update task');
            loadTasks();
        }
    } catch (error) {
        console.error('Error toggling complete:', error);
        showError('Failed to update task');
        loadTasks();
    }
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${taskId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadTasks();
        } else {
            showError('Failed to delete task');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        showError('Failed to delete task');
    }
}

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Show error message
function showError(message) {
    alert(message); // Simple alert for now, can be enhanced with toast notifications
}
