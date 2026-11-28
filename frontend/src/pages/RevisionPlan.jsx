import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  RotateCcw, 
  ArrowRight, 
  Loader2,
  Check,
  BookOpen,
  Info
} from 'lucide-react';
import { api } from '../api';

export default function RevisionPlan({ onOpenTutor, onSelectTopicForQuiz }) {
  const [planData, setPlanData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [days, setDays] = useState(5);
  const [hours, setHours] = useState(2.5);
  const [completedSessions, setCompletedSessions] = useState({});

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const data = await api.getRevisionPlan();
      setPlanData(data);
      setDays(data.days_remaining || 5);
      setHours(data.hours_per_day || 2.5);
    } catch (err) {
      console.error('Failed to load revision plan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlan();
  }, []);

  const handleRegenerate = async (e) => {
    e?.preventDefault();
    setRegenerating(true);
    try {
      const updated = await api.generateRevisionPlan(Number(days), Number(hours));
      setPlanData(updated);
    } catch (err) {
      console.error('Failed to regenerate plan:', err);
    } finally {
      setRegenerating(false);
    }
  };

  const toggleSessionComplete = (sessionId) => {
    setCompletedSessions((prev) => ({
      ...prev,
      [sessionId]: !prev[sessionId],
    }));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
            <span>Adaptive Schedule</span>
            <span className="text-gray-300">•</span>
            <span className="text-gray-500 font-mono">Dynamic Timetable</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mt-1">
            Personalized Revision Schedule
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-2xl leading-relaxed">
            Sorts topics by priority formula: <code className="text-blue-700 bg-blue-50 px-1 py-0.5 rounded font-mono text-xs">Priority = (1 - Accuracy) * (1 + Exam_Weightage * 0.25)</code>. Mastered topics are automatically trimmed as you improve on retakes.
          </p>
        </div>

        {/* Time Budget Input Form */}
        <form
          onSubmit={handleRegenerate}
          className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-wrap sm:flex-nowrap items-end gap-3 flex-shrink-0"
        >
          <div>
            <label className="block text-xs text-gray-600 font-semibold mb-1">Days Left</label>
            <input
              type="number"
              min="1"
              max="60"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-20 bg-white text-gray-900 rounded-md px-3 py-2 text-xs sm:text-sm border border-gray-300 font-mono text-center font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 font-semibold mb-1">Hours / Day</label>
            <input
              type="number"
              min="0.5"
              max="12"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-20 bg-white text-gray-900 rounded-md px-3 py-2 text-xs sm:text-sm border border-gray-300 font-mono text-center font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={regenerating}
            className="flex items-center space-x-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm font-semibold text-white transition-colors shadow-2xs h-[38px] whitespace-nowrap"
          >
            {regenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>Recalibrate</span>
          </button>
        </form>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-gray-500 space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <p className="text-xs font-medium">Constructing timetable from gap analysis...</p>
        </div>
      ) : planData ? (
        <div className="space-y-6">
          {/* Engine Note Callout */}
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-center space-x-2.5 shadow-2xs">
            <Info className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span>{planData.adaptive_notes}</span>
          </div>

          {/* Days Grid */}
          <div className="space-y-4">
            {planData.plan.map((day) => (
              <div
                key={day.day_number}
                className="bg-white border border-gray-200 rounded-xl p-5 shadow-2xs space-y-4"
              >
                {/* Day Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 gap-2">
                  <div className="flex items-center space-x-2.5">
                    <span className="px-2.5 py-1 rounded-md bg-blue-600 text-white font-bold font-mono text-xs">
                      {day.date_label}
                    </span>
                    <h2 className="text-sm font-bold text-gray-900">
                      {day.focus_theme}
                    </h2>
                  </div>
                  <div className="text-xs font-mono text-gray-500 flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1 text-gray-400" />
                    <span>Allocated: {day.total_minutes} mins ({(day.total_minutes / 60).toFixed(1)} hrs)</span>
                  </div>
                </div>

                {/* Sessions */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {day.sessions.map((session, sIdx) => {
                    const sessionId = `d${day.day_number}_s${sIdx}`;
                    const isDone = !!completedSessions[sessionId];

                    return (
                      <div
                        key={sIdx}
                        className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                          isDone
                            ? 'bg-emerald-50/40 border-emerald-200 opacity-75'
                            : 'bg-gray-50/70 border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-blue-700 font-bold border border-gray-200">
                              Session {sIdx + 1} • {session.allocated_minutes}m
                            </span>
                            <button
                              onClick={() => toggleSessionComplete(sessionId)}
                              className={`p-1 rounded-md border transition-colors ${
                                isDone
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-gray-400 border-gray-300 hover:text-gray-700'
                              }`}
                              title={isDone ? 'Mark as incomplete' : 'Mark as done'}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <h3 className={`text-xs font-bold ${isDone ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {session.topic_name}
                          </h3>

                          <div className="text-[11px] text-blue-700 font-semibold">
                            Focus: {session.subtopic_focus}
                          </div>

                          <p className="text-[11px] text-gray-600 leading-relaxed">
                            {session.recommended_action}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-gray-200 flex items-center justify-between text-xs">
                          <button
                            onClick={() => onOpenTutor && onOpenTutor(session.topic_id)}
                            className="text-gray-600 hover:text-blue-600 text-[11px] font-medium"
                          >
                            Explain
                          </button>
                          <button
                            onClick={() => onSelectTopicForQuiz && onSelectTopicForQuiz(session.topic_id)}
                            className="text-blue-600 hover:text-blue-800 font-semibold text-[11px] flex items-center"
                          >
                            <span>Take Quiz</span>
                            <ArrowRight className="w-2.5 h-2.5 ml-1" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
