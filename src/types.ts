export interface User {
  id: number;
  username: string;
  name: string;
  role: string;
}

export interface Student {
  id: number;
  nisn: string;
  name: string;
  class: string;
  major: string;
  parent_wa: string;
  total_points: number;
}

export interface Category {
  id: number;
  name: string;
  points: number;
}

export interface Violation {
  id: number;
  student_id: number;
  student_name: string;
  student_nisn: string;
  category_id: number;
  category_name: string;
  admin_id: number;
  admin_name: string;
  description: string;
  points: number;
  created_at: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalViolations: number;
  topViolators: {
    name: string;
    class: string;
    total_points: number;
  }[];
  weeklyStats: {
    week: string;
    count: number;
  }[];
}

export interface Setting {
  key: string;
  value: string;
}
