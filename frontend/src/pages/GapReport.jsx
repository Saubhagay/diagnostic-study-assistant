import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  RefreshCw, 
  FileText, 
  HelpCircle, 
  Loader2, 
  BookOpen,
  Filter,
  Layers,
  ChevronRight,
  TrendingDown
} from 'lucide-react';
import { api } from '../api';

export default function GapReport({ onSelectTopicForQuiz, onOpenTutor, onGoToPlan }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchGapReport = async () => {
    setLoading(true);
    try {
      const data = await api.getGapReport();
      setReport(data);
    } catch (err) {
      console.error('Failed to load gap report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGapReport();
  }, []);

  const filteredTopics = (report?.topics || []).filter((t) => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Weak':
        return (
          <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5" />
            Critical Gap (&lt;50%)
          </span>
        );
      case 'Medium':
        return (
          <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5" />
            Moderate Gap (50–79%)
          </span>
        );
      case 'Strong':
        return (
          <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
            Mastered (80%+)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
            Unattempted
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
            <span>Core Diagnosis</span>
            <span className="text-gray-300">•</span>
            <span className="text-gray-500 font-mono">PHYS 201 Board Exam</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mt-1">
            Knowledge Gap Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-3xl leading-relaxed">
            Sorts course topics into Weak, Medium, and Strong tiers based on diagnostic test accuracy and question frequency in past exam papers.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 flex-shrink-0">
          <button
            onClick={fetchGapReport}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={onGoToPlan}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-xs"
          >
            <span>View Revision Timetable</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-gray-500 space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <p className="text-xs font-medium">Aggregating quiz accuracy and exam weightages...</p>
        </div>
      ) : report ? (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {/* Overall Readiness */}
            <div className="col-span-2 sm:col-span-1 bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
              <span className="text-xs font-medium text-gray-500">Exam Readiness</span>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-bold font-mono text-gray-900">
                  {Math.round(report.overall_readiness_pct)}%
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(report.overall_readiness_pct, 100)}%` }}
                  />
                </div>
              </div>
              <span className="text-[11px] text-gray-500">Average of attempted tests</span>
            </div>

            {/* Weak */}
            <div className="bg-white border border-rose-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
              <span className="text-xs font-semibold text-rose-700 flex items-center">
                <span className="w-2 h-2 rounded-full bg-rose-500 mr-1.5" />
                Weak (&lt;50%)
              </span>
              <div className="my-2 text-2xl sm:text-3xl font-bold font-mono text-rose-700">
                {report.weak_count}
              </div>
              <span className="text-[11px] text-rose-600/80 font-medium">Needs urgent work</span>
            </div>

            {/* Medium */}
            <div className="bg-white border border-amber-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
              <span className="text-xs font-semibold text-amber-700 flex items-center">
                <span className="w-2 h-2 rounded-full bg-amber-500 mr-1.5" />
                Medium (50–79%)
              </span>
              <div className="my-2 text-2xl sm:text-3xl font-bold font-mono text-amber-700">
                {report.medium_count}
              </div>
              <span className="text-[11px] text-amber-600/80 font-medium">Formulas & drills</span>
            </div>

            {/* Strong */}
            <div className="bg-white border border-emerald-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
              <span className="text-xs font-semibold text-emerald-700 flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
                Strong (80%+)
              </span>
              <div className="my-2 text-2xl sm:text-3xl font-bold font-mono text-emerald-700">
                {report.strong_count}
              </div>
              <span className="text-[11px] text-emerald-600/80 font-medium">Mastered concepts</span>
            </div>

            {/* Total Topics */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
              <span className="text-xs font-medium text-gray-500">Total Topics</span>
              <div className="my-2 text-2xl sm:text-3xl font-bold font-mono text-gray-800">
                {report.total_topics}
              </div>
              <span className="text-[11px] text-gray-500">{report.unattempted_count} unattempted</span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3 text-xs">
            <span className="text-gray-500 font-medium mr-1.5 flex items-center">
              <Filter className="w-3.5 h-3.5 mr-1" /> Filter:
            </span>
            {[
              { id: 'all', label: `All Topics (${report.topics.length})` },
              { id: 'Weak', label: `Weak Topics (${report.weak_count})` },
              { id: 'Medium', label: `Medium (${report.medium_count})` },
              { id: 'Strong', label: `Strong (${report.strong_count})` },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  filter === f.id
                    ? 'bg-blue-600 text-white font-semibold shadow-2xs'
                    : 'text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Topics Detailed Cards */}
          <div className="space-y-4">
            {filteredTopics.map((topic, idx) => (
              <div
                key={topic.id}
                className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-2xs hover:border-gray-300 transition-all space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  {/* Topic Metadata & Title */}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold border border-gray-200">
                        Priority Rank #{idx + 1} • Score: {topic.priority_score}
                      </span>
                      {getStatusBadge(topic.status)}
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        Exam Weightage: {topic.exam_weightage}x
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                        Past Exam Frequency: {topic.past_paper_frequency} Questions
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight">
                      {topic.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-gray-600">
                      Module: <span className="font-semibold text-gray-700">{topic.category}</span> • {topic.description}
                    </p>

                    {/* Subtopics */}
                    {topic.subtopics && topic.subtopics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {topic.subtopics.map((st, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[11px] px-2 py-0.5 rounded bg-gray-50 text-gray-600 border border-gray-200 font-mono"
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Accuracy & Action Buttons */}
                  <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-gray-100 lg:min-w-[210px] flex-shrink-0">
                    <div className="text-left lg:text-right">
                      <div className="text-[11px] uppercase font-semibold text-gray-500">
                        Quiz Accuracy
                      </div>
                      <div className="text-xl sm:text-2xl font-mono font-bold text-gray-900">
                        {topic.accuracy_pct !== null ? `${Math.round(topic.accuracy_pct)}%` : '—'}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {topic.attempts_count > 0 ? `${topic.attempts_count} quiz attempt(s)` : 'No attempts yet'}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onOpenTutor && onOpenTutor(topic.id)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-300 text-xs font-semibold text-gray-700 transition-colors shadow-2xs whitespace-nowrap"
                      >
                        Explain Topic
                      </button>
                      <button
                        onClick={() => onSelectTopicForQuiz && onSelectTopicForQuiz(topic.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-xs whitespace-nowrap ${
                          topic.status === 'Weak'
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {topic.attempts_count > 0 ? 'Retake Quiz' : 'Start Diagnostic'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Diagnostic Reason Box */}
                <div className="p-4 rounded-lg bg-slate-50 border-l-4 border-blue-600 border border-gray-200 text-xs leading-relaxed">
                  <div className="font-semibold text-gray-900 text-xs mb-0.5">
                    Diagnostic Analysis & Knowledge Gap:
                  </div>
                  <p className="text-gray-700 text-xs sm:text-sm">
                    {topic.diagnostic_reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
