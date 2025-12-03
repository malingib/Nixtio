import React from 'react';
import { ActiveCall } from '../types';
import { PhoneIcon, MessageSquareIcon, MailIcon, WhatsAppIcon } from './Icons';

interface Props {
  call: ActiveCall;
  onTakeOver: (id: string) => void;
  onClick?: (id: string) => void;
}

export const ActiveCallCard: React.FC<Props> = ({ call, onTakeOver, onClick }) => {
  const getIcon = () => {
    switch(call.channel) {
        case 'whatsapp': return <WhatsAppIcon className="w-3 h-3 text-white" />;
        case 'email': return <MailIcon className="w-3 h-3 text-white" />;
        case 'voice': return <PhoneIcon className="w-3 h-3 text-white" />;
        default: return <MessageSquareIcon className="w-3 h-3 text-white" />;
    }
  };

  const getBgColor = () => {
    switch(call.channel) {
        case 'whatsapp': return 'bg-green-500';
        case 'email': return 'bg-blue-500';
        case 'voice': return 'bg-nixtio-purple';
        default: return 'bg-nixtio-accent';
    }
  };

  return (
    <div 
        onClick={() => onClick && onClick(call.id)}
        className="bg-nixtio-card p-5 rounded-2xl relative overflow-hidden group border border-transparent hover:border-nixtio-purple/30 transition-all cursor-pointer"
    >
      {/* Escalated Tag */}
      {call.status === 'escalated' && (
        <div className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg animate-pulse z-10">
          NEEDS HUMAN
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative">
          <img 
            src={call.avatarUrl} 
            alt={call.customerName} 
            className="w-10 h-10 rounded-full object-cover border-2 border-slate-700"
          />
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-nixtio-card flex items-center justify-center ${getBgColor()}`}>
             {getIcon()}
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white">{call.customerName}</h4>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono bg-slate-800 px-1.5 py-0.5 rounded text-white">{call.duration}</span>
            {call.emailSubject && (
                <span className="text-[10px] text-slate-500 truncate max-w-[100px]">{call.emailSubject}</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="flex items-center gap-4 mb-4 text-xs text-slate-400">
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${call.sentimentScore < 40 ? 'bg-red-500' : 'bg-green-500'}`}></span>
          <span>Sentiment {call.sentimentScore}%</span>
        </div>
        <div className="flex items-center gap-1">
            <span className="text-nixtio-purple font-medium">{call.channel === 'email' ? '4h 12m' : '2m 45s'}</span> avg
        </div>
      </div>

      <div className="border-t border-slate-800 my-3"></div>

      {/* Assigned Agent */}
      <div className="flex justify-between items-center relative z-20">
        <div className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                call.assignedAgent === 'AI' ? 'bg-slate-700 text-slate-300' : 'bg-nixtio-purple text-white'
            }`}>
                {call.assignedAgent === 'AI' ? 'AI' : 'YOU'}
            </div>
            <span className="text-xs text-slate-300">{call.assignedAgent === 'AI' ? 'Gemini Agent' : call.assignedAgent}</span>
        </div>
        {call.status === 'escalated' && (
             <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onTakeOver(call.id);
                }}
                className="bg-nixtio-purple hover:bg-nixtio-purpleLight text-white text-xs px-3 py-1.5 rounded-full transition-colors shadow-lg shadow-purple-500/20"
             >
                Take Over
            </button>
        )}
        {call.status === 'active' && call.assignedAgent !== 'AI' && (
             <span className="text-xs text-green-400 font-bold px-2">LIVE</span>
        )}
       
      </div>

      {/* Abstract Visualization dots */}
      <div className="mt-4 flex flex-wrap gap-1">
        {Array.from({ length: 24 }).map((_, i) => (
            <div 
                key={i} 
                className={`w-2 h-2 rounded-full ${i < (call.sentimentScore / 4) ? 'bg-nixtio-purple' : i < (call.sentimentScore / 3) ? 'bg-nixtio-accent' : 'bg-slate-800'}`}
            ></div>
        ))}
      </div>
      
      <div className="mt-4 flex justify-between text-[10px] text-slate-500 uppercase tracking-wider">
        <span>ID {call.id}</span>
        <div className="flex gap-2">
            <span>{call.channel}</span>
        </div>
      </div>
    </div>
  );
};