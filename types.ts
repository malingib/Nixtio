export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: Date;
  isToolOutput?: boolean;
}

export interface AgentConfig {
  companyName: string;
  industry: string;
  tone: string;
  enableHandover: boolean;
}

export interface KBArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  lastUpdated: Date;
}

export interface ActiveCall {
  id: string;
  customerName: string;
  avatarUrl: string;
  duration: string; 
  status: 'active' | 'hold' | 'escalated' | 'completed';
  sentimentScore: number; // 0-100
  assignedAgent: string;
  channel: 'voice' | 'chat' | 'whatsapp' | 'email';
  emailSubject?: string;
  transcript: Message[];
  lastMessage?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  type: 'human' | 'ai';
  status: 'online' | 'break' | 'offline';
  breakTime?: string;
  avatarUrl: string;
  performance: {
    callsHandled: number;
    avgResolutionTime: string;
    csat: number;
  };
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  CUSTOMER_CHAT = 'CUSTOMER_CHAT',
  SETTINGS = 'SETTINGS'
}