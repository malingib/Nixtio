import React, { useState, useEffect, useRef } from 'react';
import { SendIcon, XIcon, MessageSquareIcon, WhatsAppIcon, MailIcon, PhoneIcon, MicIcon, MicOffIcon, PhoneOffIcon, ChevronDownIcon, MessageCircleIcon, BoldIcon, ItalicIcon, PauseIcon, PlayIcon, CheckDoubleIcon } from '../components/Icons';
import { Message, AgentConfig } from '../types';
import { SupportAgent } from '../services/geminiService';

interface Props {
  onClose: () => void;
  config: AgentConfig;
  onEscalate: (reason: string, sentiment: string, channel: string, transcript: Message[]) => void;
  onMessageSent?: (msg: Message) => void;
  // If we are in "Agent" mode (human handover), we might pass existing messages
  initialMessages?: Message[];
}

type Channel = 'chat' | 'whatsapp' | 'email' | 'voice';

export const CustomerChat: React.FC<Props> = ({ onClose, config, onEscalate, onMessageSent, initialMessages }) => {
  const [isOpen, setIsOpen] = useState(true); // Control bubble vs window
  const [channel, setChannel] = useState<Channel>('chat');
  const [messages, setMessages] = useState<Message[]>(initialMessages || []);
  const [inputText, setInputText] = useState('');
  const [emailSubject, setEmailSubject] = useState('Issue with my order');
  const [isTyping, setIsTyping] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const contentEditableRef = useRef<HTMLDivElement>(null);
  
  const agentRef = useRef<SupportAgent | null>(null);

  // Initialize Agent
  useEffect(() => {
    agentRef.current = new SupportAgent(config);
    if (messages.length === 0) {
        addBotMessage(`Hi there! I'm the automated support for ${config.companyName}. How can I help you today?`);
    }
  }, [config]);

  // Listen for messages from the human agent (Dashboard)
  useEffect(() => {
    const handleAgentMessage = (e: any) => {
        const newMsg = e.detail;
        // Avoid duplicating if we somehow get our own messages back (though unlikely with this flow)
        setMessages(prev => {
            if (prev.some(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
        });
        
        // If voice mode is on, speak it
        if (channel === 'voice' && 'speechSynthesis' in window) {
             const utterance = new SpeechSynthesisUtterance(newMsg.content);
             window.speechSynthesis.speak(utterance);
        }
    };
    
    window.addEventListener('agent-message', handleAgentMessage);
    return () => window.removeEventListener('agent-message', handleAgentMessage);
  }, [channel]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
        scrollToBottom();
    }
  }, [messages, channel, isOpen]);

  const addBotMessage = (text: string) => {
    setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        content: text,
        timestamp: new Date()
    }]);

    if (channel === 'voice' && 'speechSynthesis' in window && !isOnHold) {
        const utterance = new SpeechSynthesisUtterance(text);
        // Try to pick a good voice
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(v => v.name.includes('Google') && v.lang.includes('en')) || voices[0];
        if (preferred) utterance.voice = preferred;
        window.speechSynthesis.speak(utterance);
    }
  };

  const handleToolCall = async (name: string, args: any) => {
    if (name === 'escalateToHuman') {
        onEscalate(args.reason, args.sentiment, channel, messages);
        return { status: 'ok', info: 'Human agent notified. Transferring now.' };
    }
    if (name === 'checkOrderStatus') {
        await new Promise(r => setTimeout(r, 1000));
        return { 
            status: 'found', 
            details: `Order ${args.orderId} is currently OUT FOR DELIVERY. Estimated time: 2:00 PM.` 
        };
    }
    if (name === 'scheduleCallback') {
        return { status: 'scheduled', time: args.time, phone: args.phoneNumber };
    }
    return { status: 'error', info: 'Unknown tool' };
  };

  const handleSend = async () => {
    // If using div contentEditable, we get innerHTML, otherwise standard inputText
    const content = contentEditableRef.current ? contentEditableRef.current.innerHTML : inputText;
    const plainText = contentEditableRef.current ? contentEditableRef.current.innerText : inputText;

    if (!plainText.trim() || !agentRef.current) return;

    const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: content, // Store HTML for rich display
        timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    if (contentEditableRef.current) {
        contentEditableRef.current.innerHTML = '';
    }
    
    // Notify parent (Dashboard) so agent sees this message in real-time if connected
    if (onMessageSent) {
        onMessageSent(userMsg);
    }

    setIsTyping(true);

    try {
        const contextPrefix = channel === 'whatsapp' ? '[WhatsApp Mode] ' : channel === 'email' ? `[Email Subject: ${emailSubject}] ` : '';
        // Send plain text to the model
        const responseText = await agentRef.current.sendMessage(contextPrefix + plainText, handleToolCall);
        addBotMessage(responseText);
    } catch (e) {
        console.error(e);
    } finally {
        setIsTyping(false);
    }
  };

  const startVoiceInput = () => {
      if ('webkitSpeechRecognition' in window) {
          const recognition = new (window as any).webkitSpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = false;
          recognition.lang = 'en-US';
          
          recognition.onstart = () => setIsRecording(true);
          recognition.onend = () => setIsRecording(false);
          
          recognition.onresult = (event: any) => {
              const transcript = event.results[0][0].transcript;
              if (contentEditableRef.current) {
                  contentEditableRef.current.innerText += (contentEditableRef.current.innerText ? ' ' : '') + transcript;
                  setInputText(contentEditableRef.current.innerText); // Sync state
                  // Move cursor to end
                  const range = document.createRange();
                  const sel = window.getSelection();
                  range.selectNodeContents(contentEditableRef.current);
                  range.collapse(false);
                  sel?.removeAllRanges();
                  sel?.addRange(range);
              } else {
                  setInputText(prev => prev + (prev ? ' ' : '') + transcript);
              }
          };
          
          recognition.start();
      } else {
          alert("Speech recognition not supported in this browser.");
      }
  };

  const execCmd = (command: string) => {
      document.execCommand(command, false);
      if (contentEditableRef.current) {
          contentEditableRef.current.focus();
      }
  };

  const formatTime = (date: Date) => {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Render Logic based on Channel
  const renderHeader = () => {
      let bgClass = 'bg-nixtio-purple';
      if (channel === 'whatsapp') bgClass = 'bg-[#075e54]';
      if (channel === 'email') bgClass = 'bg-blue-600';
      
      return (
        <div className={`${bgClass} p-4 flex justify-between items-center text-white transition-colors duration-300 rounded-t-2xl`}>
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold">
                    AI
                </div>
                <div>
                    <h3 className="font-bold">{config.companyName} {channel === 'whatsapp' ? 'WhatsApp' : 'Support'}</h3>
                    <p className="text-xs text-white/80">
                        {channel === 'voice' ? 'Voice Connected' : 'Online | Avg reply: 1s'}
                    </p>
                </div>
            </div>
            <div className="flex gap-2">
                <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-1 rounded"><ChevronDownIcon /></button>
                <button onClick={onClose} className="hover:bg-white/10 p-1 rounded"><XIcon /></button>
            </div>
        </div>
      );
  };

  const renderChannelSelector = () => (
      <div className="flex justify-around bg-white border-b border-slate-100 p-2">
          <button onClick={() => setChannel('chat')} className={`p-2 rounded-lg transition-colors ${channel === 'chat' ? 'bg-slate-100 text-nixtio-purple' : 'text-slate-400'}`}>
              <MessageSquareIcon />
          </button>
          <button onClick={() => setChannel('whatsapp')} className={`p-2 rounded-lg transition-colors ${channel === 'whatsapp' ? 'bg-green-50 text-[#25D366]' : 'text-slate-400'}`}>
              <WhatsAppIcon />
          </button>
          <button onClick={() => setChannel('email')} className={`p-2 rounded-lg transition-colors ${channel === 'email' ? 'bg-blue-50 text-blue-500' : 'text-slate-400'}`}>
              <MailIcon />
          </button>
          <button onClick={() => { setChannel('voice'); setIsCallActive(true); }} className={`p-2 rounded-lg transition-colors ${channel === 'voice' ? 'bg-purple-50 text-purple-600' : 'text-slate-400'}`}>
              <PhoneIcon />
          </button>
      </div>
  );

  // Floating Bubble State
  if (!isOpen) {
      return (
          <button 
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 w-16 h-16 bg-nixtio-purple hover:bg-nixtio-purpleLight rounded-full shadow-2xl flex items-center justify-center z-50 transition-transform hover:scale-105 text-white"
          >
              <MessageCircleIcon className="w-8 h-8" />
              {messages.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-[10px] flex items-center justify-center font-bold">1</span>
              )}
          </button>
      );
  }

  // Full Voice Call Interface
  if (channel === 'voice' && isCallActive) {
      return (
        <div className="fixed inset-0 bg-slate-900 z-50 flex flex-col items-center justify-center text-white font-sans animate-in fade-in zoom-in duration-300">
             <div className="absolute top-8 right-8">
                 <button onClick={() => setIsCallActive(false)} className="bg-white/10 p-2 rounded-full hover:bg-white/20"><XIcon className="text-white w-6 h-6" /></button>
             </div>
             
             <div className="flex flex-col items-center max-w-md w-full p-8">
                 <div className={`w-48 h-48 rounded-full border-4 border-nixtio-purple flex items-center justify-center mb-8 relative ${isOnHold ? 'opacity-50' : ''}`}>
                     <div className={`absolute inset-0 bg-nixtio-purple rounded-full opacity-20 ${isTyping && !isOnHold ? 'animate-ping' : ''}`}></div>
                     <img src="https://picsum.photos/200/200" className="w-44 h-44 rounded-full" alt="Agent" />
                 </div>
                 
                 <h2 className="text-3xl font-bold mb-2">{isOnHold ? 'Call On Hold' : 'Support Agent'}</h2>
                 <p className="text-nixtio-purple mb-8 text-lg">{isOnHold ? 'Music playing...' : (isTyping ? 'Speaking...' : 'Listening...')}</p>

                 {/* Simulated Waveform */}
                 <div className="flex gap-1 h-12 items-center mb-16">
                     {[...Array(12)].map((_, i) => (
                         <div key={i} className={`w-1.5 bg-white rounded-full transition-all duration-100 ${!isOnHold && isTyping ? 'animate-bounce' : 'h-1.5'}`} style={{ height: !isOnHold && isTyping ? Math.random() * 48 : 6 }}></div>
                     ))}
                 </div>

                 {/* Controls */}
                 <div className="flex gap-8 items-center">
                     <button 
                        onClick={() => setIsMuted(!isMuted)} 
                        className={`p-5 rounded-full transition-all ${isMuted ? 'bg-white text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                        title={isMuted ? "Unmute" : "Mute"}
                     >
                         {isMuted ? <MicOffIcon className="w-6 h-6" /> : <MicIcon className="w-6 h-6" />}
                     </button>
                     
                     <button 
                        onClick={() => setIsCallActive(false)} 
                        className="p-6 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg hover:shadow-red-500/50 transition-all transform hover:scale-110"
                        title="End Call"
                     >
                         <PhoneOffIcon className="w-8 h-8" />
                     </button>

                     <button 
                        onClick={() => setIsOnHold(!isOnHold)} 
                        className={`p-5 rounded-full transition-all ${isOnHold ? 'bg-white text-slate-900' : 'bg-slate-800 text-white hover:bg-slate-700'}`}
                        title={isOnHold ? "Resume" : "Hold"}
                     >
                         {isOnHold ? <PlayIcon className="w-6 h-6" /> : <PauseIcon className="w-6 h-6" />}
                     </button>
                 </div>

                 {/* Secret text input for simulation if mic unavailable */}
                 <input 
                    className="absolute bottom-10 opacity-30 focus:opacity-100 text-black text-xs w-64 rounded px-2 py-1 transition-opacity" 
                    placeholder="Type to speak (simulated voice)..."
                    value={inputText}
                    onChange={e => setInputText(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSend()}
                 />
             </div>
        </div>
      );
  }

  // Standard Chat Widget
  return (
    <div className="fixed bottom-4 right-4 w-96 h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-slate-200 font-sans text-slate-800 animate-in slide-in-from-bottom-4 fade-in">
      {renderHeader()}
      {renderChannelSelector()}

      {/* Email Subject */}
      {channel === 'email' && (
          <div className="p-3 bg-slate-50 border-b border-slate-200">
              <input 
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="w-full bg-transparent font-semibold text-slate-700 outline-none"
                placeholder="Subject: ..."
              />
          </div>
      )}

      {/* Messages Area */}
      <div className={`flex-1 overflow-y-auto p-4 ${channel === 'whatsapp' ? 'bg-[#e5ddd5]' : 'bg-slate-50'}`}>
        {messages.map((msg) => (
            <div key={msg.id} className={`flex mb-4 flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`flex max-w-[80%] ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {msg.role === 'model' && channel !== 'whatsapp' && (
                        <div className="w-8 h-8 rounded-full bg-nixtio-purple/10 flex-shrink-0 mr-2 flex items-center justify-center text-xs font-bold text-nixtio-purple">AI</div>
                    )}
                    
                    <div className={`p-3 text-sm shadow-sm relative ${
                        msg.role === 'user' 
                        ? (channel === 'whatsapp' ? 'bg-[#dcf8c6] text-slate-900 rounded-lg' : 'bg-nixtio-purple text-white rounded-2xl rounded-tr-none')
                        : (channel === 'whatsapp' ? 'bg-white text-slate-900 rounded-lg' : 'bg-white border border-slate-200 rounded-2xl rounded-tl-none')
                    }`}>
                        {channel === 'email' && msg.role === 'model' && (
                            <div className="text-xs text-slate-400 mb-1">From: Support</div>
                        )}
                        {/* Render HTML content safely since we use a rich text editor */}
                        <div dangerouslySetInnerHTML={{ __html: msg.content }} />
                        
                        {/* Timestamps & Indicators */}
                        <div className={`text-[10px] mt-1 flex items-center gap-1 ${
                            msg.role === 'user' ? (channel === 'whatsapp' ? 'text-slate-500 justify-end' : 'text-white/70 justify-end') 
                            : 'text-slate-400 justify-start'
                        }`}>
                            <span>{formatTime(new Date(msg.timestamp))}</span>
                            {channel === 'whatsapp' && msg.role === 'user' && (
                                <CheckDoubleIcon className="w-3 h-3 text-blue-500" />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        ))}
        {isTyping && (
             <div className="flex mb-4 justify-start">
                 <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                 </div>
             </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-slate-200">
        {/* Toolbar */}
        <div className="flex gap-2 mb-2 text-slate-400">
            <button onClick={() => execCmd('bold')} className="hover:text-nixtio-purple" title="Bold"><BoldIcon className="w-4 h-4" /></button>
            <button onClick={() => execCmd('italic')} className="hover:text-nixtio-purple" title="Italic"><ItalicIcon className="w-4 h-4" /></button>
        </div>
        
        <div className="flex items-end gap-2">
            <div className="flex-1 bg-slate-100 rounded-xl p-3 relative">
                 <div 
                    ref={contentEditableRef}
                    contentEditable
                    className="outline-none text-sm max-h-32 overflow-y-auto min-h-[1.5rem]"
                    onInput={(e) => setInputText(e.currentTarget.innerText)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                        }
                    }}
                 ></div>
                 {!inputText && <span className="absolute top-3 left-3 text-slate-400 text-sm pointer-events-none">Type a message...</span>}
            </div>

            {/* Mic & Send */}
            <button 
                onClick={startVoiceInput} 
                className={`p-3 rounded-xl transition-colors ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                title="Voice Input"
            >
                <MicIcon className="w-5 h-5" />
            </button>
            <button 
                onClick={handleSend}
                className={`p-3 rounded-xl transition-colors ${channel === 'whatsapp' ? 'bg-[#25D366] text-white' : 'bg-nixtio-purple text-white hover:bg-nixtio-purpleLight'}`}
            >
                <SendIcon className="w-5 h-5" />
            </button>
        </div>
        <div className="text-center mt-2">
            <span className="text-[10px] text-slate-400">Powered by Nixtio AI • <button className="hover:text-nixtio-purple underline">Privacy</button></span>
        </div>
      </div>
    </div>
  );
};