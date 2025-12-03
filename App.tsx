import React, { useState, useEffect } from 'react';
import { Dashboard } from './views/Dashboard';
import { CustomerChat } from './views/CustomerChat';
import { ViewState, AgentConfig, ActiveCall, TeamMember, Message, KBArticle } from './types';
import { XIcon } from './components/Icons';

const initialTeam: TeamMember[] = [
  { id: 'tm0', name: 'Gemini AutoBot', role: 'Level 1 Support', type: 'ai', status: 'online', avatarUrl: '', performance: { callsHandled: 1542, avgResolutionTime: '0m 05s', csat: 99 } },
  { id: 'tm1', name: 'Jack Linton', role: 'Support Agent', type: 'human', status: 'break', breakTime: '00:17', avatarUrl: 'https://picsum.photos/103/103', performance: { callsHandled: 12, avgResolutionTime: '4m 32s', csat: 92 } },
  { id: 'tm2', name: 'Samuel Waters', role: 'Senior Support', type: 'human', status: 'break', breakTime: '00:19', avatarUrl: 'https://picsum.photos/104/104', performance: { callsHandled: 8, avgResolutionTime: '5m 12s', csat: 88 } },
  { id: 'tm3', name: 'Henry Mercer', role: 'Support Agent', type: 'human', status: 'break', breakTime: '10:51', avatarUrl: 'https://picsum.photos/105/105', performance: { callsHandled: 15, avgResolutionTime: '3m 45s', csat: 95 } },
  { id: 'tm4', name: 'Amelia Rowann', role: 'Sales Rep', type: 'human', status: 'break', breakTime: '30:42', avatarUrl: 'https://picsum.photos/106/106', performance: { callsHandled: 22, avgResolutionTime: '2m 50s', csat: 98 } },
];

const initialKB: KBArticle[] = [
    {
        id: 'kb1',
        title: 'Return Policy 2024',
        category: 'Billing',
        content: 'Customers can return items within 30 days of purchase for a full refund. Items must be unworn and in original packaging. Return shipping is free for orders over $50.',
        lastUpdated: new Date()
    },
    {
        id: 'kb2',
        title: 'International Shipping Rates',
        category: 'Shipping',
        content: 'We ship to 50+ countries. Flat rate shipping is $15 for Europe, $20 for Asia, and $25 for Australia. Delivery times range from 7-14 business days.',
        lastUpdated: new Date()
    }
];

const defaultConfig: AgentConfig = {
  companyName: 'Nixtio',
  industry: 'Tech SaaS',
  tone: 'Professional yet friendly',
  enableHandover: true
};

