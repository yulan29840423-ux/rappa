
export enum TaskPriority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export enum TaskStatus {
  TODO = 'Todo',
  IN_PROGRESS = 'In Progress',
  DONE = 'Done'
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  category: string;
  estimatedMinutes: number;
}

export interface TimelineRecord {
  id: string;
  timestamp: number;
  text: string;
  imageUrl?: string;
  audioUrl?: string;
  audioBase64?: string; // 新增：用于持久化存储音频数据
  category: '工作' | '日记' | '思考';
  aiResponse?: string;
  translation?: string;
}

export interface CorpusItem {
  id: string;
  english: string;
  chinese: string;
  example: string;
  tags: string[];
  createdAt: number;
}

export interface ActivityData {
  day: string;
  hours: number;
}

export type ViewType = 'dashboard' | 'tasks' | 'focus' | 'analytics' | 'corpus' | 'writing';
