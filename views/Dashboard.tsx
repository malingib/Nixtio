import React, { useState, useEffect } from 'react';
import { StatsChart, CsatChart, AgentPerformanceTable } from '../components/StatsChart';
import { ActiveCallCard } from '../components/ActiveCallCard';
import { PhoneIcon, PieChartIcon, UsersIcon, MessageSquareIcon, SettingsIcon, LogoutIcon, SearchIcon, XIcon, SendIcon, CodeIcon, ClipboardIcon, MessageCircleIcon, PlusIcon, TrashIcon, EditIcon, CheckIcon, BotIcon, ClockIcon, CpuIcon, BookIcon, FileTextIcon, LayoutIcon, InboxIcon, RefreshIcon } from '../components/Icons';
import { ActiveCall, TeamMember, Message, AgentConfig, KBArticle } from '../types';

interface DashboardProps {
  activeCalls: ActiveCall[];
  teamMembers: TeamMember[];
  kbArticles: KBArticle[];
  onTakeOver: (id: string) => void;
  onOpenSettings: () => void;
  onOpenCustomerView: () => void;
  onAgentSendMessage: (callId: string, text: string) => void;
  agentConfig: AgentConfig;
  onAddAgent: (agent: TeamMember) => void;
  onUpdateAgent: (agent: TeamMember) => void;
  onRemoveAgent: (id: string) => void;
  onAddKB: (kb: KBArticle) => void;
  onRemoveKB: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  activeCalls, 
  teamMembers,
  kbArticles,
  onTakeOver,
  onOpenSettings,
  onOpenCustomerView,
  onAgentSendMessage,
  agentConfig,
  onAddAgent,
  onUpdateAgent,
  onRemoveAgent,
  onAddKB,
  onRemoveKB
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'analytics' | 'messages' | 'knowledge' | 'integrations' | 'agents'>('overview');
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [agentInput, setAgentInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [selectedDateIndex, setSelectedDateIndex] = useState(12); // Defaults to latest
  
  // Agent Management State
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<TeamMember | null>(null);
  const [agentForm, setAgentForm] = useState({ name: '', role: '', type: 'human' as 'human' | 'ai', avatarUrl: '' });

  // KB Management State
  const [showKBModal, setShowKBModal] = useState(false);
  const [kbForm, setKBForm] = useState({ title: '', category: 'General', content: '' });

  const selectedCall = activeCalls.find(c => c.id === selectedCallId);

  // Derived state for Search
  const filteredCalls = activeCalls.filter(c => 
    c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.id.includes(searchQuery)
  );
  const filteredAgents = teamMembers.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredKB = kbArticles.filter(k => k.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleAgentSend = () => {
      if(selectedCallId && agentInput.trim()) {
          onAgentSendMessage(selectedCallId, agentInput);
          setAgentInput('');
      }
  };

  const openAddAgentModal = () => {
      setEditingAgent(null);
      setAgentForm({ name: '', role: 'Support Agent', type: 'human', avatarUrl: `https://picsum.photos/200/200?random=${Math.random()}` });
      setShowAgentModal(true);
  };

  const openEditAgentModal = (agent: TeamMember) => {
      setEditingAgent(agent);
      setAgentForm({ name: agent.name, role: agent.role, type: agent.type, avatarUrl: agent.avatarUrl });
      setShowAgentModal(true);
  };

  const saveAgent = () => {
      if (!agentForm.name || !agentForm.role) return;

      if (editingAgent) {
          onUpdateAgent({ ...editingAgent, ...agentForm });
      } else {
          const newAgent: TeamMember = {
              id: Date.now().toString(),
              name: agentForm.name,
              role: agentForm.role,
              type: agentForm.type,
              status: 'offline',
              avatarUrl: agentForm.avatarUrl,
              performance: {
                  callsHandled: 0,
                  avgResolutionTime: '0m 0s',
                  csat: 100
              }
          };
          onAddAgent(newAgent);
      }
      setShowAgentModal(false);
  };

  const saveKB = () => {
      if (!kbForm.title || !kbForm.content) return;
      onAddKB({
          id: Date.now().toString(),
          title: kbForm.title,
          category: kbForm.category,
          content: kbForm.content,
          lastUpdated: new Date()
      });
      setShowKBModal(false);
      setKBForm({ title: '', category: 'General', content: '' });
  };

  const renderKnowledge = () => (
      <div className="space-y-6 animate-in fade-in duration-500">
           <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Knowledge Base <span className="text-slate-500 text-sm font-normal ml-2">Grounding Data</span></h2>
              <button 
                onClick={() => setShowKBModal(true)}
                className="bg-nixtio-purple hover:bg-nixtio-purpleLight text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors"
              >
                  <PlusIcon className="w-4 h-4" /> Add Article
              </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {kbArticles.map(kb => (
                  <div key={kb.id} className="bg-nixtio-card border border-slate-800 rounded-2xl p-6 group hover:border-slate-600 transition-all flex flex-col h-64">
                      <div className="flex justify-between items-start mb-4">
                          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                              <FileTextIcon className="w-6 h-6" />
                          </div>
                          <button onClick={() => onRemoveKB(kb.id)} className="text-slate-600 hover:text-red-400 p-1"><TrashIcon className="w-4 h-4" /></button>
                      </div>
                      <div className="flex-1 overflow-hidden">
                          <h3 className="font-bold text-lg text-white mb-2">{kb.title}</h3>
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 bg-slate-900 px-2 py-1 rounded-md mb-3 inline-block">{kb.category}</span>
                          <p className="text-sm text-slate-400 line-clamp-4">{kb.content}</p>
                      </div>
                      <div className="pt-4 mt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-500">
                          <span>Updated {kb.lastUpdated.toLocaleDateString()}</span>
                          <span className="text-nixtio-purple group-hover:underline cursor-pointer">Edit</span>
                      </div>
                  </div>
              ))}
              
              {kbArticles.length === 0 && (
                  <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                      <BookIcon className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                      <p className="text-slate-400 font-bold">No articles yet.</p>
                      <p className="text-slate-600 text-sm mt-1">Add policies to help the AI answer accurately.</p>
                  </div>
              )}
          </div>
      </div>
  );

  const renderInbox = () => {
    // If no call is selected in inbox view, show the first one or a placeholder
    const activeMsg = selectedCallId ? activeCalls.find(c => c.id === selectedCallId) : null;

    return (
        <div className="h-[calc(100vh-140px)] flex gap-6 animate-in fade-in duration-500">
            {/* Inbox List */}
            <div className="w-1/3 bg-nixtio-card border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white">Inbox <span className="ml-2 bg-nixtio-purple text-xs px-2 py-0.5 rounded-full">{activeCalls.length}</span></h3>
                    <button className="text-slate-400 hover:text-white"><RefreshIcon className="w-4 h-4" /></button>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {activeCalls.map(call => (
                        <div 
                            key={call.id}
                            onClick={() => setSelectedCallId(call.id)}
                            className={`p-4 border-b border-slate-800/50 cursor-pointer transition-colors ${selectedCallId === call.id ? 'bg-slate-800/50 border-l-2 border-l-nixtio-purple' : 'hover:bg-slate-900'}`}
                        >
                            <div className="flex justify-between mb-1">
                                <span className="font-bold text-sm text-white">{call.customerName}</span>
                                <span className="text-xs text-slate-500">{call.duration}</span>
                            </div>
                            <p className="text-xs text-slate-400 line-clamp-1 mb-2">{call.lastMessage || 'No messages yet...'}</p>
                            <div className="flex gap-2">
                                <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${call.channel === 'whatsapp' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>{call.channel}</span>
                                {call.status === 'escalated' && <span className="text-[10px] px-1.5 py-0.5 rounded uppercase font-bold bg-red-500/20 text-red-400">Escalated</span>}
                            </div>
                        </div>
                    ))}
                    {activeCalls.length === 0 && (
                        <div className="p-8 text-center text-slate-500 text-sm">No active conversations.</div>
                    )}
                </div>
            </div>

            {/* Chat Detail */}
            <div className="w-2/3 bg-nixtio-card border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                {activeMsg ? (
                    <>
                        {/* Header */}
                        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                            <div className="flex items-center gap-3">
                                <img src={activeMsg.avatarUrl} className="w-10 h-10 rounded-full" alt="" />
                                <div>
                                    <h3 className="font-bold text-white">{activeMsg.customerName}</h3>
                                    <p className="text-xs text-slate-400 capitalize">{activeMsg.channel} • Sentiment: {activeMsg.sentimentScore}%</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                {activeMsg.assignedAgent === 'AI' && (
                                    <button onClick={() => onTakeOver(activeMsg.id)} className="bg-nixtio-accent text-black text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-yellow-300">Take Over</button>
                                )}
                                <button className="bg-slate-800 p-2 rounded-lg text-slate-400 hover:text-white"><CheckIcon className="w-4 h-4" /></button>
                            </div>
                        </div>

                        {/* Transcript */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {activeMsg.transcript.map(msg => (
                                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                                    <div className={`max-w-[70%] ${msg.role === 'user' ? '' : 'flex flex-row-reverse'}`}>
                                        <div className={`p-4 rounded-2xl text-sm ${
                                            msg.role === 'user' 
                                            ? 'bg-slate-800 text-slate-200 rounded-tl-none' 
                                            : 'bg-nixtio-purple text-white rounded-tr-none'
                                        }`}>
                                            <div dangerouslySetInnerHTML={{ __html: msg.content }} />
                                            <div className={`text-[10px] mt-2 opacity-60 ${msg.role === 'user' ? '' : 'text-right'}`}>
                                                {msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                             {activeMsg.assignedAgent !== 'AI' ? (
                                <div className="flex gap-3">
                                    <input 
                                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-nixtio-purple transition-all"
                                        placeholder="Reply to customer..."
                                        value={agentInput}
                                        onChange={e => setAgentInput(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleAgentSend()}
                                    />
                                    <button onClick={handleAgentSend} className="bg-nixtio-purple text-white p-3 rounded-xl hover:bg-nixtio-purpleLight shadow-lg shadow-purple-500/20">
                                        <SendIcon className="w-5 h-5" />
                                    </button>
                                </div>
                             ) : (
                                 <div className="text-center text-xs text-slate-500 bg-slate-900/50 p-2 rounded-lg">
                                     Conversation handled by Gemini Agent. <button onClick={() => onTakeOver(activeMsg.id)} className="text-nixtio-purple hover:underline">Take over</button> to reply.
                                 </div>
                             )}
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                        <InboxIcon className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select a conversation to view details.</p>
                    </div>
                )}
            </div>
        </div>
    );
  };

  const renderIntegrations = () => {
    const scriptSnippet = `<script src="https://cdn.nixtio.ai/widget/v1.bundle.js"></script>
<script>
  Nixtio.init({
    apiKey: "pk_live_${agentConfig.companyName.toLowerCase().replace(/\s/g, '_')}_${Math.random().toString(36).substring(7)}",
    theme: {
      primaryColor: "#7c3aed",
      position: "bottom-right"
    },
    company: "${agentConfig.companyName}"
  });
</script>`;

    return (
        <div className="space-y-8 animate-in fade-in duration-500 text-slate-300">
            <div className="bg-nixtio-card border border-slate-800 rounded-2xl p-8">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-nixtio-purple/20 rounded-xl text-nixtio-purple">
                        <CodeIcon className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-white">Website Integration</h2>
                        <p className="text-slate-400">Embed the Nixtio AI Agent directly into your website with a simple script.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Script Section */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="font-bold text-white">Embed Script</h3>
                            <button className="text-xs text-nixtio-purple hover:text-white flex items-center gap-1 transition-colors">
                                <ClipboardIcon className="w-3 h-3" /> Copy Snippet
                            </button>
                        </div>
                        <div className="bg-[#0a0a0b] border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto relative group">
                            <pre>{scriptSnippet}</pre>
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button className="bg-slate-700 hover:bg-slate-600 text-white p-2 rounded-lg" title="Copy">
                                    <ClipboardIcon className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <p className="text-xs text-slate-500">Paste this code immediately before the closing <code>&lt;/body&gt;</code> tag on every page you want the widget to appear.</p>
                    </div>

                    {/* API Key Section */}
                    <div className="space-y-6">
                         <div>
                             <h3 className="font-bold text-white mb-2">API Configuration</h3>
                             <p className="text-sm text-slate-400 mb-4">Manage your public and private keys for secure communication.</p>
                             
                             <div className="space-y-3">
                                 <div>
                                     <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Public Key</label>
                                     <div className="flex gap-2">
                                         <input readOnly value={`pk_live_${agentConfig.companyName.toLowerCase().replace(/\s/g, '_')}_8f92a`} className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-300" />
                                         <button className="bg-slate-800 border border-slate-700 p-2 rounded-lg hover:bg-slate-700"><ClipboardIcon /></button>
                                     </div>
                                 </div>
                                 <div>
                                     <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Secret Key</label>
                                     <div className="flex gap-2">
                                         <input type="password" readOnly value="sk_live_xxxxxxxxxxxxxxxxxxxx" className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-300" />
                                         <button className="bg-slate-800 border border-slate-700 p-2 rounded-lg hover:bg-slate-700"><ClipboardIcon /></button>
                                     </div>
                                 </div>
                             </div>
                         </div>
                         
                         <div className="pt-4 border-t border-slate-800">
                             <h3 className="font-bold text-white mb-2">Whitelisted Domains</h3>
                             <div className="flex gap-2 mb-2">
                                 <input placeholder="e.g. example.com" className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
                                 <button className="bg-nixtio-purple text-white px-4 rounded-lg text-sm font-bold">Add</button>
                             </div>
                             <div className="flex flex-wrap gap-2">
                                 <span className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-300 flex items-center gap-2">
                                     nixtio.com <XIcon className="w-3 h-3 cursor-pointer" />
                                 </span>
                                 <span className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-300 flex items-center gap-2">
                                     localhost:3000 <XIcon className="w-3 h-3 cursor-pointer" />
                                 </span>
                             </div>
                         </div>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  const renderAgents = () => (
      <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Team Management</h2>
              <button 
                onClick={openAddAgentModal}
                className="bg-nixtio-purple hover:bg-nixtio-purpleLight text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-colors"
              >
                  <PlusIcon className="w-4 h-4" /> Add Agent
              </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {teamMembers.map(agent => (
                  <div 
                    key={agent.id} 
                    className={`bg-nixtio-card border rounded-2xl p-5 relative group transition-all overflow-hidden ${
                        agent.type === 'ai' 
                        ? 'border-nixtio-purple/50 shadow-lg shadow-nixtio-purple/10 bg-gradient-to-br from-nixtio-card to-nixtio-purple/5' 
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                      {/* Edit/Delete Actions */}
                      <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          <button onClick={() => openEditAgentModal(agent)} className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300"><EditIcon className="w-3 h-3" /></button>
                          <button onClick={() => onRemoveAgent(agent.id)} className="p-1.5 bg-red-900/30 hover:bg-red-900/50 rounded-lg text-red-400"><TrashIcon className="w-3 h-3" /></button>
                      </div>

                      {/* Agent Type Badge - Distinct for AI */}
                      <div className="absolute top-4 left-4">
                          {agent.type === 'ai' && (
                              <div className="bg-nixtio-purple/20 text-nixtio-purple px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border border-nixtio-purple/30 flex items-center gap-1 shadow-[0_0_10px_rgba(124,58,237,0.2)]">
                                  <CpuIcon className="w-3 h-3" /> AI Core
                              </div>
                          )}
                      </div>

                      <div className="flex flex-col items-center mb-6 mt-6">
                          <div className="relative">
                              {agent.type === 'ai' ? (
                                  <div className="w-20 h-20 rounded-full border-2 border-nixtio-purple bg-slate-900 flex items-center justify-center text-nixtio-purple relative">
                                      {/* Animated Pulse for AI */}
                                      <div className="absolute inset-0 bg-nixtio-purple/20 rounded-full animate-pulse"></div>
                                      <BotIcon className="w-10 h-10 relative z-10" />
                                  </div>
                              ) : (
                                  <img src={agent.avatarUrl} className="w-20 h-20 rounded-full border-2 border-slate-700 object-cover" alt={agent.name} />
                              )}
                              
                              <div className={`absolute bottom-0 right-0 w-6 h-6 rounded-full border-4 border-nixtio-card flex items-center justify-center ${
                                  agent.status === 'online' ? 'bg-green-500' : agent.status === 'break' ? 'bg-amber-500' : 'bg-slate-500'
                              }`}>
                                  {agent.status === 'break' && <ClockIcon className="w-3 h-3 text-white" />}
                              </div>
                          </div>
                          <h3 className="font-bold text-white mt-3 text-lg">{agent.name}</h3>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{agent.role}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-4">
                          <div className="text-center">
                              <p className="text-xs text-slate-500 mb-1">Calls</p>
                              <p className="font-bold text-white">{agent.performance.callsHandled}</p>
                          </div>
                          <div className="text-center border-l border-slate-800">
                              <p className="text-xs text-slate-500 mb-1">CSAT</p>
                              <p className={`font-bold ${agent.performance.csat > 90 ? 'text-green-400' : 'text-yellow-400'}`}>{agent.performance.csat}%</p>
                          </div>
                          <div className="text-center border-l border-slate-800">
                              <p className="text-xs text-slate-500 mb-1">Time</p>
                              <p className="font-bold text-white text-xs mt-1">{agent.performance.avgResolutionTime}</p>
                          </div>
                      </div>
                      
                      {/* Visual indicator for break time on card if applicable */}
                      {agent.status === 'break' && agent.breakTime && (
                           <div className="mt-3 bg-amber-500/10 border border-amber-500/20 rounded-lg p-1.5 flex justify-center items-center gap-2 text-amber-500 text-xs font-mono">
                               <ClockIcon className="w-3 h-3" />
                               <span>{agent.breakTime} remaining</span>
                           </div>
                      )}
                  </div>
              ))}
          </div>
      </div>
  );

  return (
    <div className="flex h-screen bg-nixtio-bg overflow-hidden text-nixtio-text relative">
      {/* Sidebar */}
      <aside className="w-20 flex flex-col items-center py-6 border-r border-slate-800/50 bg-[#0a0a0b] z-20">
        <div className="mb-10 text-2xl font-bold tracking-tighter text-white">
          nix<span className="text-nixtio-accent">tio</span>
        </div>
        
        <nav className="flex-1 flex flex-col gap-6 w-full px-4">
          <button 
            onClick={() => setActiveTab('overview')}
            className={`p-3 rounded-xl transition-colors ${activeTab === 'overview' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Overview"
          >
            <LayoutIcon />
          </button>
          <button 
            onClick={() => setActiveTab('messages')}
            className={`p-3 rounded-xl transition-colors relative ${activeTab === 'messages' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Inbox"
          >
            <InboxIcon />
            {activeCalls.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>}
          </button>
          <button 
            onClick={() => setActiveTab('analytics')}
            className={`p-3 rounded-xl transition-colors ${activeTab === 'analytics' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Analytics"
          >
            <PieChartIcon />
          </button>
          <button 
            onClick={() => setActiveTab('knowledge')}
            className={`p-3 rounded-xl transition-colors ${activeTab === 'knowledge' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Knowledge Base"
          >
            <BookIcon />
          </button>
          <button 
            onClick={() => setActiveTab('agents')}
            className={`p-3 rounded-xl transition-colors ${activeTab === 'agents' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Team"
          >
              <UsersIcon />
          </button>
          <button 
            onClick={() => setActiveTab('integrations')}
            className={`p-3 rounded-xl transition-colors ${activeTab === 'integrations' ? 'bg-slate-800/50 text-nixtio-accent' : 'text-slate-500 hover:text-white'}`}
            title="Integrations"
          >
            <CodeIcon />
          </button>
        </nav>

        <div className="flex flex-col gap-6 w-full px-4 mb-4">
          <button onClick={onOpenSettings} className="p-3 rounded-xl hover:bg-slate-800/30 text-slate-500 hover:text-white transition-colors" title="Settings"><SettingsIcon /></button>
          <button className="p-3 rounded-xl hover:bg-slate-800/30 text-slate-500 hover:text-white transition-colors" title="Logout"><LogoutIcon /></button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto relative">
        
        {/* Top Bar */}
        <header className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold">
              {activeTab === 'overview' ? 'Statistics' : 
               activeTab === 'analytics' ? 'Performance Analytics' : 
               activeTab === 'agents' ? 'Team Management' : 
               activeTab === 'messages' ? 'Unified Inbox' : 
               activeTab === 'knowledge' ? 'Knowledge Base' :
               'Integration & API'}
          </h1>
          <div className="flex items-center gap-6">
             {/* Customer View Launcher */}
             <button 
              onClick={onOpenCustomerView}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-white font-medium transition-colors border border-slate-700 flex items-center gap-2"
            >
              <MessageCircleIcon className="w-4 h-4" />
              Launch Widget
            </button>

            <button 
                onClick={() => setShowSearchModal(true)}
                className="p-2 rounded-full bg-slate-900 border border-slate-700 text-slate-400 hover:text-white transition-colors"
            >
                <SearchIcon className="w-5 h-5" />
            </button>

            <div className="flex items-center bg-nixtio-card border border-slate-800 rounded-full px-1 p-1">
                <div className="flex -space-x-2 mr-3 px-2">
                    {teamMembers.slice(0, 3).map(m => (
                        <div key={m.id} className="w-6 h-6 rounded-full border border-nixtio-card overflow-hidden">
                           {m.type === 'ai' ? (
                               <div className="w-full h-full bg-nixtio-purple flex items-center justify-center text-white"><BotIcon className="w-3 h-3" /></div>
                           ) : (
                               <img src={m.avatarUrl} className="w-full h-full object-cover" alt="" />
                           )}
                        </div>
                    ))}
                    <div className="w-6 h-6 rounded-full bg-nixtio-purple text-[10px] flex items-center justify-center border border-nixtio-card text-white">
                        +{teamMembers.length > 3 ? teamMembers.length - 3 : 0}
                    </div>
                </div>
                <span className="text-xs text-slate-400 mr-4">{teamMembers.filter(m => m.status === 'online').length} of {teamMembers.length} active</span>
                <span className="text-xs text-slate-600 border-l border-slate-700 pl-4 pr-3">{teamMembers.filter(m => m.status === 'break').length} on break</span>
            </div>

            <div className="flex items-center gap-3">
                <div className="text-right hidden md:block">
                    <p className="text-sm font-bold text-white">James Radcliffe</p>
                    <p className="text-xs text-slate-500">Admin</p>
                </div>
                <img src="https://picsum.photos/100/100" className="w-10 h-10 rounded-full" alt="Admin" />
            </div>
          </div>
        </header>

        {activeTab === 'agents' && renderAgents()}
        {activeTab === 'integrations' && renderIntegrations()}
        {activeTab === 'messages' && renderInbox()}
        {activeTab === 'knowledge' && renderKnowledge()}

        {activeTab === 'overview' && (
            <>
                {/* Date Selector */}
                <div className="flex justify-between items-end mb-4">
                    <div className="flex gap-2">
                        {[...Array(13)].map((_, i) => (
                            <button 
                                key={i} 
                                onClick={() => setSelectedDateIndex(i)}
                                className={`flex flex-col items-center justify-center w-12 h-14 rounded-lg border transition-all ${
                                    i === selectedDateIndex 
                                    ? 'bg-nixtio-purpleLight text-black border-nixtio-purpleLight scale-110' 
                                    : 'bg-transparent border-slate-800 text-slate-400 hover:bg-slate-800'
                                }`}
                            >
                                <span className="text-xs font-bold">{i + 1}</span>
                                <span className="text-[10px] opacity-70">Nov</span>
                            </button>
                        ))}
                    </div>
                    <div className="text-xs flex gap-4 text-slate-500 font-medium">
                        <span>Days</span>
                        <span className="text-white">Weeks</span>
                        <span>Months</span>
                    </div>
                </div>

                {/* Chart - Pass key to force re-render/animation on date change */}
                <div className="mb-10 relative">
                    <div className="absolute top-0 left-0 text-slate-500 text-xs flex flex-col gap-8 h-48 justify-between z-10">
                        <span>4h</span>
                        <span>3h</span>
                        <span>2h</span>
                        <span>1h</span>
                    </div>
                    <div className="pl-6" key={selectedDateIndex}>
                        <StatsChart />
                    </div>
                </div>

                {/* Ongoing Calls Grid */}
                <section>
                    <h2 className="text-xl font-bold mb-6">Ongoing Support</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {activeCalls.map(call => (
                            <ActiveCallCard 
                                key={call.id} 
                                call={call} 
                                onTakeOver={onTakeOver} 
                                onClick={(id) => { setSelectedCallId(id); setActiveTab('messages'); }}
                            />
                        ))}
                        
                        {activeCalls.length === 0 && (
                            <div className="col-span-3 h-48 flex flex-col items-center justify-center border-2 border-dashed border-slate-800 rounded-2xl text-slate-500">
                                <p>No active interactions.</p>
                                <p className="text-sm mt-2">Launch the Widget to start.</p>
                            </div>
                        )}
                    </div>
                </section>
            </>
        )}
        
        {activeTab === 'analytics' && (
            <div className="space-y-8 animate-in fade-in duration-500">
                <div className="grid grid-cols-2 gap-8">
                    <div className="bg-nixtio-card p-6 rounded-2xl border border-slate-800">
                        <h3 className="text-lg font-bold mb-4">Customer Satisfaction (CSAT)</h3>
                        <CsatChart />
                    </div>
                    <div className="bg-nixtio-card p-6 rounded-2xl border border-slate-800">
                        <h3 className="text-lg font-bold mb-4">Resolution Time Trend</h3>
                        <div className="h-32 flex items-center justify-center text-slate-500">
                             {/* Reusing StatsChart for demo, but typically a line chart */}
                             <StatsChart />
                        </div>
                    </div>
                </div>
                <div>
                    <h3 className="text-lg font-bold mb-4">Agent Performance</h3>
                    {/* Render custom table inside Dashboard to handle new 'type' prop easier */}
                    <div className="w-full overflow-hidden rounded-xl border border-slate-800 bg-nixtio-card">
                        <table className="w-full text-left text-sm text-slate-400">
                            <thead className="bg-slate-800/50 text-slate-200 uppercase text-xs font-semibold">
                                <tr>
                                    <th className="px-4 py-3">Agent</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-center">Calls</th>
                                    <th className="px-4 py-3 text-center">Avg Time</th>
                                    <th className="px-4 py-3 text-center">CSAT</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {teamMembers.map(agent => (
                                    <tr key={agent.id} className="hover:bg-slate-800/30 transition-colors">
                                        <td className="px-4 py-3 flex items-center gap-3">
                                            {agent.type === 'ai' ? (
                                                <div className="w-8 h-8 rounded-full bg-nixtio-purple/20 flex items-center justify-center text-nixtio-purple border border-nixtio-purple/30">
                                                    <CpuIcon className="w-4 h-4" />
                                                </div>
                                            ) : (
                                                <img src={agent.avatarUrl} className="w-8 h-8 rounded-full object-cover" alt="" />
                                            )}
                                            <span className="font-medium text-white">{agent.name}</span>
                                            {agent.type === 'ai' && <span className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-400 font-mono">BOT</span>}
                                        </td>
                                        <td className="px-4 py-3">
                                            {agent.status === 'break' ? (
                                                <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-500 text-[10px] uppercase font-bold flex items-center gap-1 w-fit">
                                                    <ClockIcon className="w-3 h-3" />
                                                    {agent.breakTime || '00:00'}
                                                </span>
                                            ) : (
                                                <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold ${
                                                    agent.status === 'online' ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-300'
                                                }`}>
                                                    {agent.status}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center text-white">{agent.performance.callsHandled}</td>
                                        <td className="px-4 py-3 text-center">{agent.performance.avgResolutionTime}</td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`font-bold ${agent.performance.csat >= 90 ? 'text-green-400' : 'text-yellow-400'}`}>
                                                {agent.performance.csat}%
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        )}
      </main>

      {/* Right Panel */}
      <aside className="w-80 bg-[#0a0a0b] border-l border-slate-800/50 p-6 hidden xl:block overflow-y-auto">
         <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-lg">Starting calls</h3>
            </div>
            <div className="flex flex-col gap-3">
                <div className="bg-nixtio-card p-3 rounded-xl flex items-center gap-3 border border-slate-800 opacity-50">
                     <div className="w-10 h-10 rounded-full bg-slate-800"></div>
                     <div>
                         <p className="font-bold text-sm text-slate-500">Searching...</p>
                         <p className="text-xs text-slate-700">Queue is empty</p>
                     </div>
                </div>
            </div>
         </div>

         <div>
            <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-lg">Break</h3>
            </div>
            <div className="flex flex-col gap-3">
                {teamMembers.filter(m => m.status === 'break').map(member => (
                    <div key={member.id} className="bg-nixtio-card p-3 rounded-xl flex items-center justify-between border border-slate-800 relative overflow-hidden group hover:border-slate-700 transition-all">
                        <div className="flex items-center gap-3 z-10">
                            {member.type === 'ai' ? (
                                <div className="w-10 h-10 rounded-full bg-nixtio-purple/20 flex items-center justify-center text-nixtio-purple"><BotIcon /></div>
                            ) : (
                                <img src={member.avatarUrl} className="w-10 h-10 rounded-full object-cover" alt=""/>
                            )}
                            <div>
                                <p className="font-bold text-sm">{member.name}</p>
                                <p className="text-xs text-slate-500">{member.role}</p>
                            </div>
                        </div>
                        <div className={`px-3 py-1.5 rounded-lg text-[10px] font-bold z-10 flex items-center gap-1.5 ${member.id === 'tm1' ? 'bg-nixtio-accent text-black' : 'bg-slate-800 text-slate-300'}`}>
                            <ClockIcon className="w-3 h-3" />
                            <span className="font-mono text-xs">{member.breakTime}</span>
                        </div>
                    </div>
                ))}
                {teamMembers.filter(m => m.status === 'break').length === 0 && (
                    <p className="text-xs text-slate-500 italic">No agents on break.</p>
                )}
            </div>
         </div>
      </aside>

      {/* Agent Live Chat Overlay - Only show if in Overview tab, otherwise handled in Messages tab */}
      {selectedCall && activeTab === 'overview' && (
          <div className="absolute inset-0 bg-black/60 z-30 flex justify-end">
              <div className="w-96 bg-nixtio-card border-l border-slate-700 h-full shadow-2xl flex flex-col animate-in slide-in-from-right">
                  <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                      <div className="flex items-center gap-3">
                          <img src={selectedCall.avatarUrl} className="w-10 h-10 rounded-full" alt="" />
                          <div>
                              <h3 className="font-bold text-white">{selectedCall.customerName}</h3>
                              <p className="text-xs text-slate-400 capitalize">{selectedCall.channel} • {selectedCall.status}</p>
                          </div>
                      </div>
                      <button onClick={() => setSelectedCallId(null)} className="text-slate-400 hover:text-white"><XIcon /></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/50">
                      {selectedCall.transcript.length === 0 && (
                          <div className="text-center text-slate-500 text-sm mt-10">No messages yet.</div>
                      )}
                      {selectedCall.transcript.map(msg => (
                          <div key={msg.id} className={`flex ${msg.role === 'model' || msg.role === 'system' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[80%] p-3 text-sm rounded-xl ${
                                  msg.role === 'model' || msg.role === 'system'
                                  ? 'bg-nixtio-purple text-white' 
                                  : 'bg-slate-800 text-slate-200'
                              }`}>
                                  <div dangerouslySetInnerHTML={{ __html: msg.content }} />
                              </div>
                          </div>
                      ))}
                  </div>

                  <div className="p-4 border-t border-slate-800 bg-slate-900">
                      {selectedCall.assignedAgent !== 'AI' ? (
                          <div className="flex gap-2">
                              <input 
                                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-nixtio-purple"
                                  placeholder="Type a reply..."
                                  value={agentInput}
                                  onChange={e => setAgentInput(e.target.value)}
                                  onKeyDown={e => e.key === 'Enter' && handleAgentSend()}
                              />
                              <button onClick={handleAgentSend} className="bg-nixtio-purple text-white p-2 rounded-lg hover:bg-nixtio-purpleLight">
                                  <SendIcon className="w-5 h-5" />
                              </button>
                          </div>
                      ) : (
                          <button onClick={() => onTakeOver(selectedCall.id)} className="w-full bg-nixtio-accent text-black font-bold py-2 rounded-lg hover:bg-yellow-300 transition-colors">
                              Take Over Chat
                          </button>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Add/Edit Agent Modal */}
      {showAgentModal && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-nixtio-card border border-slate-700 p-6 rounded-2xl w-full max-w-sm text-white">
                  <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold">{editingAgent ? 'Edit Member' : 'Add New Member'}</h2>
                      <button onClick={() => setShowAgentModal(false)}><XIcon /></button>
                  </div>
                  
                  <div className="space-y-4">
                      <div className="flex justify-center mb-4">
                         {agentForm.type === 'ai' ? (
                              <div className="w-20 h-20 rounded-full border-4 border-nixtio-purple bg-nixtio-purple/20 flex items-center justify-center">
                                  <BotIcon className="w-10 h-10 text-nixtio-purple" />
                              </div>
                         ) : (
                            <img src={agentForm.avatarUrl} className="w-20 h-20 rounded-full border-4 border-slate-700" alt="Preview" />
                         )}
                      </div>

                      <div className="flex gap-2 p-1 bg-slate-900 rounded-lg mb-4">
                          <button 
                            onClick={() => setAgentForm({...agentForm, type: 'human'})}
                            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${agentForm.type === 'human' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-white'}`}
                          >
                              Human
                          </button>
                          <button 
                            onClick={() => setAgentForm({...agentForm, type: 'ai'})}
                            className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${agentForm.type === 'ai' ? 'bg-nixtio-purple text-white' : 'text-slate-500 hover:text-white'}`}
                          >
                              AI Agent
                          </button>
                      </div>

                      <div>
                          <label className="block text-sm text-slate-400 mb-1">{agentForm.type === 'ai' ? 'Bot Name' : 'Full Name'}</label>
                          <input 
                              type="text" 
                              value={agentForm.name}
                              onChange={(e) => setAgentForm({...agentForm, name: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                              placeholder={agentForm.type === 'ai' ? "e.g. SalesBot 3000" : "e.g. Sarah Connor"}
                          />
                      </div>
                      <div>
                          <label className="block text-sm text-slate-400 mb-1">Role</label>
                          <select 
                              value={agentForm.role}
                              onChange={(e) => setAgentForm({...agentForm, role: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                          >
                              <option value="Support Agent">Support Agent</option>
                              <option value="Senior Support">Senior Support</option>
                              <option value="Team Lead">Team Lead</option>
                              <option value="Sales Representative">Sales Representative</option>
                              {agentForm.type === 'ai' && <option value="Level 1 Support">Level 1 Automation</option>}
                              {agentForm.type === 'ai' && <option value="Triage Bot">Triage Bot</option>}
                          </select>
                      </div>
                      
                      <button 
                          onClick={saveAgent}
                          className="w-full bg-nixtio-purple hover:bg-nixtio-purpleLight text-white font-bold py-3 rounded-lg mt-4 transition-colors flex justify-center gap-2 items-center"
                      >
                          <CheckIcon className="w-4 h-4" /> Save {agentForm.type === 'ai' ? 'Bot' : 'Member'}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Add KB Modal */}
      {showKBModal && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-nixtio-card border border-slate-700 p-6 rounded-2xl w-full max-w-lg text-white">
                  <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold">Add Knowledge Base Article</h2>
                      <button onClick={() => setShowKBModal(false)}><XIcon /></button>
                  </div>
                  
                  <div className="space-y-4">
                      <div>
                          <label className="block text-sm text-slate-400 mb-1">Title</label>
                          <input 
                              type="text" 
                              value={kbForm.title}
                              onChange={(e) => setKBForm({...kbForm, title: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                              placeholder="e.g. Refund Policy 2025"
                          />
                      </div>
                      <div>
                          <label className="block text-sm text-slate-400 mb-1">Category</label>
                          <select 
                              value={kbForm.category}
                              onChange={(e) => setKBForm({...kbForm, category: e.target.value})}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none"
                          >
                              <option value="General">General</option>
                              <option value="Billing">Billing</option>
                              <option value="Technical">Technical</option>
                              <option value="Shipping">Shipping</option>
                          </select>
                      </div>
                      <div>
                          <label className="block text-sm text-slate-400 mb-1">Content (Raw Text)</label>
                          <textarea 
                              value={kbForm.content}
                              onChange={(e) => setKBForm({...kbForm, content: e.target.value})}
                              className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-2 text-white focus:border-nixtio-purple outline-none resize-none font-mono text-xs"
                              placeholder="Paste policy text here..."
                          />
                      </div>
                      
                      <button 
                          onClick={saveKB}
                          className="w-full bg-nixtio-purple hover:bg-nixtio-purpleLight text-white font-bold py-3 rounded-lg mt-4 transition-colors flex justify-center gap-2 items-center"
                      >
                          <CheckIcon className="w-4 h-4" /> Save Article
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Search Modal */}
      {showSearchModal && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-start justify-center pt-24 p-4" onClick={() => setShowSearchModal(false)}>
              <div 
                className="bg-nixtio-card border border-slate-700 rounded-2xl w-full max-w-2xl text-white shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                onClick={e => e.stopPropagation()}
              >
                  <div className="p-4 border-b border-slate-800 flex items-center gap-3">
                      <SearchIcon className="text-slate-500 w-6 h-6" />
                      <input 
                        className="flex-1 bg-transparent outline-none text-lg placeholder-slate-600"
                        placeholder="Search for customers, agents, or KB articles..."
                        autoFocus
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                      />
                      <button className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400">ESC</button>
                  </div>
                  
                  <div className="max-h-[60vh] overflow-y-auto">
                      {searchQuery && (
                          <div className="p-2">
                              {/* Results Sections */}
                              {filteredCalls.length > 0 && (
                                  <div className="mb-4">
                                      <h3 className="text-xs font-bold text-slate-500 uppercase px-3 mb-2">Active Conversations</h3>
                                      {filteredCalls.map(c => (
                                          <div key={c.id} onClick={() => { setSelectedCallId(c.id); setActiveTab('messages'); setShowSearchModal(false); }} className="px-3 py-2 hover:bg-slate-800 rounded-lg cursor-pointer flex items-center justify-between group">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-8 h-8 rounded-full bg-nixtio-purple/20 flex items-center justify-center text-xs font-bold text-nixtio-purple">{c.customerName.charAt(0)}</div>
                                                  <span>{c.customerName}</span>
                                              </div>
                                              <span className="text-xs text-slate-500 group-hover:text-white">Go to chat &rarr;</span>
                                          </div>
                                      ))}
                                  </div>
                              )}

                              {filteredAgents.length > 0 && (
                                  <div className="mb-4">
                                      <h3 className="text-xs font-bold text-slate-500 uppercase px-3 mb-2">Agents</h3>
                                      {filteredAgents.map(a => (
                                          <div key={a.id} onClick={() => { setActiveTab('agents'); setShowSearchModal(false); }} className="px-3 py-2 hover:bg-slate-800 rounded-lg cursor-pointer flex items-center justify-between group">
                                               <div className="flex items-center gap-3">
                                                  <img src={a.avatarUrl || 'https://via.placeholder.com/30'} className="w-8 h-8 rounded-full" alt="" />
                                                  <span>{a.name}</span>
                                              </div>
                                              <span className="text-xs text-slate-500 group-hover:text-white">View profile &rarr;</span>
                                          </div>
                                      ))}
                                  </div>
                              )}

                              {filteredKB.length > 0 && (
                                  <div className="mb-4">
                                      <h3 className="text-xs font-bold text-slate-500 uppercase px-3 mb-2">Knowledge Base</h3>
                                      {filteredKB.map(k => (
                                          <div key={k.id} onClick={() => { setActiveTab('knowledge'); setShowSearchModal(false); }} className="px-3 py-2 hover:bg-slate-800 rounded-lg cursor-pointer flex items-center justify-between group">
                                               <div className="flex items-center gap-3">
                                                  <FileTextIcon className="w-5 h-5 text-slate-500" />
                                                  <span>{k.title}</span>
                                              </div>
                                              <span className="text-xs text-slate-500 group-hover:text-white">Edit &rarr;</span>
                                          </div>
                                      ))}
                                  </div>
                              )}

                              {filteredCalls.length === 0 && filteredAgents.length === 0 && filteredKB.length === 0 && (
                                  <div className="p-8 text-center text-slate-500">
                                      No results found for "{searchQuery}"
                                  </div>
                              )}
                          </div>
                      )}
                      {!searchQuery && (
                          <div className="p-8 text-center text-slate-500 text-sm">
                              Type to search across the entire platform.
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

    </div>
  );
};