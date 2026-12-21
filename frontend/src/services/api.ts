import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://smart-content-creation.onrender.com';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/api/auth/register', { name, email, password });
    return response.data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>('/api/auth/login', { email, password });
    return response.data;
  },

  async getCurrentUser(): Promise<AuthUser> {
    const response = await api.get<{ user: AuthUser }>('/api/auth/me');
    return response.data.user;
  },
};

export interface HistoryResponse {
  id: string;
  type: 'search' | 'image' | 'content' | 'chat';
  query: string;
  timestamp: string;
}

export const historyService = {
  async getAll(): Promise<HistoryResponse[]> {
    const response = await api.get<HistoryResponse[]>('/api/history');
    return response.data;
  },

  async add(item: Pick<HistoryResponse, 'type' | 'query'>): Promise<HistoryResponse> {
    const response = await api.post<HistoryResponse>('/api/history', item);
    return response.data;
  },

  async clear(): Promise<void> {
    await api.delete('/api/history');
  },
};

export interface ContentResponse {
  _id: string;
  topic: string;
  type: string;
  content: string;
  imageUrl?: string;
  createdAt: string;
}

export interface ContentRequest {
  topic: string;
  type: string;
  content?: string;
  imageUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const contentService = {
  // Generate content from text input, file, or direct content
  async generateContent(data: FormData | ContentRequest): Promise<ContentResponse> {
    const isFormData = data instanceof FormData;
    const headers = isFormData ? { 'Content-Type': 'multipart/form-data' } : {};
    
    const response = await api.post('/api/content/generate', data, { headers });
    return response.data;
  },

  // Send chat message and get AI response
  async sendMessage(message: string): Promise<ChatMessage> {
    const response = await api.post('/api/content/chat', { message });
    return response.data;
  },

  // Generate image description
  async generateImage(prompt: string): Promise<ContentResponse> {
    const response = await api.post('/api/content/generate-image', { prompt });
    return response.data;
  },

  // Get all contents
  async getAllContents(): Promise<ContentResponse[]> {
    const response = await api.get('/api/content');
    return response.data;
  },

  // Get content by ID
  async getContentById(id: string): Promise<ContentResponse> {
    const response = await api.get(`/api/content/${id}`);
    return response.data;
  },

  // Get Pexels images
  async getPexelsImages(category: string, perPage?: number): Promise<{ url: string; photographer: string; alt: string; }[]> {
    const response = await api.get('/api/content/pexels-images', {
      params: { category, perPage }
    });
    return response.data;
  }
};
