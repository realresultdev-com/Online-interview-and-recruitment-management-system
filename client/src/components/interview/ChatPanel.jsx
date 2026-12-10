import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';

export default function ChatPanel({ socket, roomToken, currentUserId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
    };
    socket.on('chat:message', onMessage);
    return () => socket.off('chat:message', onMessage);
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit('chat:message', { roomToken, text: text.trim() });
    setText('');
  };

  return (
    <div className="card flex h-80 flex-col overflow-hidden">
      <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 text-sm font-semibold">
        Live Room Chat
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.length === 0 && (
          <p className="text-center text-xs text-slate-400 mt-10">
            No messages yet. Say hello to start the conversation.
          </p>
        )}
        {messages.map((m) => {
          const isMe = m.userId === currentUserId;
          return (
            <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
              <span className="text-[11px] text-slate-400 mb-0.5">
                {m.senderName} ({m.senderRole})
              </span>
              <div
                className={`max-w-[85%] rounded-lg px-3 py-1.5 text-sm ${
                  isMe
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form
        onSubmit={sendMessage}
        className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 p-2.5"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="input-field flex-1 py-1.5"
        />
        <button type="submit" className="btn-primary px-3 py-1.5" aria-label="Send message">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
