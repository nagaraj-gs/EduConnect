import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, Plus, Sparkles, Download, RotateCw, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { postAI } from '../lib/ai';
import { getNoteSummaries, getStudyNotes, saveNoteSummaries, saveStudyNotes } from '../lib/studyData';
import { useAuth } from '../lib/auth';
import { toast } from 'react-hot-toast';
import type { Note, NoteSummary, Flashcard } from '../types';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

export function EduAssist() {
  const [activeTab, setActiveTab] = useState<'notes' | 'summaries' | 'flashcards' | 'recommender'>('notes');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingNote, setProcessingNote] = useState(false);
  const [noteSummaries, setNoteSummaries] = useState<NoteSummary[]>(getNoteSummaries);
  const [mockNotes, setMockNotes] = useState<Note[]>(getStudyNotes);
  const user = useAuth(state => state.user);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteTags, setNewNoteTags] = useState('');
  const [flashcardSubject, setFlashcardSubject] = useState('');
  const [flashcardNotes, setFlashcardNotes] = useState('');
  const [flashcardGenerating, setFlashcardGenerating] = useState(false);
  const [processingNoteId, setProcessingNoteId] = useState<string | null>(null);
  const [aiNotesInput, setAiNotesInput] = useState('');
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiSummaryRaw, setAiSummaryRaw] = useState('');
  const [aiPdfFile, setAiPdfFile] = useState<File | null>(null);
  const [recSubject, setRecSubject] = useState('Math');
  const [recLevel, setRecLevel] = useState('Beginner');
  const [recGoal, setRecGoal] = useState('');
  const [recLoading, setRecLoading] = useState(false);
  const [recResults, setRecResults] = useState<{ title: string; description?: string; resourceLink?: string; referenceLink?: string }[]>([]);

  useEffect(() => {
    try {
      saveStudyNotes(mockNotes);
    } catch (error) {
      console.error('Unable to save study notes:', error);
      toast.error('Unable to save notes in this browser.');
    }
  }, [mockNotes]);

  useEffect(() => {
    try {
      saveNoteSummaries(noteSummaries);
    } catch (error) {
      console.error('Unable to save note summaries:', error);
      toast.error('Unable to save summaries in this browser.');
    }
  }, [noteSummaries]);
  
  // Filter notes based on search term
  const filteredNotes = mockNotes.filter(note => note.userId === (user?.id ?? '1')).filter(
    note => 
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredSummaries = noteSummaries.filter(summary => {
    const note = mockNotes.find(item => item.id === summary.noteId);
    return !searchTerm ||
      summary.summary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      summary.keyPoints.some(point => point.toLowerCase().includes(searchTerm.toLowerCase())) ||
      note?.title.toLowerCase().includes(searchTerm.toLowerCase());
  });
  
  // Get flashcards from all summaries
  const flashcardsFromSummaries = noteSummaries
    .flatMap(summary => summary.flashcards || [])
    .filter(card =>
      !searchTerm ||
      card.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
      card.answer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      card.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  
  const fadeIn = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 }
  };
  
  const handleProcessNote = async (note: Note) => {
    setProcessingNote(true);
    setProcessingNoteId(note.id);
    setIsLoading(true);
    try {
      const [summaryResult, flashcardResult] = await Promise.all([
        postAI<{ summary: string; keyPoints: string[] }>('summarize-notes', { notes: note.content }),
        postAI<{ flashcards: Flashcard[] }>('generate-flashcards', {
          subject: note.tags[0],
          notes: note.content,
        }),
      ]);
      const newSummary: NoteSummary = {
        id: `summary-${Date.now()}`,
        noteId: note.id,
        summary: summaryResult.summary,
        keyPoints: summaryResult.keyPoints || [],
        createdAt: new Date(),
        flashcards: flashcardResult.flashcards,
      };

      setNoteSummaries(prev => [...prev.filter(summary => summary.noteId !== note.id), newSummary]);
      toast.success('Note processed successfully!');
    } catch (error) {
      console.error('Error processing note:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to process note.');
    } finally {
      setProcessingNote(false);
      setProcessingNoteId(null);
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      let text = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        try {
          GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await getDocument({ data: arrayBuffer }).promise;
          let pdfText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const strings = content.items.map(item => ('str' in item ? item.str : '')).join(' ');
            pdfText += strings + '\n';
          }
          text = pdfText;
        } catch (pdfError) {
          console.error('PDF text extraction failed:', pdfError);
          toast.error('Failed to extract text from PDF.');
          setIsLoading(false);
          return;
        }
      } else if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        text = await file.text();
      } else {
        toast.error('Unsupported file type. Please upload a .txt or .pdf file.');
        setIsLoading(false);
        return;
      }

      if (!text.trim()) {
        toast.error('No text could be extracted from the file.');
        setIsLoading(false);
        return;
      }

      // Create a new note
      const newNote: Note = {
        id: `note-${Date.now()}`,
        userId: user?.id ?? '1',
        title: file.name.replace(/\.[^/.]+$/, ''),
        content: text,
        tags: ['Uploaded'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setMockNotes(prev => [...prev, newNote]);
      await handleProcessNote(newNote);
      toast.success('File uploaded and processed successfully!');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to upload file.');
    } finally {
      setIsLoading(false);
      input.value = '';
    }
  };

  const handleCreateNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent.trim()) {
      toast.error('Title and content are required');
      return;
    }
    const tagsArray = newNoteTags.split(',').map(tag => tag.trim()).filter(Boolean);
    const newNote: Note = {
      id: `note-${Date.now()}`,
      userId: user?.id ?? '1',
      title: newNoteTitle,
      content: newNoteContent,
      tags: tagsArray.length ? tagsArray : ['General'],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setMockNotes(prev => [...prev, newNote]);
    setShowCreateModal(false);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNoteTags('');
    toast.success('Note created successfully!');
  };

  const downloadNote = (note: Note) => {
    const file = new Blob([`${note.title}\n\n${note.content}`], { type: 'text/plain' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${note.title.replace(/[^a-z0-9-_]+/gi, '-') || 'study-note'}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateFlashcards = async () => {
    if (!flashcardNotes.trim()) {
      toast.error('Please enter summarized notes.');
      return;
    }
    setFlashcardGenerating(true);
    try {
      const result = await postAI<{ flashcards: Flashcard[] }>('generate-flashcards', {
        subject: flashcardSubject,
        notes: flashcardNotes,
      });
      setNoteSummaries(prev => [...prev, {
        id: `flashcards-${Date.now()}`,
        noteId: `manual-flashcards-${Date.now()}`,
        summary: `Flashcards generated${flashcardSubject ? ` for ${flashcardSubject}` : ''}.`,
        keyPoints: [],
        flashcards: result.flashcards,
        createdAt: new Date(),
      }]);
      toast.success('Flashcards generated and saved!');
    } catch (error) {
      console.error('Flashcard generation failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate flashcards.');
    } finally {
      setFlashcardGenerating(false);
    }
  };

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAiPdfFile(file);
    setAiNotesInput('');
  };

  const handleNotesInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAiNotesInput(e.target.value);
    setAiPdfFile(null);
  };

  const extractTextFromPdf = async (file: File) => {
    const arrayBuffer = await file.arrayBuffer();
    GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
    const pdf = await getDocument({ data: arrayBuffer }).promise;
    let pdfText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map(item => ('str' in item ? item.str : '')).join(' ');
      pdfText += strings + '\n';
    }
    return pdfText.trim();
  };

  const handleGenerateSummaryByNotes = async () => {
    let textToSummarize = '';
    if (aiPdfFile) {
      setAiSummaryLoading(true);
      try {
        textToSummarize = await extractTextFromPdf(aiPdfFile);
        if (!textToSummarize) {
          toast.error('No text could be extracted from the PDF. Please use a text-based PDF.');
          setAiSummaryLoading(false);
          return;
        }
      } catch (error) {
        console.error('PDF text extraction failed:', error);
        toast.error('Failed to extract text from PDF.');
        setAiSummaryLoading(false);
        return;
      }
    } else if (aiNotesInput.trim()) {
      textToSummarize = aiNotesInput.trim();
    } else {
      toast.error('Please provide notes or upload a PDF.');
      return;
    }
    setAiSummaryLoading(true);
    try {
      const result = await postAI<{ summary: string; keyPoints: string[] }>('summarize-notes', {
        notes: textToSummarize,
      });
      setAiSummaryRaw(result.summary);
      const summaryId = `ai-summary-${Date.now()}`;
      setNoteSummaries(prev => [
        ...prev,
        {
          id: summaryId,
          noteId: summaryId,
          summary: result.summary,
          keyPoints: result.keyPoints || [],
          flashcards: [],
          createdAt: new Date()
        }
      ]);
      toast.success('Summary generated and saved!');
    } catch (error) {
      console.error('Summary generation failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate summary.');
    } finally {
      setAiSummaryLoading(false);
    }
  };

  const handleGetRecommendations = async () => {
    if (!recGoal.trim()) {
      toast.error('Please enter your learning goal.');
      return;
    }
    setRecLoading(true);
    setRecResults([]);
    try {
      const result = await postAI<{ resources: { title: string; description?: string; resourceLink?: string; referenceLink?: string }[] }>(
        'recommendations',
        { subject: recSubject, level: recLevel, goal: recGoal },
      );
      setRecResults(result.resources);
      toast.success('Recommendations generated!');
    } catch (error) {
      console.error('Recommendations failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to get recommendations.');
      setRecResults([]);
    } finally {
      setRecLoading(false);
    }
  };

  // Loading state component
  const LoadingState = () => (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-success-500"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">EduAssist</h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">AI-powered tools to summarize notes and generate study materials</p>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex -mb-px">
          <button
            onClick={() => setActiveTab('notes')}
            className={`py-4 px-1 mr-8 font-medium text-sm border-b-2 ${
              activeTab === 'notes'
                ? 'border-success-500 text-success-600 dark:text-success-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Your Notes
          </button>
          <button
            onClick={() => setActiveTab('summaries')}
            className={`py-4 px-1 mr-8 font-medium text-sm border-b-2 ${
              activeTab === 'summaries'
                ? 'border-success-500 text-success-600 dark:text-success-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            AI Summaries
          </button>
          <button
            onClick={() => setActiveTab('flashcards')}
            className={`py-4 px-1 mr-8 font-medium text-sm border-b-2 ${
              activeTab === 'flashcards'
                ? 'border-success-500 text-success-600 dark:text-success-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Flashcards
          </button>
          <button
            onClick={() => setActiveTab('recommender')}
            className={`py-4 px-1 mr-8 font-medium text-sm border-b-2 ${
              activeTab === 'recommender'
                ? 'border-success-500 text-success-600 dark:text-success-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Content Recommender
          </button>
        </nav>
      </div>
      
      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
          </div>

          <input
            ref={uploadInput}
            type="file"
            accept=".txt,.pdf,text/plain,application/pdf"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Input
            type="text"
            placeholder="Search notes, summaries, and flashcards..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      {isLoading ? (
        <LoadingState />
      ) : (
        <>
      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex flex-wrap justify-end gap-3 mb-5">
            <Button variant="outline" onClick={() => uploadInput.current?.click()}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Notes
            </Button>
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Note
            </Button>
          </div>
          {filteredNotes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredNotes.map((note) => (
                <motion.div
                  key={note.id}
                  {...fadeIn}
                >
                  <Card className="h-full flex flex-col">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <CardTitle>{note.title}</CardTitle>
                        <div className="flex space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0" 
                            onClick={() => handleProcessNote(note)}
                            disabled={processingNote}
                          >
                            {processingNoteId === note.id ? (
                              <RotateCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-success-500" />
                            )}
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => downloadNote(note)}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-grow">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-3">
                        {note.content}
                      </p>
                      
                      <div className="flex flex-wrap gap-2 mt-2">
                        {note.tags.map((tag) => (
                          <Badge key={tag} variant="success" size="sm">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                    <CardFooter className="border-t border-gray-200 dark:border-gray-700 pt-4">
                      <div className="flex items-center justify-between w-full">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Created: {new Date(note.createdAt).toLocaleDateString()}
                        </div>
                        
                        <Button variant="outline" size="sm" onClick={() => setSelectedNote(note)}>
                          <FileText className="h-4 w-4 mr-2" />
                          Open
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                <FileText className="h-8 w-8 text-gray-500 dark:text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No notes found</h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6">
                You don't have any notes yet. Upload a file or create a new note to get started.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Button variant="primary" onClick={() => uploadInput.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Files
                </Button>
                <Button variant="outline" onClick={() => setShowCreateModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Note
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}
      
          {/* AI Summaries Tab */}
      {activeTab === 'summaries' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="space-y-4 mb-6">
            {filteredSummaries.map(summary => (
              <Card key={summary.id}>
                <CardHeader>
                  <CardTitle>{mockNotes.find(note => note.id === summary.noteId)?.title || 'Generated Summary'}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{summary.summary}</p>
                  {summary.keyPoints.length > 0 && (
                    <ul className="list-disc pl-5 mt-3 space-y-1">
                      {summary.keyPoints.map((point, index) => <li key={`${summary.id}-${index}`}>{point}</li>)}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
            {filteredSummaries.length === 0 && (
              <p className="text-center text-gray-500 py-6">No summaries match your search yet.</p>
            )}
          </div>
          <div className="mb-6 flex flex-col md:flex-row gap-2 items-center">
            <textarea
              className="w-full md:w-1/2 rounded border border-gray-300 dark:border-gray-700 p-2 min-h-[60px] bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              value={aiNotesInput}
              onChange={handleNotesInput}
              placeholder="Paste your notes here to summarize..."
              disabled={!!aiPdfFile}
            />
            <input
              type="file"
              accept=".pdf"
              onChange={handlePdfUpload}
              className="w-full md:w-1/3"
              disabled={!!aiNotesInput}
            />
            <Button variant="primary" onClick={handleGenerateSummaryByNotes} disabled={aiSummaryLoading}>
              {aiSummaryLoading ? 'Summarizing...' : 'AI Summarize'}
                            </Button>
                          </div>
          {aiSummaryRaw && (
            <Card className="mb-6">
                      <CardContent>
                <h4 className="text-md font-semibold mb-2">AI Summary Output</h4>
                <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">{aiSummaryRaw}</pre>
                      </CardContent>
                    </Card>
          )}
        </motion.div>
      )}
      
      {/* Flashcards Tab */}
      {activeTab === 'flashcards' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mb-6 flex flex-col md:flex-row gap-2 items-center">
            <Input
              type="text"
              placeholder="Enter the subject/topic (optional)"
              value={flashcardSubject}
              onChange={e => setFlashcardSubject(e.target.value)}
              className="w-full md:w-1/3"
            />
            <textarea
              className="w-full md:w-1/2 rounded border border-gray-300 dark:border-gray-700 p-2 min-h-[60px] bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              value={flashcardNotes}
              onChange={e => setFlashcardNotes(e.target.value)}
              placeholder="Paste your summarized notes here..."
            />
            <Button variant="primary" onClick={handleGenerateFlashcards} disabled={flashcardGenerating}>
              {flashcardGenerating ? 'Generating...' : 'Generate Flashcards'}
              </Button>
          </div>
          {flashcardsFromSummaries.length > 0 && (
            <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {flashcardsFromSummaries.map((flashcard) => (
                <motion.div key={flashcard.id} {...fadeIn}>
                  <Card className="h-full">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Question</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{flashcard.question}</p>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Answer</h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{flashcard.answer}</p>
                      </div>
                        <div className="flex flex-wrap gap-2">
                          {(flashcard.tags || ['AI Generated']).map((tag: string) => (
                            <Badge key={tag} variant="success" size="sm">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
          {flashcardsFromSummaries.length === 0 && (
            <p className="text-center text-gray-500 py-6">No flashcards match your search yet.</p>
          )}
        </motion.div>
          )}
        </>
      )}

      {/* Content Recommender Tab */}
      {activeTab === 'recommender' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="mb-6">
            <CardContent>
              <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">🎯 AI Content Recommender</h2>
              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="flex flex-col gap-2 w-full md:w-1/4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Subject</label>
                  <select
                    className="rounded border border-gray-300 dark:border-gray-700 p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={recSubject}
                    onChange={e => setRecSubject(e.target.value)}
                  >
                    <option>Math</option>
                    <option>Science</option>
                    <option>History</option>
                    <option>Literature</option>
                    <option>Programming</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2 w-full md:w-1/4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Performance Level</label>
                  <select
                    className="rounded border border-gray-300 dark:border-gray-700 p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={recLevel}
                    onChange={e => setRecLevel(e.target.value)}
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2 w-full md:w-1/2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Learning Goal</label>
                  <input
                    className="rounded border border-gray-300 dark:border-gray-700 p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    type="text"
                    value={recGoal}
                    onChange={e => setRecGoal(e.target.value)}
                    placeholder="What's your learning goal?"
                  />
                </div>
              </div>
              <Button variant="primary" onClick={handleGetRecommendations} disabled={recLoading}>
                {recLoading ? 'Finding resources...' : 'Get Recommendations'}
              </Button>
              {recResults.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-md font-semibold mb-2">📚 Recommended Content</h4>
                  <div className="space-y-4">
                    {recResults.map((res, idx) => (
                      <div key={idx} className="p-4 border rounded bg-gray-50 dark:bg-gray-800">
                        <div className="font-medium text-gray-900 dark:text-white mb-1">{res.title}</div>
                        {res.description && (
                          <div className="text-gray-700 dark:text-gray-300 mb-2 text-sm">{res.description}</div>
                        )}
                        {res.resourceLink && (
                          <div>
                            <a href={res.resourceLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 underline mr-2">Resource Link</a>
                          </div>
                        )}
                        {res.referenceLink && (
                          <div>
                            <a href={res.referenceLink} target="_blank" rel="noopener noreferrer" className="text-green-600 dark:text-green-400 underline">Reference Link</a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
            </div>
          )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Create Note Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg p-8 w-full max-w-md relative">
            <button
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              onClick={() => setShowCreateModal(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Create New Note</h2>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Title</label>
              <Input
                type="text"
                value={newNoteTitle}
                onChange={e => setNewNoteTitle(e.target.value)}
                placeholder="Enter note title"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Content</label>
              <textarea
                className="w-full rounded border border-gray-300 dark:border-gray-700 p-2 min-h-[100px] bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                value={newNoteContent}
                onChange={e => setNewNoteContent(e.target.value)}
                placeholder="Enter note content"
              />
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">Tags (comma separated)</label>
              <Input
                type="text"
                value={newNoteTags}
                onChange={e => setNewNoteTags(e.target.value)}
                placeholder="e.g. Math, Physics"
              />
              </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleCreateNote}>
                Create
              </Button>
            </div>
          </div>
        </div>
      )}

      {selectedNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-lg bg-white dark:bg-gray-900 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{selectedNote.title}</h2>
              <Button variant="ghost" size="sm" onClick={() => setSelectedNote(null)} aria-label="Close note">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <p className="whitespace-pre-wrap max-h-[60vh] overflow-y-auto text-gray-700 dark:text-gray-300">
              {selectedNote.content}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              {selectedNote.tags.map(tag => <Badge key={tag} variant="success" size="sm">{tag}</Badge>)}
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => downloadNote(selectedNote)}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button variant="primary" onClick={() => {
                const note = selectedNote;
                setSelectedNote(null);
                void handleProcessNote(note);
              }}>
                <Sparkles className="h-4 w-4 mr-2" />
                Summarize
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}