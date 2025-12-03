import React from 'react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, YAxis } from 'recharts';
import { TeamMember } from '../types';

const callData = [
  { time: '7am', calls: 20, chats: 15 },
  { time: '8am', calls: 35, chats: 25 },
  { time: '9am', calls: 45, chats: 35 },
  { time: '10am', calls: 30, chats: 40 },
  { time: '11am', calls: 55, chats: 20 },
  { time: '12am', calls: 60, chats: 45 },
  { time: '1pm', calls: 40, chats: 65 },
  { time: '2pm', calls: 25, chats: 40 },
  { time: '3pm', calls: 50, chats: 30 },
  { time: '4pm', calls: 65, chats: 55 },
  { time: '5pm', calls: 45, chats: 45 },
  { time: '6pm', calls: 35, chats: 30 },
  { time: '7pm', calls: 40, chats: 20 },
];

const csatData = [
  { day: 'Mon', score: 85 },
  { day: 'Tue', score: 88 },
  { day: 'Wed', score: 82 },
  { day: 'Thu', score: 91 },
  { day: 'Fri', score: 89 },
  { day: 'Sat', score: 94 },
  { day: 'Sun', score: 92 },
];

export const StatsChart = () => {
  return (
    <div className="w-full h-48 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={callData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorChats" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#facc15" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#facc15" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="time" 
            stroke="#64748b" 
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            interval={1}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }}
            itemStyle={{ color: '#e2e8f0' }}
          />
          <Area 
            type="monotone" 
            dataKey="calls" 
            stroke="#7c3aed" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorCalls)" 
          />
          <Area 
            type="monotone" 
            dataKey="chats" 
            stroke="#facc15" 
            strokeWidth={2}
            strokeDasharray="5 5"
            fillOpacity={1} 
            fill="url(#colorChats)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const CsatChart = () => {
    return (
        <div className="w-full h-32">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={csatData}>
                    <XAxis dataKey="day" stroke="#64748b" tick={{fontSize: 10}} axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }}
                        cursor={{fill: '#334155', opacity: 0.2}}
                    />
                    <Bar dataKey="score" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export const AgentPerformanceTable = ({ agents }: { agents: TeamMember[] }) => {
    return (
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
                    {agents.map(agent => (
                        <tr key={agent.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-4 py-3 flex items-center gap-3">
                                <img src={agent.avatarUrl} className="w-8 h-8 rounded-full" alt="" />
                                <span className="font-medium text-white">{agent.name}</span>
                            </td>
                            <td className="px-4 py-3">
                                <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold ${
                                    agent.status === 'online' ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-300'
                                }`}>
                                    {agent.status}
                                </span>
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
    );
};