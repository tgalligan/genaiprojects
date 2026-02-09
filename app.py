from flask import Flask, render_template, request, jsonify
from models import db, Task
import os

app = Flask(__name__)

# Configure SQLite database
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'database.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize database
db.init_app(app)

# Create tables on first run
with app.app_context():
    db.create_all()

@app.route('/')
def index():
    """Render main page"""
    return render_template('index.html')

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    """Get all tasks grouped by priority"""
    tasks = Task.query.all()
    tasks_dict = {
        'urgent': [],
        'high': [],
        'medium': [],
        'low': []
    }

    for task in tasks:
        priority = task.priority.lower()
        if priority in tasks_dict:
            tasks_dict[priority].append(task.to_dict())

    return jsonify(tasks_dict)

@app.route('/api/tasks', methods=['POST'])
def create_task():
    """Create a new task"""
    data = request.get_json()

    if not data or 'title' not in data:
        return jsonify({'error': 'Title is required'}), 400

    new_task = Task(
        title=data['title'],
        description=data.get('description', ''),
        priority=data.get('priority', 'low')
    )

    db.session.add(new_task)
    db.session.commit()

    return jsonify(new_task.to_dict()), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    """Update task title, description, or completed status"""
    task = Task.query.get_or_404(task_id)
    data = request.get_json()

    if 'title' in data:
        task.title = data['title']
    if 'description' in data:
        task.description = data['description']
    if 'completed' in data:
        task.completed = data['completed']

    db.session.commit()
    return jsonify(task.to_dict())

@app.route('/api/tasks/<int:task_id>/priority', methods=['PUT'])
def update_task_priority(task_id):
    """Update task priority (for drag-drop)"""
    task = Task.query.get_or_404(task_id)
    data = request.get_json()

    if 'priority' not in data:
        return jsonify({'error': 'Priority is required'}), 400

    task.priority = data['priority']
    db.session.commit()

    return jsonify(task.to_dict())

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    """Delete a task"""
    task = Task.query.get_or_404(task_id)
    db.session.delete(task)
    db.session.commit()

    return jsonify({'message': 'Task deleted successfully'}), 200

if __name__ == '__main__':
    app.run(debug=True)
