import React, { useState } from "react";
import { Lesson } from "@/entities/Lesson";
import { base44 } from "@/api/base44Client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  Sparkles,
  X
} from "lucide-react";
import { extractAllScriptureReferences } from "../utils/bibleParser";

const LESSON_SCHEMA = {
  type: "object",
  properties: {
    lessons: {
      type: "array",
      description: "Array of lessons extracted from the document",
      items: {
        type: "object",
        properties: {
          title: { 
            type: "string", 
            description: "Lesson title - extract from the main title line (may include 'LESSON [number]_' prefix or underscores)" 
          },
          week_number: { 
            type: "integer", 
            description: "Week/Lesson number - extract from title or lesson number designation" 
          },
          memory_verse: { 
            type: "string", 
            description: "Memory verse text with reference - usually found after 'MEMORY VERSE:' label" 
          },
          scripture_references: {
            type: "array",
            items: { type: "string" },
            description: "List of Bible references from 'TEXT:' section (e.g., 'Joshua 7:1-26', 'Joshua 8:1-35'). Extract all references and split into array."
          },
          introduction: { 
            type: "string", 
            description: "Lesson introduction - the first paragraph(s) after the TEXT line, before the first section header" 
          },
          section_1: { 
            type: "string", 
            description: "First main section - identified by ALL CAPS header (e.g., 'THE DEFEAT OF ISRAEL THROUGH SIN'). Include the header as title and all content until next section." 
          },
          section_2: { 
            type: "string", 
            description: "Second main section with ALL CAPS header. Include header and content." 
          },
          section_3: { 
            type: "string", 
            description: "Third main section with ALL CAPS header. Include header and content." 
          },
          section_4: { 
            type: "string", 
            description: "Fourth main section with ALL CAPS header (if exists). Include header and content." 
          },
          section_5: { 
            type: "string", 
            description: "Fifth main section with ALL CAPS header (if exists). Include header and content." 
          },
          questions_for_review: { 
            type: "array",
            items: { type: "string" },
            description: "Review questions - found after 'Questions for review:' or similar heading. Extract each numbered question as a separate item in the array. Example: ['What was the cause of Israel's defeat at Ai?', 'Cite some instances in the Scriptures where one person's sin led to the destruction of many.']" 
          },
          quiz_questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                correct_answer: { type: "integer", description: "Index of correct answer (0-based)" }
              }
            },
            description: "Multiple choice quiz questions - if document includes quiz format with Q:, A), B), C), D) and correct answer marked"
          },
          audio_url: { type: "string", description: "URL to teaching audio file (leave empty if not provided)" },
          is_published: { type: "boolean", description: "Set to false by default for new lessons" },
          publish_date: { type: "string", format: "date", description: "Publication date if specified in document" }
        },
        required: ["title", "week_number"]
      }
    }
  },
  required: ["lessons"]
};