const App: React.FC = () => {
  // State
  const [showChat, setShowChat] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  const [agentConfig, setAgentConfig] = useState<AgentConfig>(defaultConfig);
  const [tempConfig, setTempConfig] = useState<AgentConfig>(defaultConfig);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(initialTeam);
  const [kbArticles, setKbArticles] = useState<KBArticle[]>(initialKB);
  
  // Single Source of Truth for the "Live" customer session
  const [customerSessionId, setCustomerSessionId] = useState<string>('session-1');
  const [activeCalls, setActiveCalls] = useState<ActiveCall[]>([
    {
        id: '98745',
        customerName: 'Owen Darnell',
        avatarUrl: 'https://picsum.photos/200/200',
        duration: '01:54:38',
        status: 'active',
        sentimentScore: 10,
        assignedAgent: 'AI',
        channel: 'voice',
        transcript: [
            { id: '1', role: 'user', content: 'I need help with my invoice.', timestamp: new Date() },
            { id: '2', role: 'model', content: 'Sure, I can help. What seems to be the issue?', timestamp: new Date() }
        ]
    }
  ]);

  // Handle Human Handover from Gemini
  const handleEscalation = (reason: string, sentiment: string, channel: string, transcript: Message[]) => {
    // Check if this session already exists
    const existing = activeCalls.find(c => c.id === customerSessionId);
    
    if (existing) {
        // Update existing
        setActiveCalls(prev => prev.map(c => c.id === customerSessionId ? { ...c, status: 'escalated', transcript, channel: channel as any } : c));
    } else {
        // Create new call entry
        const newCall: ActiveCall = {
            id: customerSessionId,
            customerName: 'Current User',
            avatarUrl: 'https://picsum.photos/201/201',
            duration: '00:00:12',
            status: 'escalated',
            sentimentScore: sentiment.includes('angry') ? 20 : 50,
            assignedAgent: 'Unassigned',
            channel: channel as any,
            transcript: transcript
        };
        setActiveCalls(prev => [newCall, ...prev]);
    }
  };

  const handleTakeOver = (id: string) => {
    setActiveCalls(prev => prev.map(c => c.id === id ? { ...c, status: 'active', assignedAgent: 'James (You)' } : c));
  };

  const saveSettings = () => {
      setAgentConfig(tempConfig);
      setShowSettings(false);
      setShowChat(false);
      // We don't reset customer messages here anymore as we want persistence
  };

  const handleAgentSendMessage = (callId: string, text: string) => {
      // Add message to dashboard transcript
      const msg: Message = {
          id: Date.now().toString(),
          role: 'model', // Agent acts as 'model'/system from user perspective or we can use 'system'
          content: text,
          timestamp: new Date()
      };

      setActiveCalls(prev => prev.map(c => {
          if (c.id === callId) {
              return { ...c, transcript: [...c.transcript, msg] };
          }
          return c;
      }));

      // If this corresponds to the currently open Customer Chat simulator, update it too
      if (callId === customerSessionId) {
          const event = new CustomEvent('agent-message', { detail: msg });
          window.dispatchEvent(event);
      }
  };

  const handleCustomerMessage = (msg: Message) => {
      // Update transcript for the active call corresponding to this customer session (if exists in dashboard)
      // Check if session exists in dashboard, if not create it on first message
      const existing = activeCalls.find(c => c.id === customerSessionId);

      if (!existing) {
          const newCall: ActiveCall = {
            id: customerSessionId,
            customerName: 'Current User',
            avatarUrl: 'https://picsum.photos/201/201',
            duration: '00:00:01',
            status: 'active',
            sentimentScore: 50,
            assignedAgent: 'AI',
            channel: 'chat',
            transcript: [msg],
            lastMessage: msg.content
          };
          setActiveCalls(prev => [newCall, ...prev]);
      } else {
        setActiveCalls(prev => prev.map(c => {
            if (c.id === customerSessionId) {
                return { 
                    ...c, 
                    transcript: [...c.transcript, msg],
                    lastMessage: msg.content
                };
            }
            return c;
        }));
      }
  };

  // CRUD Handlers
  const handleAddAgent = (agent: TeamMember) => setTeamMembers([...teamMembers, agent]);
  const handleUpdateAgent = (updatedAgent: TeamMember) => setTeamMembers(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
  const handleRemoveAgent = (id: string) => setTeamMembers(prev => prev.filter(a => a.id !== id));

  const handleAddKB = (kb: KBArticle) => setKbArticles(prev => [...prev, kb]);
  const handleRemoveKB = (id: string) => setKbArticles(prev => prev.filter(k => k.id !== id));

  return (
    <div className="relative">
      <Dashboard 
        activeCalls={activeCalls}
        teamMembers={teamMembers}
        kbArticles={kbArticles}
        onTakeOver={handleTakeOver}
        onOpenSettings={() => {
            setTempConfig(agentConfig);
            setShowSettings(true);
        }}
        onOpenCustomerView={() => {
            if(!showChat) {
                setCustomerSessionId(Math.floor(Math.random() * 10000).toString());
                setShowChat(true);
            }
        }}
        onAgentSendMessage={handleAgentSendMessage}
        agentConfig={agentConfig}
        onAddAgent={handleAddAgent}
        onUpdateAgent={handleUpdateAgent}
        onRemoveAgent={handleRemoveAgent}
        onAddKB={handleAddKB}
        onRemoveKB={handleRemoveKB}
      />

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-nixtio-card border border-slate-700 p-6 rounded-2xl w-full max-w-md text-white">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold">Agent Configuration</h2>
                    <button onClick={() => setShowSettings(false)}><XIcon /></button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Company Name</label>
                        <input 
                            type="text" 
                            value={tempConfig.companyName}
                            onChange={(e) => setTempConfig({...tempConfig, companyName: e.target.value})}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Industry</label>
                        <select 
                            value={tempConfig.industry}
                            onChange={(e) => setTempConfig({...tempConfig, industry: e.target.value})}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                        >
                            <option value="Tech SaaS">Tech SaaS</option>
                            <option value="E-commerce">E-commerce / Retail</option>
                            <option value="Food Delivery">Food Delivery</option>
                            <option value="Healthcare">Healthcare</option>
                            <option value="Travel">Travel & Hospitality</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm text-slate-400 mb-1">Agent Tone</label>
                        <input 
                            type="text" 
                            value={tempConfig.tone}
                            onChange={(e) => setTempConfig({...tempConfig, tone: e.target.value})}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                        />
                    </div>
                    
                    <button 
                        onClick={saveSettings}
                        className="w-full bg-nixtio-purple hover:bg-nixtio-purpleLight text-white font-bold py-3 rounded-lg mt-4 transition-colors"
                    >
                        Save & Apply
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Simulated Customer View */}
      {showChat && (
        <CustomerChat 
            onClose={() => setShowChat(false)} 
            config={agentConfig}
            onEscalate={handleEscalation}
            onMessageSent={handleCustomerMessage}
            initialMessages={
                activeCalls.find(c => c.id === customerSessionId)?.transcript || []
            }
        />
      )}
    </div>
  );
};

export default App;