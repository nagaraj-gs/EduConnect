import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, Plus, Sparkles, Download, Copy, RefreshCw, BookOpen, RotateCw, Check, X } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Notifications } from '../components/ui/Notifications';
import { mockNotes as initialMockNotes, mockNoteSummaries as initialMockNoteSummaries, mockFlashcards } from '../data/mockData';
import { toast } from 'react-hot-toast';
import type { Note, NoteSummary, Flashcard } from '../types';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
// import { GoogleGenerativeAI } from '@google/generative-ai';

export function EduAssist() {
  const [activeTab, setActiveTab] = useState<'notes' | 'summaries' | 'flashcards' | 'recommender'>('notes');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingNote, setProcessingNote] = useState(false);
  const [copiedFlashcard, setCopiedFlashcard] = useState<string | null>(null);
  const [noteSummaries, setNoteSummaries] = useState<NoteSummary[]>(initialMockNoteSummaries);
  const [mockNotes, setMockNotes] = useState<Note[]>(initialMockNotes);
  const [isLoading, setIsLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteTags, setNewNoteTags] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [flashcardSubject, setFlashcardSubject] = useState('');
  const [flashcardNotes, setFlashcardNotes] = useState('');
  const [flashcardGenerating, setFlashcardGenerating] = useState(false);
  const [generatedFlashcards, setGeneratedFlashcards] = useState<Flashcard[]>([]);
  const [rawFlashcards, setRawFlashcards] = useState('');
  const [aiNotesInput, setAiNotesInput] = useState('');
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);
  const [aiSummaryRaw, setAiSummaryRaw] = useState('');
  const [aiPdfFile, setAiPdfFile] = useState<File | null>(null);
  const [recSubject, setRecSubject] = useState('Math');
  const [recLevel, setRecLevel] = useState('Beginner');
  const [recGoal, setRecGoal] = useState('');
  const [recLoading, setRecLoading] = useState(false);
  const [recResults, setRecResults] = useState<{ title: string; description?: string; resourceLink?: string; referenceLink?: string }[]>([]);
  
  // Filter notes based on search term
  const filteredNotes = mockNotes.filter(
    note => 
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );
  
  // Get flashcards from all summaries
  const flashcardsFromSummaries = noteSummaries.flatMap(summary => summary.flashcards || []);
  
  const fadeIn = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 }
  };
  
  const handleProcessNote = async (noteId: string) => {
    setProcessingNote(true);
    setIsLoading(true);
    try {
      const note = mockNotes.find(n => n.id === noteId);
      if (!note) return;

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create mock summary with flashcards
      const newSummary: NoteSummary = {
        id: `summary-${Date.now()}`,
        noteId,
        summary: `This is a summary of ${note.title}. It contains the key concepts and main points from the original note.`,
        keyPoints: [
          'Key point 1 from the note',
          'Key point 2 from the note',
          'Key point 3 from the note',
          'Key point 4 from the note'
        ],
        createdAt: new Date(),
        flashcards: [
          {
            id: `flashcard-${Date.now()}-1`,
            question: 'What is the main topic of this note?',
            answer: note.title,
            tags: ['AI Generated', 'Basic']
          },
          {
            id: `flashcard-${Date.now()}-2`,
            question: 'What are the key points covered?',
            answer: 'The note covers multiple key points including concepts and examples.',
            tags: ['AI Generated', 'Overview']
          },
          {
            id: `flashcard-${Date.now()}-3`,
            question: 'How can this information be applied?',
            answer: 'This information can be applied in various contexts and situations.',
            tags: ['AI Generated', 'Application']
          }
        ]
      };

      // Add the new summary to the list
      setNoteSummaries(prev => [...prev, newSummary]);
      
      // Show success message
      toast.success('Note processed successfully!');
    } catch (error) {
      console.error('Error processing note:', error);
      toast.error('Failed to process note');
    } finally {
      setProcessingNote(false);
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('File upload triggered');
    const file = event.target.files?.[0];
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
        userId: 'mock-user',
        title: file.name.replace(/\.[^/.]+$/, ''),
        content: text,
        tags: ['Uploaded'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Add the new note to the list
      setMockNotes(prev => [...prev, newNote]);
      // Process the note automatically
      await handleProcessNote(newNote.id);
      toast.success('File uploaded and processed successfully!');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload file');
    } finally {
      setIsLoading(false);
    }
  };
  
  const copyFlashcard = (id: string) => {
    setCopiedFlashcard(id);
    setTimeout(() => {
      setCopiedFlashcard(null);
    }, 2000);
  };

  const handleCreateNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent.trim()) {
      toast.error('Title and content are required');
      return;
    }
    const tagsArray = newNoteTags.split(',').map(tag => tag.trim()).filter(Boolean);
    const newNote: Note = {
      id: `note-${Date.now()}`,
      userId: 'mock-user',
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

  const handleGenerateSummaryByTopic = async () => {
    if (!aiTopic.trim()) {
      toast.error('Please enter a topic');
      return;
    }
    setAiGenerating(true);
    try {
      const response = await fetch('http://localhost:5000/api/summarize-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: aiTopic })
      });
      if (!response.ok) throw new Error('Failed to generate summary');
      const data = await response.json();
      setNoteSummaries(prev => [
        ...prev,
        {
          id: `ai-summary-${Date.now()}`,
          noteId: `ai-topic-${aiTopic}`,
          summary: data.summary,
          keyPoints: data.keyPoints || [],
          flashcards: [],
          createdAt: new Date()
        }
      ]);
      toast.success('AI summary generated!');
    } catch (err) {
      toast.error('Failed to generate summary.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!flashcardNotes.trim()) {
      toast.error('Please enter summarized notes.');
      return;
    }
    setFlashcardGenerating(true);
    try {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const prompt = `\n        Convert the following notes into 5 optimized Q&A flashcards.\n\n        - Focus on key concepts, definitions, and facts.\n        - Format each flashcard as:\n          Q: [Question]\n          A: [Answer]\n        - Make questions clear and answers precise.\n        - Each Q&A should be 2-3 sentences maximum.\n        ${flashcardSubject ? 'Subject: ' + flashcardSubject : ''}\n\n        Notes:\n        ${flashcardNotes}\n      `;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      setRawFlashcards(text);
      // Parse the raw output into flashcard objects
      const flashcardRegex = /Q:\s*(.+?)\nA:\s*(.+?)(?=\nQ:|$)/gs;
      const parsedFlashcards: Flashcard[] = [];
      let match;
      let idx = 1;
      while ((match = flashcardRegex.exec(text)) !== null) {
        parsedFlashcards.push({
          id: `ai-flashcard-${Date.now()}-${idx}`,
          question: match[1].trim(),
          answer: match[2].trim(),
          tags: ['AI Generated']
        });
        idx++;
      }
      setGeneratedFlashcards(parsedFlashcards);
      setFlashcards(prev => [...prev, ...parsedFlashcards]);
      toast.success('Flashcards generated and saved!');
    } catch (err) {
      toast.error('Failed to generate flashcards.');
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
      } catch {
        toast.error('Failed to extract text from PDF.');
        setAiSummaryLoading(false);
        return;
      }
    } else if (aiNotesInput) {
      textToSummarize = aiNotesInput;
    } else {
      toast.error('Please provide notes or upload a PDF.');
      return;
    }
    setAiSummaryLoading(true);
    try {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const prompt = `Summarize the following notes:\n\n${textToSummarize}`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      setAiSummaryRaw(text);
      // Save the generated summary to noteSummaries
      setNoteSummaries(prev => [
        ...prev,
        {
          id: `ai-summary-${Date.now()}`,
          noteId: `ai-summary-${Date.now()}`,
          summary: text,
          keyPoints: [],
          flashcards: [],
          createdAt: new Date()
        }
      ]);
      toast.success('Summary generated and saved!');
    } catch (err) {
      toast.error('Failed to generate summary.');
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
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const prompt = `Suggest 3 useful learning resources (videos, articles, mind maps) for a ${recLevel} student in ${recSubject} trying to achieve the goal: ${recGoal}. For each resource, provide:\n- title\n- description (1-2 sentences about the resource)\n- resourceLink (direct URL)\n- referenceLink (URL for further reading or source, if available)\nReturn ONLY a JSON array like this: [{\"title\":\"...\",\"description\":\"...\",\"resourceLink\":\"...\",\"referenceLink\":\"...\"}, ...]`;
      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();
      // Extract JSON from response
      const jsonMatch = text.match(/\[.*\]/s);
      let resources = [];
      if (jsonMatch) {
        try {
          resources = JSON.parse(jsonMatch[0]);
        } catch {
          resources = [];
        }
      }
      setRecResults(resources as { title: string; description?: string; resourceLink?: string; referenceLink?: string }[]);
      toast.success('Recommendations generated!');
    } catch (err) {
      toast.error('Failed to get recommendations.');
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
                                onClick={() => handleProcessNote(note.id)}
                            disabled={processingNote}
                          >
                            {processingNote ? (
                              <RotateCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Sparkles className="h-4 w-4 text-success-500" />
                            )}
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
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
                        
                        <Button variant="outline" size="sm">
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
                <Button variant="primary">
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
          {generatedFlashcards.length > 0 && (
            <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {generatedFlashcards.map((flashcard) => (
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
          {rawFlashcards && (
            <Card className="mb-6">
              <CardContent>
                <h4 className="text-md font-semibold mb-2">Raw Gemini Flashcards Output</h4>
                <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">{rawFlashcards}</pre>
              </CardContent>
            </Card>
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
    </div>
  );
}