export default function BulkUploadModal({ isOpen, onClose, onSuccess, onCachingStatusChange }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [extractedLessons, setExtractedLessons] = useState([]);
  const [importProgress, setImportProgress] = useState(0);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('upload'); // 'upload', 'preview', 'importing', 'complete'

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const fileType = selectedFile.type;
      const validTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ];
      
      if (validTypes.includes(fileType) || selectedFile.name.endsWith('.pdf') || selectedFile.name.endsWith('.docx') || selectedFile.name.endsWith('.doc') || selectedFile.name.endsWith('.txt')) {
        setFile(selectedFile);
        setError(null);
      } else {
        setError('Please upload a PDF, Word document, or text file');
        setFile(null);
      }
    }
  };

  const handleUploadAndExtract = async () => {
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      // Step 1: Upload file
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Step 2: Extract lesson data with enhanced instructions
      setUploading(false);
      setExtracting(true);

      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: LESSON_SCHEMA
      });

      if (result.status === 'error') {
        throw new Error(result.details || 'Failed to extract lesson data');
      }

      // Extract lessons from the wrapped object
      const lessons = result.output?.lessons || [];
      if (!Array.isArray(lessons) || lessons.length === 0) {
        throw new Error('No lessons could be extracted from the document. Please check the format and try again.');
      }
      
      setExtractedLessons(lessons);
      setStep('preview');

    } catch (err) {
      console.error('Upload/extraction error:', err);
      setError(err.message || 'Failed to process document. Please check the format and try again.');
    } finally {
      setUploading(false);
      setExtracting(false);
    }
  };

  const generateQuizQuestions = async (lesson, lessonId) => {
    try {
      // Build content for quiz generation
      const content = [
        lesson.title,
        lesson.memory_verse,
        lesson.introduction,
        lesson.section_1,
        lesson.section_2,
        lesson.section_3,
        lesson.section_4,
        lesson.section_5
      ].filter(Boolean).join('\n\n');

      const prompt = `Based on the following Bible study lesson content, generate 5 multiple-choice quiz questions that test comprehension of the key concepts, biblical principles, and facts presented in the lesson.

Lesson Content:
${content}

Requirements:
- Create 5 questions
- Each question should have 4 options (A, B, C, D)
- Only one correct answer per question
- Questions should test understanding, not just memorization
- Questions should cover different parts of the lesson
- Make distractors plausible but clearly incorrect

Return the questions in the specified JSON format.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: false,
        response_json_schema: {
          type: "object",
          properties: {
            quiz_questions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correct_answer: { type: "integer" }
                },
                required: ["question", "options", "correct_answer"]
              }
            }
          },
          required: ["quiz_questions"]
        }
      });

      if (result?.quiz_questions && Array.isArray(result.quiz_questions)) {
        await Lesson.update(lessonId, { quiz_questions: result.quiz_questions });
      }
    } catch (error) {
      console.error(`Error generating quiz for lesson ${lessonId}:`, error);
    }
  };

  const cacheScriptures = async (lesson, lessonId) => {
    try {
      const references = extractAllScriptureReferences(lesson);
      if (references.length === 0) return;

      onCachingStatusChange(lessonId, 'caching', `Caching ${references.length} scripture references...`);

      const prompt = `Fetch the following Bible scripture references in the King James Version (KJV). 
Return a JSON object where each key is the reference and the value is the scripture text.

References: ${references.join(', ')}

Format: {"reference": "text", ...}
Only include the scripture text, not the reference in the text.`;

      const result = await base44.integrations.Core.InvokeLLM({
        prompt,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          additionalProperties: { type: "string" }
        }
      });

      if (result && typeof result === 'object') {
        await Lesson.update(lessonId, { cached_scriptures: result });
        onCachingStatusChange(lessonId, 'completed', `Successfully cached ${Object.keys(result).length} scriptures`);
      }
    } catch (error) {
      console.error(`Error caching scriptures for lesson ${lessonId}:`, error);
      onCachingStatusChange(lessonId, 'error', `Failed to cache scriptures: ${error.message}`);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    setStep('importing');
    setError(null);

    try {
      const totalLessons = extractedLessons.length;
      const createdLessons = [];

      for (let i = 0; i < totalLessons; i++) {
        const lessonData = {
          ...extractedLessons[i],
          is_published: extractedLessons[i].is_published ?? false,
          cached_scriptures: {}
        };

        // Create lesson
        const createdLesson = await Lesson.create(lessonData);
        createdLessons.push(createdLesson);
        
        setImportProgress(((i + 1) / totalLessons) * 100);

        // Start background tasks (non-blocking)
        cacheScriptures(lessonData, createdLesson.id);
        
        // Auto-generate quiz questions if none exist
        if (!lessonData.quiz_questions || lessonData.quiz_questions.length === 0) {
          generateQuizQuestions(lessonData, createdLesson.id);
        }
      }

      setStep('complete');
      
      // Wait a moment before closing to show success
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 2000);

    } catch (err) {
      console.error('Import error:', err);
      setError(err.message || 'Failed to import lessons. Please try again.');
      setImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setExtractedLessons([]);
    setStep('upload');
    setImportProgress(0);
    setError(null);
    setUploading(false);
    setExtracting(false);
    setImporting(false);
    onClose();
  };

  const downloadTemplate = () => {
    const template = `BULK LESSON UPLOAD TEMPLATE - STS FORMAT GUIDE
================================================

This template follows the standard STS (Search the Scriptures) lesson format.

EXAMPLE FORMAT:
---------------

ADULT STS LESSON 159_ THE SIN OF ACHAN AND DESTRUCTION OF AI

MEMORY VERSE: But the children of Israel committed a trespass in the accursed thing: for Achan, 
the son of Carmi, the son of Zabdi, the son of Zerah, of the tribe of Judah, took of the accursed 
thing: and the anger of the LORD was kindled against the children of Israel" (Joshua 7:1). 

TEXT: Joshua 7:1-26; 8:1-35

[Introduction paragraph(s) - Overview of the lesson]
The fall of Jericho increased Israel's faith and courage to take on other nations. With confidence and 
elation, Joshua moved the people to invade Ai. However, they were defeated and lost thirty six men 
of war...

THE DEFEAT OF ISRAEL THROUGH SIN (Joshua 7:1-12; Ecclesiastes 9:18; 1 Chronicles 21:1-3,7-8,14)
[Section 1 content with scripture references in header]
"But the children of Israel committed a trespass in the accursed thing..." 
[Full section content here...]

DISCOVERY AND JUDGMENT OF A SECRET SINNER (Joshua 7:10-26; 1 Timothy 5:24: Matthew 10:26)
[Section 2 content with scripture references in header]
The omniscient God saw what Achan had done...
[Full section content here...]

DESTRUCTION OF AI THROUGH DIVINE STRATEGY (Joshua 8:1-35, 6:2-5, Exodus 15:3, Psalm 83.18)
[Section 3 content with scripture references in header]
It was an assuring comfort to Israel that Ai was eventually brought to judgment...
[Full section content here...]

Questions for review: 
1. What was the cause of Israel's defeat at Ai? 
2. Cite some instances in the Scriptures where one person's sin led to the destruction of many. 
3. Why is it necessary to always seek the face of God before embarking on any project or programme? 
4. Describe other instances where Bible characters have had victory over their enemies.

---

KEY FORMATTING RULES:
=====================

1. TITLE: Use format "ADULT STS LESSON [number]_ [Lesson Title]"
   - Underscores and numbers will be automatically extracted

2. MEMORY VERSE: Label clearly with "MEMORY VERSE:" followed by verse and reference

3. TEXT: Label with "TEXT:" followed by scripture references separated by semicolons
   - Example: Joshua 7:1-26; 8:1-35

4. INTRODUCTION: First paragraph(s) after TEXT before any section headers

5. SECTIONS: Use ALL CAPS headers with scripture references in parentheses
   - Include scripture references after header title
   - AI will extract each section based on ALL CAPS headers

6. REVIEW QUESTIONS: Start with "Questions for review:" or similar
   - Number each question (1., 2., 3., etc.)
   - Can be mixed with sub-questions

7. MULTIPLE LESSONS: Separate with "---" or clear page breaks

TIPS:
- Keep formatting consistent across all lessons
- Section headers should be in ALL CAPS for clear identification
- Scripture references in headers help with context
- Introduction is essential - provides lesson overview
- Review questions should be clear and numbered
- AI will automatically parse and structure your content

The AI will intelligently extract:
✓ Lesson number and title
✓ Memory verse with reference
✓ Scripture text references
✓ Introduction paragraph
✓ All main sections with headers
✓ Review questions
✓ And organize everything into the proper lesson structure`;

    const blob = new Blob([template], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lesson_bulk_upload_template.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            AI-Powered Bulk Lesson Upload
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          
          {/* Upload Step */}
          {step === 'upload' && (
            <div className="space-y-6">
              <Card className="border-blue-200 bg-blue-50/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-blue-900">
                        Upload your lesson document and let AI extract the content automatically!
                      </p>
                      <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
                        <li>Supports PDF, Word (DOCX), and text files</li>
                        <li>AI extracts titles, sections, verses, and review questions</li>
                        <li>Automatically generates quiz questions if not provided</li>
                        <li>Review and edit before importing</li>
                        <li>Automatic scripture caching for all lessons</li>
                      </ul>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={downloadTemplate}
                        className="mt-2 border-blue-300 text-blue-700 hover:bg-blue-100"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Format Guide
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.txt"
                  className="hidden"
                  id="bulk-upload-file"
                />
                <label htmlFor="bulk-upload-file" className="cursor-pointer">
                  <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-lg font-medium text-slate-700 mb-2">
                    {file ? file.name : 'Click to upload or drag and drop'}
                  </p>
                  <p className="text-sm text-slate-500">
                    PDF, Word Document, or Text File
                  </p>
                </label>
              </div>

              {error && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{error}</p>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  onClick={handleUploadAndExtract}
                  disabled={!file || uploading || extracting}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {uploading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {extracting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {uploading ? 'Uploading...' : extracting ? 'Extracting...' : 'Process Document'}
                </Button>
              </div>
            </div>
          )}

          {/* Preview Step */}
          {step === 'preview' && (
            <div className="space-y-6">
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-green-900">
                      Successfully extracted {extractedLessons.length} lesson{extractedLessons.length !== 1 ? 's' : ''} from your document!
                    </p>
                    <p className="text-xs text-green-700 mt-1">
                      Review the lessons below and click Import to add them to your curriculum.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {extractedLessons.map((lesson, index) => (
                  <Card key={index} className="border-slate-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge className="mb-2">Lesson {lesson.week_number || index + 1}</Badge>
                          <CardTitle className="text-lg">{lesson.title || 'Untitled Lesson'}</CardTitle>
                        </div>
                        <Badge variant={lesson.is_published ? 'default' : 'secondary'}>
                          {lesson.is_published ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      {lesson.memory_verse && (
                        <p className="italic text-slate-600">"{lesson.memory_verse}"</p>
                      )}
                      {lesson.scripture_references && lesson.scripture_references.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {lesson.scripture_references.map((ref, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {ref}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-2 border-t">
                        <div>Sections: {[lesson.introduction, lesson.section_1, lesson.section_2, lesson.section_3, lesson.section_4, lesson.section_5].filter(Boolean).length}</div>
                        <div>Quiz Questions: {lesson.quiz_questions?.length || 0}</div>
                        <div>Review Questions: {lesson.questions_for_review ? 'Yes' : 'No'}</div>
                        <div>Audio: {lesson.audio_url ? 'Yes' : 'No'}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {error && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{error}</p>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
                <Button
                  onClick={handleImport}
                  disabled={importing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Import {extractedLessons.length} Lesson{extractedLessons.length !== 1 ? 's' : ''}
                </Button>
              </div>
            </div>
          )}

          {/* Importing Step */}
          {step === 'importing' && (
            <div className="space-y-6 py-8">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-800 mb-2">
                  Importing Lessons...
                </h3>
                <p className="text-sm text-slate-600 mb-4">
                  Creating lessons and caching scriptures in the background
                </p>
                <div className="max-w-md mx-auto">
                  <Progress value={importProgress} className="mb-2" />
                  <p className="text-xs text-slate-500">
                    {Math.round(importProgress)}% complete
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Complete Step */}
          {step === 'complete' && (
            <div className="space-y-6 py-8 text-center">
              <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto" />
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">
                  Import Successful!
                </h3>
                <p className="text-slate-600">
                  {extractedLessons.length} lesson{extractedLessons.length !== 1 ? 's' : ''} imported successfully.
                </p>
                <p className="text-sm text-slate-500 mt-2">
                  Scripture caching and quiz generation running in the background...
                </p>
              </div>
            </div>
          )}

        </div>
      </DialogContent>
    </Dialog>
  );
}