import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Clock, 
  RotateCcw, 
  CheckCircle2, 
  ArrowRight, 
  Loader2,
  FileText,
  Award
} from 'lucide-react';
import { api } from '../api';

export default function Dashboard({ onSelectTopicForQuiz, onOpenTutor }) {
  const [progressData, setProgressData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const data = await api.getProgress();
      setProgressData(data);
    } catch (err) {
      console.error('Failed to load progress dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
          <span>Student Analytics</span>
          <span className="text-gray-300">•</span>
          <span className="text-gray-500 font-mono">Attempt Progression</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mt-1">
          Attempt-over-Attempt Progress Dashboard
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          Tracks score improvements across quiz retakes to measure tangible revision growth.
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-gray-500 space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <p className="text-xs font-medium">Loading historical test progression...</p>
        </div>
      ) : progressData ? (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-2xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <RotateCcw className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-gray-900">
                  {progressData.total_attempts}
                </div>
                <div className="text-xs text-gray-600 font-medium">Diagnostic Quizzes Completed</div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-2xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-emerald-700">
                  {progressData.topic_progression.filter((p) => p.improvement > 0).length} Topics
                </div>
                <div className="text-xs text-gray-600 font-medium">Demonstrated Score Improvement</div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-2xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-gray-900">
                  {progressData.topic_progression.filter((p) => p.latest_score >= 80).length} of {progressData.topic_progression.length}
                </div>
                <div className="text-xs text-gray-600 font-medium">Topics in Mastered Green Tier</div>
              </div>
            </div>
          </div>

          {/* Topic Progression Cards */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900">
              Topic Mastery Trajectory (Initial vs Latest Score)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {progressData.topic_progression.map((prog) => (
                <div
                  key={prog.topic_id}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-gray-900 truncate max-w-[200px]">
                      {prog.topic_name}
                    </h3>
                    <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-white border border-gray-200 text-gray-600">
                      {prog.total_attempts} attempt{prog.total_attempts > 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Score progression visual */}
                  <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-gray-200 text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase block font-sans">Initial</span>
                      <span className="text-gray-800 font-bold">{Math.round(prog.initial_score)}%</span>
                    </div>

                    <ArrowRight className="w-3.5 h-3.5 text-gray-400" />

                    <div>
                      <span className="text-[10px] text-gray-500 uppercase block font-sans">Latest</span>
                      <span className={`font-bold ${prog.latest_score >= 80 ? 'text-emerald-700' : prog.latest_score >= 50 ? 'text-amber-700' : 'text-rose-700'}`}>
                        {Math.round(prog.latest_score)}%
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-gray-500 uppercase block font-sans">Growth</span>
                      <span className={`font-bold ${prog.improvement > 0 ? 'text-emerald-700' : prog.improvement < 0 ? 'text-rose-700' : 'text-gray-500'}`}>
                        {prog.improvement > 0 ? `+${prog.improvement}%` : `${prog.improvement}%`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      onClick={() => onOpenTutor && onOpenTutor(prog.topic_id)}
                      className="text-gray-600 hover:text-blue-600 font-medium text-[11px]"
                    >
                      Ask Tutor
                    </button>
                    <button
                      onClick={() => onSelectTopicForQuiz && onSelectTopicForQuiz(prog.topic_id)}
                      className="text-blue-600 hover:text-blue-800 font-semibold text-[11px]"
                    >
                      Retake Quiz →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Historical Attempts Table */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900">
              Chronological Test History
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-semibold text-[11px] uppercase">
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Topic</th>
                    <th className="py-3 px-3">Attempt</th>
                    <th className="py-3 px-3">Score</th>
                    <th className="py-3 px-3">Accuracy</th>
                    <th className="py-3 px-3">Diagnostic Finding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {progressData.history.map((att) => (
                    <tr key={att.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3 px-3 text-gray-500 font-mono text-[11px] whitespace-nowrap">
                        {att.completed_at}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-900 whitespace-nowrap">
                        {att.topic_name}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-gray-500">#{att.attempt_number}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded ${
                            att.score_percentage >= 80
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : att.score_percentage >= 50
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {Math.round(att.score_percentage)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-gray-600">
                        {att.correct_count}/{att.total_questions}
                      </td>
                      <td className="py-3 px-3 text-gray-600 max-w-md lg:max-w-xl xl:max-w-2xl text-xs">
                        {att.diagnostic_reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
