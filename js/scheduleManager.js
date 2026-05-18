const STORAGE_KEY = 'examScheduleManagerData';

export class ScheduleManager {
  constructor() {
    this.exams = [];
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      this.exams = raw ? JSON.parse(raw) : [];
    } catch (error) {
      console.error('Error loading schedule data', error);
      this.exams = [];
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.exams));
  }

  clearAll() {
    this.exams = [];
    this.save();
  }

  add(exam) {
    const entry = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      priority: exam.priority || 'Normal',
      ...exam,
    };
    this.exams.push(entry);
    this.sort();
    this.save();
    return entry;
  }

  update(id, exam) {
    const index = this.exams.findIndex(item => item.id === id);
    if (index === -1) return null;
    this.exams[index] = { ...this.exams[index], ...exam };
    this.sort();
    this.save();
    return this.exams[index];
  }

  remove(id) {
    this.exams = this.exams.filter(item => item.id !== id);
    this.save();
  }

  sort() {
    this.exams.sort((a, b) => {
      const dateA = new Date(`${a.examDate}T${a.examTime}`);
      const dateB = new Date(`${b.examDate}T${b.examTime}`);
      return dateA - dateB;
    });
  }

  getExamDateTime(exam) {
    return new Date(`${exam.examDate}T${exam.examTime}`);
  }

  getDueToday() {
    const today = new Date();
    return this.exams.filter(exam => {
      const examDate = this.getExamDateTime(exam);
      return examDate.toDateString() === today.toDateString();
    }).length;
  }

  getOverdueCount() {
    const now = new Date();
    return this.exams.filter(exam => this.getExamDateTime(exam) < now).length;
  }

  getLongestDuration() {
    if (!this.exams.length) return '—';
    const longest = Math.max(...this.exams.map(exam => Number(exam.duration) || 0));
    return longest ? `${longest} min` : '—';
  }

  getNextExams(limit = 4) {
    const now = new Date();
    const upcoming = this.exams.filter(exam => this.getExamDateTime(exam) >= now);
    if (upcoming.length) {
      return upcoming.slice(0, limit);
    }
    return this.exams.slice(0, limit);
  }

  getUpcomingThisWeek() {
    const today = new Date();
    const weekAhead = new Date(today);
    weekAhead.setDate(today.getDate() + 7);
    return this.exams.filter(exam => {
      const examDate = this.getExamDateTime(exam);
      return examDate >= today && examDate <= weekAhead;
    }).length;
  }

  getLatestCourse() {
    if (!this.exams.length) return '—';
    return this.exams[this.exams.length - 1].courseName;
  }

  search(query, typeFilter) {
    const normalized = query.trim().toLowerCase();
    return this.exams.filter(exam => {
      const matchesType = typeFilter === 'all' || exam.examType === typeFilter;
      const matchesQuery = !normalized || [
        exam.courseName,
        exam.location,
        exam.notes,
        exam.examType,
        exam.priority,
      ].some(field => field?.toLowerCase().includes(normalized));
      return matchesType && matchesQuery;
    });
  }

  exportJson() {
    return JSON.stringify(this.exams, null, 2);
  }

  importJson(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!Array.isArray(parsed)) throw new Error('Invalid schedule format');
      const normalized = parsed.map(item => ({
        id: item.id || crypto.randomUUID(),
        createdAt: item.createdAt || new Date().toISOString(),
        courseName: String(item.courseName || '').trim(),
        examDate: item.examDate,
        examTime: item.examTime,
        duration: Number(item.duration || 0),
        examType: String(item.examType || 'Midterm'),
        priority: String(item.priority || 'Normal'),
        department: String(item.department || 'General').trim(),
        location: String(item.location || '').trim(),
        notes: String(item.notes || '').trim(),
      }));
      this.exams = normalized;
      this.sort();
      this.save();
      return true;
    } catch (error) {
      console.error('Import failed', error);
      return false;
    }
  }
}
