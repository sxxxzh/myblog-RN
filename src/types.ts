export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user' | 'guest';
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface Tag {
  id: string;
  name: string;
  post_count?: number;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  status: 'draft' | 'published';
  author_name: string;
  created_at: string;
  updated_at: string;
  tags?: Tag[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedPosts {
  data: Post[];
  pagination: Pagination;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  author_name: string;
  created_at: string;
  parent_id?: string | null;
  replies?: Comment[];
}

export interface Message {
  id: string;
  user_id: string;
  content: string;
  image_path?: string;
  author_name: string;
  created_at: string;
}

export interface FileData {
  id: string;
  filename: string;
  path: string;
  type: string;
  size: number;
  url?: string;
  duration?: number;
  duration_formatted?: string;
  created_at?: number;
}

export interface ThemeDefinition {
  id: string;
  name_zh: string;
  name_en?: string;
  type: 'light' | 'dark' | 'custom';
  recommendation?: number;
  author?: string;
  classes: {
    body: string;
    navbar: string;
    card: string;
    buttonPrimary: string;
    buttonSecondary: string;
    input: string;
    textPrimary: string;
    textSecondary: string;
    border: string;
    tagChip?: string;
    contentInset?: string;
    sectionHeader?: string;
    tagButton?: string;
    ctaBanner?: string;
    ctaTitle?: string;
    ctaButton?: string;
    ctaCard?: string;
    ctaDesc?: string;
    tagsCardMarginTop?: string;
  };
  tokens?: ThemeTokens;
  assets?: ThemeAssets;
}

export interface ThemeTokens {
  vars?: Record<string, string>;
  colors?: Record<string, string>;
  radii?: Record<string, string>;
  shadows?: Record<string, string>;
  transitions?: Record<string, string>;
  spacing?: Record<string, string>;
}

export interface ThemeAssets {
  authBackgroundUrl?: string;
  brandLogoUrl?: string;
}

export interface Todo {
  id: number;
  title: string;
  content: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  due_date?: string;
  tags?: string; // JSON string
  author: string;
  assignee?: string;
  created_at: string;
  updated_at: string;
}

export interface TodoComment {
  id: number;
  todo_id: number;
  content: string;
  author: string;
  author_id?: string;
  parent_id?: number;
  mentions?: string; // JSON string
  created_at: string;
  updated_at?: string;
  children?: TodoComment[];
}
