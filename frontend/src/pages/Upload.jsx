import React, { useState, useEffect } from 'react';
import { 
  Upload as UploadIcon, 
  FileText, 
  FolderOpen, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Info,
  RefreshCw
} from 'lucide-react';
import { api } from '../api';

export default function Upload({ onRefreshTopics }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState('notes');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadMessage, setUploadMessage] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setUploadMessage(null);
      setUploadError(null);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('doc_type', docType);

    setUploading(true);
    setUploadMessage(null);
    setUploadError(null);

    try {
      const res = await api.uploadDocument(formData);
      setUploadMessage(`Success: ${res.message} (${res.total_pages} pages, ${res.chunk_count} chunks indexed into ChromaDB)`);
      setSelectedFile(null);
      const fileInput = document.getElementById('file-upload-input');
      if (fileInput) fileInput.value = '';
      await fetchDocs();
      if (onRefreshTopics) onRefreshTopics();
    } catch (err) {
      setUploadError(err.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const getDocTypeBadge = (type) => {
    switch (type) {
      case 'syllabus':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            Syllabus
          </span>
        );
      case 'past_paper':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Past Exam Paper
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Study Material
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 uppercase tracking-wider">
          <span>Ingestion Pipeline</span>
          <span className="text-gray-300">•</span>
          <span className="text-gray-500 font-mono">ChromaDB Vector Store</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight mt-1">
          Course Materials & Document Parsing
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          Upload PDF or text files. The parser splits text into ~600 character chunks with page metadata for citation verification.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Form */}
        <div className="lg:col-span-1 bg-white border border-gray-200 rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-gray-900">
            Upload Document
          </h2>

          {uploadMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span>{uploadMessage}</span>
            </div>
          )}

          {uploadError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
              <span>{uploadError}</span>
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wider">
                Document Classification
              </label>
              <div className="space-y-2">
                {[
                  { id: 'notes', label: 'Study Material / Textbook', desc: 'Used for grounded quiz generation and citations' },
                  { id: 'syllabus', label: 'Course Syllabus', desc: 'Used to build hierarchical topic and subtopic map' },
                  { id: 'past_paper', label: 'Past Exam Papers', desc: 'Used to map question frequency and exam weightage' },
                ].map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-start p-2.5 rounded-lg border cursor-pointer text-xs transition-colors ${
                      docType === item.id
                        ? 'bg-blue-50 border-blue-600 text-gray-900 ring-1 ring-blue-600'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="doc_type"
                      value={item.id}
                      checked={docType === item.id}
                      onChange={(e) => setDocType(e.target.value)}
                      className="mt-0.5 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="ml-2">
                      <div className="font-semibold text-gray-900">{item.label}</div>
                      <div className="text-[11px] text-gray-500">{item.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wider">
                Select File (PDF or TXT)
              </label>
              <div className="border-2 border-dashed border-gray-300 hover:border-blue-500 rounded-lg p-4 text-center bg-gray-50 transition-colors">
                <input
                  id="file-upload-input"
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="file-upload-input" className="cursor-pointer block">
                  <FileText className="w-8 h-8 mx-auto text-gray-400 mb-1.5" />
                  <span className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                    {selectedFile ? selectedFile.name : 'Click to select a file'}
                  </span>
                  <div className="text-[11px] text-gray-500 mt-0.5">Parsed page-by-page via PyMuPDF</div>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-2xs"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing & Indexing...</span>
                </>
              ) : (
                <>
                  <UploadIcon className="w-3.5 h-3.5" />
                  <span>Ingest & Index Material</span>
                </>
              )}
            </button>
          </form>

          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 space-y-1">
            <div className="flex items-center text-gray-800 font-semibold text-xs">
              <Info className="w-3.5 h-3.5 mr-1 text-blue-600" />
              Document Citation Pipeline
            </div>
            <p className="text-[11px] leading-relaxed">
              Every text chunk is tagged with its source file and page number so quizzes and tutor answers can cite verified sources.
            </p>
          </div>
        </div>

        {/* Documents Table */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Indexed Documents in ChromaDB
              </h2>
              <div className="text-xs text-gray-500">Total documents: {documents.length}</div>
            </div>
            <button
              onClick={fetchDocs}
              className="flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-800 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          {loading ? (
            <div className="py-16 flex justify-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            </div>
          ) : documents.length === 0 ? (
            <div className="py-16 text-center text-gray-500 text-xs">
              No documents indexed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-semibold text-[11px] uppercase">
                    <th className="py-3 px-3">File Name</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Pages</th>
                    <th className="py-3 px-3">Chunks</th>
                    <th className="py-3 px-3">Upload Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 px-3 font-semibold text-gray-900 flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <span className="truncate max-w-[180px] sm:max-w-xs xl:max-w-md">{doc.filename}</span>
                      </td>
                      <td className="py-3 px-3">{getDocTypeBadge(doc.doc_type)}</td>
                      <td className="py-3 px-3 font-mono font-medium">{doc.total_pages}</td>
                      <td className="py-3 px-3 font-mono font-medium text-blue-700">{doc.chunk_count}</td>
                      <td className="py-3 px-3 text-gray-500 font-mono text-[11px]">
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
