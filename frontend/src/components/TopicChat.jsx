import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Send, 
  BookOpen, 
  FileText, 
  Loader2, 
  MessageSquare
} from 'lucide-react';
import { api } from '../api';

export default function TopicChat({ isOpen, onClose, topics = [], initialTopicId = null }) {
  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId || (topics[0]?.id || null));
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello! I am your course study assistant. Ask me about any concept, derivation, or formula from your notes. I will strictly cite the exact filename and page number from your uploaded materials.",
      citations: [],
      grounded: true
    }
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
    }
  }, [initialTopicId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!query.trim() || loading) return;

    const userText = query.trim();
    setQuery('');
    setMessages((prev) => [...prev, { role: 'user', text: userText }]);
    setLoading(true);

    try {
      const res = await api.explainTopic(selectedTopicId, userText);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          citations: res.citations || [],
          grounded: res.grounded,
          retrievalCount: res.retrieval_count
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Error retrieving context: ${err.message}. Please check your uploaded materials.`,
          citations: [],
          grounded: false
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const selectedTopic = topics.find((t) => t.id === Number(selectedTopicId));

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/20 z-40 backdrop-blur-2xs transition-opacity" 
        onClick={onClose} 
      />
      <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[460px] lg:w-[480px] xl:w-[520px] bg-white border-l border-gray-200 shadow-2xl flex flex-col transition-all">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-gray-900 tracking-tight">
              Grounded Course Tutor
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200">
              Source-Grounded
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Focus Topic Selector */}
        <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center space-x-2">
          <BookOpen className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
          <span className="text-xs font-semibold text-gray-600 flex-shrink-0">Topic:</span>
          <select
            value={selectedTopicId || ''}
            onChange={(e) => setSelectedTopicId(Number(e.target.value))}
            className="w-full bg-white text-gray-900 text-xs rounded-md px-2.5 py-1 border border-gray-300 focus:outline-none focus:border-blue-500 font-medium"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} (Weight: {t.exam_weightage}x)
              </option>
            ))}
          </select>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                m.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 leading-relaxed text-xs ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-gray-100 text-gray-800 border border-gray-200 rounded-tl-none'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.text}</div>

                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-gray-200 space-y-1">
                    <div className="text-[10px] font-mono uppercase text-blue-700 font-bold">
                      Source Citations:
                    </div>
                    {m.citations.map((c, cIdx) => (
                      <div
                        key={cIdx}
                        className="bg-white rounded p-1.5 border border-gray-200 text-[11px]"
                      >
                        <div className="font-semibold text-blue-800 font-mono">
                          {c.filename}, Page {c.page}
                        </div>
                        {c.snippet && (
                          <div className="text-[10px] text-gray-600 font-mono mt-0.5 italic">
                            "{c.snippet}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[9px] text-gray-400 mt-0.5 px-1 font-mono">
                {m.role === 'user' ? 'You' : 'Assistant'}
              </span>
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-blue-600 text-xs p-3 bg-blue-50 rounded-lg border border-blue-200">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Searching ChromaDB vector store for verified excerpts...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        {selectedTopic && (
          <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 flex items-center space-x-1.5 overflow-x-auto text-[10px]">
            <span className="text-gray-500 font-medium flex-shrink-0">Try:</span>
            <button
              onClick={() => setQuery(`What is the core derivation for ${selectedTopic.name}?`)}
              className="px-2.5 py-1 rounded-md bg-white hover:bg-gray-100 text-gray-700 whitespace-nowrap border border-gray-200 font-medium"
            >
              Core derivation
            </button>
            <button
              onClick={() => setQuery(`What are the key formulas for ${selectedTopic.name}?`)}
              className="px-2.5 py-1 rounded-md bg-white hover:bg-gray-100 text-gray-700 whitespace-nowrap border border-gray-200 font-medium"
            >
              Key formulas
            </button>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSend} className="p-3 border-t border-gray-200 bg-white">
          <div className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Ask a question on ${selectedTopic?.name || 'notes'}...`}
              className="w-full bg-white text-gray-900 placeholder-gray-400 text-xs rounded-lg pl-3 pr-9 py-2 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!query.trim() || loading}
              className="absolute right-1.5 p-1 text-blue-600 hover:text-blue-800 disabled:text-gray-300 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
