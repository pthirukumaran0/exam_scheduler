import { ScheduleManager } from './scheduleManager.js';

const manager = new ScheduleManager();

// Store references to elements on the page so we can update them later.
const dom = {
  examForm: document.getElementById('examForm'),
  examId: document.getElementById('examId'),
  courseName: document.getElementById('courseName'),
  department: document.getElementById('department'),
  examDate: document.getElementById('examDate'),
  examTime: document.getElementById('examTime'),
  duration: document.getElementById('duration'),
  examType: document.getElementById('examType'),
  priority: document.getElementById('priority'),
  location: document.getElementById('location'),
  notes: document.getElementById('notes'),
  resetForm: document.getElementById('resetForm'),
  examList: document.getElementById('examList'),
  totalExams: document.getElementById('totalExams'),
  dueToday: document.getElementById('dueToday'),
  overdueCount: document.getElementById('overdueCount'),
  longestDuration: document.getElementById('longestDuration'),
  searchInput: document.getElementById('searchInput'),
  filterType: document.getElementById('filterType'),
  sortOrder: document.getElementById('sortOrder'),
  exportButton: document.getElementById('exportButton'),
  importButton: document.getElementById('importButton'),
  clearAllButton: document.getElementById('clearAllButton'),
  refreshTimeline: document.getElementById('refreshTimeline'),
  timelineList: document.getElementById('timelineList'),
  toast: document.getElementById('toast'),
  filterButtons: document.querySelectorAll('[data-quick-filter]'),
};

const priorityWeight = {
  High: 3,
  Normal: 2,
  Low: 1,
};

function showToast(message, status = 'info') {
  // Show a short notification message at the bottom of the screen.
  dom.toast.textContent = message;
  dom.toast.classList.add('show');
  dom.toast.style.borderLeft = status === 'danger' ? '4px solid #f87171' : '4px solid #38bdf8';
  window.setTimeout(() => dom.toast.classList.remove('show'), 2600);
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(date);
}

function formatTime(value) {
  if (!value) return '—';
  const date = new Date(`1970-01-01T${value}`);
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function formatDuration(value) {
  return value ? `${value} min` : '—';
}

function createTypeTag(type) {
  const normalized = type.toLowerCase();
  return `<span class="tag tag-${normalized}">${type}</span>`;
}

function createPriorityTag(priority) {
  const normalized = priority.toLowerCase();
  return `<span class="priority-tag priority-${normalized}">${priority}</span>`;
}

function buildExamRow(exam) {
  return `
    <tr data-id="${exam.id}">
      <td>${exam.courseName}</td>
      <td>${exam.department || 'General'}</td>
      <td>${formatDate(exam.examDate)}</td>
      <td>${formatTime(exam.examTime)}</td>
      <td>${createTypeTag(exam.examType)}</td>
      <td>${createPriorityTag(exam.priority)}</td>
      <td>${exam.location || '—'}</td>
      <td>
        <div class="action-buttons">
          <button class="small-btn" data-action="edit">Edit</button>
          <button class="small-btn delete" data-action="delete">Delete</button>
        </div>
      </td>
    </tr>
  `;
}

function sortExams(exams) {
  const order = dom.sortOrder.value;
  return [...exams].sort((a, b) => {
    if (order === 'duration') {
      return Number(b.duration) - Number(a.duration);
    }
    if (order === 'priority') {
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    }
    if (order === 'newest') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    return new Date(`${a.examDate}T${a.examTime}`) - new Date(`${b.examDate}T${b.examTime}`);
  });
}

function getStatusLabel(exam) {
  const examDateTime = new Date(`${exam.examDate}T${exam.examTime}`);
  const now = new Date();
  if (examDateTime < now) return 'Overdue';
  if (examDateTime.toDateString() === now.toDateString()) return 'Today';
  return 'Upcoming';
}

function buildTimelineItem(exam) {
  const status = getStatusLabel(exam);
  const statusClass = status.toLowerCase();
  return `
    <div class="timeline-item">
      <div>
        <p class="timeline-title">${exam.courseName}</p>
        <p class="timeline-meta">${formatDate(exam.examDate)} · ${formatTime(exam.examTime)} · ${formatDuration(exam.duration)}</p>
      </div>
      <span class="status-pill ${statusClass}">${status}</span>
      <p class="timeline-location">${exam.location || 'Location not set'}</p>
    </div>
  `;
}

function renderTimeline() {
  const items = manager.getNextExams(4);
  dom.timelineList.innerHTML = items.length
    ? items.map(buildTimelineItem).join('')
    : '<p class="empty-state">No upcoming exams to display.</p>';
}

function filterByQuickState(exams) {
  const filter = activeQuickFilter;
  const now = new Date();
  return exams.filter(exam => {
    const examDate = new Date(`${exam.examDate}T${exam.examTime}`);
    if (filter === 'today') {
      return examDate.toDateString() === now.toDateString();
    }
    if (filter === 'upcoming') {
      return examDate >= now;
    }
    if (filter === 'past') {
      return examDate < now;
    }
    return true;
  });
}

function renderList() {
  // Search, filter, and sort the current exams, then show them in the table.
  let filtered = manager.search(dom.searchInput.value, dom.filterType.value);
  filtered = filterByQuickState(filtered);
  const sorted = sortExams(filtered);
  dom.examList.innerHTML = sorted.length
    ? sorted.map(buildExamRow).join('')
    : '<tr><td colspan="8" class="empty-state">No exam entries found.</td></tr>';
  updateStats();
  renderTimeline();
}

function updateStats() {
  dom.totalExams.textContent = manager.exams.length;
  dom.dueToday.textContent = manager.getDueToday();
  dom.overdueCount.textContent = manager.getOverdueCount();
  dom.longestDuration.textContent = manager.getLongestDuration();
}

function resetForm() {
  dom.examForm.reset();
  dom.examId.value = '';
  dom.priority.value = 'Normal';
  dom.courseName.focus();
}

function fillForm(exam) {
  dom.examId.value = exam.id;
  dom.courseName.value = exam.courseName;
  dom.department.value = exam.department || 'General';
  dom.examDate.value = exam.examDate;
  dom.examTime.value = exam.examTime;
  dom.duration.value = exam.duration;
  dom.examType.value = exam.examType;
  dom.priority.value = exam.priority || 'Normal';
  dom.location.value = exam.location;
  dom.notes.value = exam.notes;
}

dom.examForm.addEventListener('submit', event => {
  // Stop the form from reloading the page, then gather values.
  event.preventDefault();
  const exam = {
    courseName: dom.courseName.value.trim(),
    department: dom.department.value.trim() || 'General',
    examDate: dom.examDate.value,
    examTime: dom.examTime.value,
    duration: Number(dom.duration.value),
    examType: dom.examType.value,
    priority: dom.priority.value,
    location: dom.location.value.trim(),
    notes: dom.notes.value.trim(),
  };

  if (!exam.courseName || !exam.examDate || !exam.examTime) {
    showToast('Please complete the course name, date, and time.', 'danger');
    return;
  }

  if (dom.examId.value) {
    manager.update(dom.examId.value, exam);
    showToast('Exam updated successfully.');
  } else {
    manager.add(exam);
    showToast('Exam added to the schedule.');
  }

  resetForm();
  renderList();
});

dom.resetForm.addEventListener('click', resetForm);

dom.examList.addEventListener('click', event => {
  const action = event.target.dataset.action;
  if (!action) return;
  const row = event.target.closest('tr');
  const id = row?.dataset.id;
  if (!id) return;
  const exam = manager.exams.find(item => item.id === id);
  if (!exam) return;

  if (action === 'edit') {
    fillForm(exam);
    showToast('Exam loaded for editing.');
  }

  if (action === 'delete' && confirm('Remove this exam from the schedule?')) {
    manager.remove(id);
    renderList();
    showToast('Exam removed successfully.');
  }
});

[dom.searchInput, dom.filterType, dom.sortOrder].forEach(el => {
  el.addEventListener('input', renderList);
});

dom.clearAllButton.addEventListener('click', () => {
  if (!confirm('This will remove all exam entries permanently. Continue?')) return;
  manager.clearAll();
  renderList();
  showToast('All schedule entries cleared.', 'danger');
});

dom.filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    dom.filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    activeQuickFilter = button.dataset.quickFilter;
    renderList();
  });
});

