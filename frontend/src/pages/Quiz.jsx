import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2, 
  ArrowRight, 
  RefreshCw, 
  FileText,
  MessageSquare
} from 'lucide-react';
import { api } from '../api';

export default function Quiz({ initialTopicId, topics = [], onQuizFinished, onOpenTutor }) {
  const [selectedTopicId, setSelectedTopicId] = useState(initialTopicId || topics[0]?.id || null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
    }
  }, [initialTopicId]);

  const loadQuizForTopic = async (topicId) => {
    if (!topicId) return;
    setLoadingQuestions(true);
    setEvalResult(null);
    setAnswers({});
    setError(null);

    try {
      const data = await api.generateQuiz(topicId);
      setQuestions(data);
    } catch (err) {
      setError(`Failed to generate diagnostic quiz: ${err.message}`);
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    if (selectedTopicId) {
      loadQuizForTopic(selectedTopicId);
    }
  }, [selectedTopicId]);

  const handleOptionSelect = (questionId, optionText) => {
    if (evalResult) return;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionText,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTopicId || submitting) return;

    const payload = Object.keys(answers).map((qId) => ({
      question_id: qId,
      student_answer: answers[qId],
    }));

    setSubmitting(true);
    setError(null);

    try {
      const result = await api.submitQuiz(selectedTopicId, payload);
      setEvalResult(result);
      if (onQuizFinished) onQuizFinished(result);
    } catch (err) {
      setError(`Failed to evaluate quiz: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTopic = topics.find((t) => t.id === Number(selectedTopicId));

  return (
    <div className="max-w-5xl lg:max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Quiz Controls Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <CheckSquare className="w-5 h-5 text-blue-600" />
              <h1 className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                Diagnostic Knowledge Quiz
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Every question is grounded in your uploaded lecture notes with source citations.
            </p>
          </div>

          <div className="flex items-center space-x-2 flex-shrink-0">
            <span className="text-xs text-gray-600 font-semibold whitespace-nowrap">Select Topic:</span>
            <select
              value={selectedTopicId || ''}
              onChange={(e) => setSelectedTopicId(Number(e.target.value))}
              className="bg-white text-gray-900 text-xs sm:text-sm rounded-lg px-3 py-2 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (Weight: {t.exam_weightage}x)
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedTopic && (
          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2 font-mono text-xs text-gray-500">
              <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700">Module: {selectedTopic.category}</span>
              <span>•</span>
              <span>Past Exam Questions: {selectedTopic.past_paper_frequency}</span>
            </div>
            <button
              onClick={() => loadQuizForTopic(selectedTopicId)}
              className="flex items-center space-x-1.5 text-blue-600 hover:text-blue-800 text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate Questions</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading */}
      {loadingQuestions && (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center space-y-3 shadow-2xs">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-blue-600" />
          <div className="text-sm font-semibold text-gray-800">Retrieving Grounded Notes from ChromaDB...</div>
          <div className="text-xs text-gray-500">Searching topic text vector and extracting source citations.</div>
        </div>
      )}

      {/* Evaluation Results Banner */}
      {evalResult && (
        <div
          className={`border rounded-xl p-6 shadow-xs space-y-4 ${
            evalResult.status === 'Strong'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : evalResult.status === 'Medium'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono font-bold text-lg shadow-2xs ${
                  evalResult.status === 'Strong'
                    ? 'bg-emerald-600 text-white'
                    : evalResult.status === 'Medium'
                    ? 'bg-amber-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {Math.round(evalResult.score_percentage)}%
              </div>
              <div>
                <div className="text-base font-bold text-gray-900">
                  Quiz Completed: {evalResult.status} Tier
                </div>
                <div className="text-xs text-gray-700 mt-0.5">
                  Answered {evalResult.correct_count} of {evalResult.total_questions} questions correctly.
                </div>
              </div>
            </div>

            <button
              onClick={() => onOpenTutor && onOpenTutor(selectedTopicId)}
              className="px-3.5 py-2 rounded-lg bg-white border border-gray-300 hover:border-gray-400 text-xs font-semibold text-gray-700 flex items-center space-x-1.5 transition-colors shadow-2xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>Ask Tutor to Clarify Gaps</span>
            </button>
          </div>

          <div className="p-3.5 bg-white rounded-lg border border-gray-200 text-xs space-y-1 shadow-2xs">
            <div className="font-bold text-gray-800 text-xs">
              Diagnostic Finding:
            </div>
            <p className="text-gray-700 leading-relaxed">{evalResult.diagnostic_reason}</p>
          </div>
        </div>
      )}

      {/* Questions Form */}
      {!loadingQuestions && questions.length > 0 && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {questions.map((q, idx) => {
            const isSubmitted = !!evalResult;
            const evalItem = evalResult?.evaluated_answers?.find(
              (ea) => ea.question_id === q.id
            );

            return (
              <div
                key={q.id}
                className="bg-white border border-gray-200 rounded-xl p-6 shadow-2xs space-y-4"
              >
                {/* Header & Citation */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-gray-500 uppercase">
                    Question {idx + 1} of {questions.length}
                  </span>
                  <span className="inline-flex items-center text-xs font-mono px-2.5 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-semibold">
                    <FileText className="w-3 h-3 mr-1 text-blue-600" />
                    {q.citation}
                  </span>
                </div>

                {/* Question */}
                <div className="text-base font-semibold text-gray-900 leading-relaxed">
                  {q.question}
                </div>

                {/* Excerpt */}
                {q.source_chunk && (
                  <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-700 italic">
                    <span className="not-italic font-bold text-gray-800 block text-xs mb-0.5">
                      Grounding Excerpt from {q.citation}:
                    </span>
                    "{q.source_chunk}"
                  </div>
                )}

                {/* Options */}
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = answers[q.id] === opt;
                    return (
                      <button
                        type="button"
                        key={optIdx}
                        disabled={isSubmitted}
                        onClick={() => handleOptionSelect(q.id, opt)}
                        className={`w-full text-left p-3.5 rounded-lg border text-xs sm:text-sm font-medium transition-all flex items-start space-x-3 ${
                          isSelected
                            ? 'bg-blue-50 border-blue-600 text-gray-900 ring-1 ring-blue-600 shadow-2xs'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono font-bold flex-shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600 border border-gray-200'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="leading-relaxed flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Post-submission feedback */}
                {isSubmitted && evalItem && (
                  <div className="mt-3 pt-3 border-t border-gray-200 space-y-2 text-xs">
                    <div className="flex items-center space-x-2 font-bold">
                      {evalItem.is_correct ? (
                        <span className="text-emerald-700 flex items-center">
                          <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> Correct
                        </span>
                      ) : (
                        <span className="text-rose-700 flex items-center">
                          <XCircle className="w-4 h-4 mr-1 text-rose-600" /> Incorrect
                        </span>
                      )}
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 text-gray-800 border border-gray-200">
                      <span className="font-bold text-gray-900 block text-xs mb-0.5">
                        Pedagogical Feedback:
                      </span>
                      {evalItem.explanation}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {!evalResult && (
            <div className="sticky bottom-4 bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-lg flex items-center justify-between z-30">
              <span className="text-xs sm:text-sm text-gray-600 font-medium">
                Answered: <strong className="text-gray-900">{Object.keys(answers).length}</strong> of {questions.length} questions
              </span>
              <button
                type="submit"
                disabled={Object.keys(answers).length === 0 || submitting}
                className="flex items-center space-x-2 px-6 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Grading Answers...</span>
                  </>
                ) : (
                  <>
                    <span>Submit & Diagnose Gaps</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
