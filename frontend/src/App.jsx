import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import TopicChat from './components/TopicChat';
import Login from './pages/Login';
import GapReport from './pages/GapReport';
import Quiz from './pages/Quiz';
import RevisionPlan from './pages/RevisionPlan';
import Upload from './pages/Upload';
import Dashboard from './pages/Dashboard';
import { api, getSavedUser, removeAuthToken } from './api';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('gap-report');
  const [topics, setTopics] = useState([]);
  const [selectedTopicForQuiz, setSelectedTopicForQuiz] = useState(null);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorInitialTopicId, setTutorInitialTopicId] = useState(null);

  useEffect(() => {
    const saved = getSavedUser();
    if (saved) {
      setUser(saved);
      fetchTopics();
    } else {
      api.getMe()
        .then((u) => {
          setUser(u);
          fetchTopics();
        })
        .catch(() => {
          setUser(null);
        });
    }
  }, []);

  const fetchTopics = async () => {
    try {
      const data = await api.getTopics();
      setTopics(data);
    } catch (e) {
      console.error('Failed to load topics:', e);
    }
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    fetchTopics();
    setActiveTab('gap-report');
  };

  const handleLogout = () => {
    removeAuthToken();
    setUser(null);
  };

  const handleStartQuizOnTopic = (topicId) => {
    setSelectedTopicForQuiz(topicId);
    setActiveTab('quiz');
  };

  const handleOpenTutorForTopic = (topicId) => {
    setTutorInitialTopicId(topicId);
    setTutorOpen(true);
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        onOpenChat={() => {
          setTutorInitialTopicId(topics[0]?.id || null);
          setTutorOpen(true);
        }}
      />

      {/* Main Page Content */}
      <main className="flex-1 pb-10">
        {activeTab === 'gap-report' && (
          <GapReport
            onSelectTopicForQuiz={handleStartQuizOnTopic}
            onOpenTutor={handleOpenTutorForTopic}
            onGoToPlan={() => setActiveTab('revision-plan')}
          />
        )}

        {activeTab === 'quiz' && (
          <Quiz
            initialTopicId={selectedTopicForQuiz}
            topics={topics}
            onQuizFinished={() => {
              fetchTopics();
            }}
            onOpenTutor={handleOpenTutorForTopic}
          />
        )}

        {activeTab === 'revision-plan' && (
          <RevisionPlan
            onOpenTutor={handleOpenTutorForTopic}
            onSelectTopicForQuiz={handleStartQuizOnTopic}
          />
        )}

        {activeTab === 'upload' && (
          <Upload
            onRefreshTopics={fetchTopics}
          />
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            onSelectTopicForQuiz={handleStartQuizOnTopic}
            onOpenTutor={handleOpenTutorForTopic}
          />
        )}
      </main>

      {/* Grounded Tutor Assistant Drawer */}
      <TopicChat
        isOpen={tutorOpen}
        onClose={() => setTutorOpen(false)}
        topics={topics}
        initialTopicId={tutorInitialTopicId}
      />

      {/* Clean Academic Footer */}
      <footer className="border-t border-gray-200 bg-white py-4 text-gray-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>GapFinder • Diagnostic Exam Revision Assistant</span>
          <span className="font-mono text-[11px] text-gray-400">Strict RAG Architecture • Deterministic ChromaDB Retrieval</span>
        </div>
      </footer>
    </div>
  );
}