dom.refreshTimeline.addEventListener('click', () => {
  renderTimeline();
  showToast('Timeline refreshed.');
});

dom.exportButton.addEventListener('click', () => {
  const data = manager.exportJson();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'exam-schedule.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Schedule exported as JSON.');
});

dom.importButton.addEventListener('click', async () => {
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json';
  fileInput.addEventListener('change', async () => {
    if (!fileInput.files?.length) return;
    const file = fileInput.files[0];
    const text = await file.text();
    if (manager.importJson(text)) {
      renderList();
      showToast('Schedule imported successfully.');
    } else {
      showToast('Import failed. Verify JSON format.', 'danger');
    }
  });
  fileInput.click();
});

let activeQuickFilter = 'all';

function init() {
  if (!manager.exams.length) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const dayAfter = new Date(today);
    dayAfter.setDate(today.getDate() + 2);

    const seeded = [
      {
        courseName: 'Web Development Final',
        department: 'Engineering',
        examDate: tomorrow.toISOString().slice(0, 10),
        examTime: '09:30',
        duration: 150,
        examType: 'Final',
        priority: 'High',
        location: 'Hall A',
        notes: 'Bring laptop and ID badge.',
      },
      {
        courseName: 'Operating Systems Midterm',
        department: 'IT Training',
        examDate: dayAfter.toISOString().slice(0, 10),
        examTime: '14:00',
        duration: 120,
        examType: 'Midterm',
        priority: 'Normal',
        location: 'Room 312',
        notes: 'Closed-book exam.',
      },
      {
        courseName: 'Statistics Quiz',
        department: 'Analytics',
        examDate: new Date(today).toISOString().slice(0, 10),
        examTime: '16:00',
        duration: 45,
        examType: 'Quiz',
        priority: 'Low',
        location: 'Online',
        notes: 'Review chapter 5 and 6.',
      },
    ];

    seeded.forEach(exam => manager.add(exam));
  }
  manager.sort();
  renderList();
}

init();
