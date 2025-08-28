
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadFile, InvokeLLM } from "@/integrations/Core";
import { Upload, Save, X, AlertCircle, Loader2 } from "lucide-react";
import { extractAllScriptureReferences } from "../utils/bibleParser"; // Changed import path

import QuizBuilder from "./QuizBuilder";

const parseQuizText = (text) => {
  if (!text.trim()) return [];
  
  const questions = [];
  // Split by question number followed by period and space, handling multiple digit numbers.
  const questionBlocks = text.split(/^\s*\d+\.\s/gm).filter(q => q.trim() !== "");

  questionBlocks.forEach(block => {
    const lines = block.trim().split('\n');
    const questionText = lines[0].trim();
    const options = [];
    let correctAnswerIndex = -1;

    // Process options starting from the second line
    lines.slice(1).forEach(line => {
      const trimmedLine = line.trim();
      // Check if line starts with '-' or '*'
      if (trimmedLine.startsWith('-') || trimmedLine.startsWith('*')) {
        let optionText = trimmedLine;
        let isCorrect = false;

        if (trimmedLine.startsWith('* -')) { // Specific check for "* -"
          optionText = trimmedLine.substring(3).trim(); // Remove "* -"
          isCorrect = true;
        } else if (trimmedLine.startsWith('-')) { // Check for simple '-'
          optionText = trimmedLine.substring(1).trim(); // Remove '-'
        } else if (trimmedLine.startsWith('*')) { // Fallback for just '*'
          optionText = trimmedLine.substring(1).trim(); // Remove '*'
          isCorrect = true;
        }

        if (isCorrect) {
          correctAnswerIndex = options.length;
        }
        options.push(optionText);
      }
    });

    if (questionText && options.length > 0 && correctAnswerIndex !== -1) {
      questions.push({
        question: questionText,
        options: options,
        correct_answer: correctAnswerIndex
      });
    }
  });
  return questions;
};


export default function LessonForm({ lesson, onSave, onCancel }) {
  const [formData, setFormData] = useState(lesson || {
    title: "",
    week_number: 1,
    memory_verse: "",
    scripture_references: [],
    introduction: "",
    section_1: "",
    section_2: "",
    section_3: "",
    section_4: "",
    section_5: "",
    questions_for_review: "",
    quiz_questions: [],
    audio_url: "",
    is_published: false,
    publish_date: "",
    cached_scriptures: {}
  });

  const [quizRawText, setQuizRawText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");
  
  useEffect(() => {
    // This effect is for editing existing lessons to populate the textarea
    if (lesson && lesson.quiz_questions && lesson.quiz_questions.length > 0) {
      const text = lesson.quiz_questions.map((q, index) => {
        const questionLine = `${index + 1}. ${q.question}`;
        const optionsLines = q.options.map((opt, optIndex) => {
          const prefix = optIndex === q.correct_answer ? '* -' : '-';
          return `  ${prefix} ${opt}`;
        }).join('\n');
        return `${questionLine}\n${optionsLines}`;
      }).join('\n\n');
      setQuizRawText(text);
    }
  }, [lesson]);

  const handleQuizTextChange = (text) => {
    setQuizRawText(text);
    const parsedQuestions = parseQuizText(text);
    handleInputChange('quiz_questions', parsedQuestions);
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleScriptureReferencesChange = (value) => {
    const references = value.split(',').map((ref) => ref.trim()).filter((ref) => ref);
    setFormData((prev) => ({
      ...prev,
      scripture_references: references
    }));
  };

  const handleAudioUpload = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await UploadFile({ file });
      setFormData((prev) => ({
        ...prev,
        audio_url: file_url
      }));
    } catch (error) {
      console.error("Error uploading audio:", error);
    }
    setUploading(false);
  };

  const preFetchScriptures = async (lessonData) => {
    setIsProcessing(true);
    setProcessingStatus("Extracting scripture references...");
    
    try {
      // Extract all unique scripture references from the lesson
      const allReferences = extractAllScriptureReferences(lessonData);
      
      if (allReferences.length === 0) {
        setProcessingStatus("No scripture references found.");
        setIsProcessing(false);
        return {};
      }

      const BIBLE_VERSIONS = ["KJV", "ESV", "NIV", "NKJV", "NLT"];
      const totalOperations = allReferences.length * BIBLE_VERSIONS.length;
      
      setProcessingStatus(`Found ${allReferences.length} references. Fetching ${totalOperations} scripture texts across all versions...`);
      
      const cachedScriptures = {};
      const errors = [];
      let completedOperations = 0;
      
      // Pre-fetch each scripture reference in all versions
      for (let i = 0; i < allReferences.length; i++) {
        const reference = allReferences[i];
        cachedScriptures[reference] = {};
        
        for (let j = 0; j < BIBLE_VERSIONS.length; j++) {
          const version = BIBLE_VERSIONS[j];
          completedOperations++;
          
          setProcessingStatus(`Fetching ${reference} in ${version} (${completedOperations}/${totalOperations})...`);
          
          try {
            const scriptureText = await InvokeLLM({
              prompt: `Please provide the exact Bible text for ${reference} from the ${version} translation. Return ONLY the verse text without any commentary, URLs, links, or additional information. Do not include any website references or external links.`,
              add_context_from_internet: false
            });
            
            cachedScriptures[reference][version] = scriptureText;
            
            // Small delay to prevent overwhelming the API
            await new Promise(resolve => setTimeout(resolve, 200));
            
          } catch (error) {
            console.error(`Error fetching scripture ${reference} in ${version}:`, error);
            cachedScriptures[reference][version] = "Error fetching text.";
            errors.push(`${reference} (${version})`);
            // Continue with other references even if one fails
          }
        }
      }
      
      if (errors.length > 0) {
        console.warn(`Failed to fetch ${errors.length} scripture references:`, errors);
        setProcessingStatus(`Completed with ${errors.length} errors. Check console for details.`);
      } else {
        const totalCached = Object.keys(cachedScriptures).reduce((sum, ref) => 
          sum + Object.keys(cachedScriptures[ref]).length, 0
        );
        setProcessingStatus(`Successfully cached ${totalCached} scripture texts across all versions.`);
      }
      
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus("");
      }, 2000);
      
      return cachedScriptures;
      
    } catch (error) {
      console.error("Error during scripture pre-fetching:", error);
      setProcessingStatus("Error occurred during pre-fetching.");
      setTimeout(() => {
        setIsProcessing(false);
        setProcessingStatus("");
      }, 3000);
      return {};
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      // Pre-fetch scripture references before saving
      const cachedScriptures = await preFetchScriptures(formData);
      
      const finalLessonData = {
        ...formData,
        cached_scriptures: cachedScriptures
      };
      
      await onSave(finalLessonData);
    } catch (error) {
      console.error("Error saving lesson:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Processing Status Display */}
      {(isProcessing || processingStatus) && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              {isProcessing && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
              <div>
                <p className="font-medium text-blue-800">
                  {isProcessing ? "Pre-fetching Scripture References" : "Processing Complete"}
                </p>
                <p className="text-sm text-blue-600">{processingStatus}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Lesson Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Enter lesson title"
                required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="week_number">Lesson Number</Label>
              <Input
                id="week_number"
                type="number"
                value={formData.week_number}
                onChange={(e) => handleInputChange('week_number', parseInt(e.target.value))}
                min="1"
                required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="memory_verse">Memory Verse</Label>
            <Textarea
              id="memory_verse"
              value={formData.memory_verse}
              onChange={(e) => handleInputChange('memory_verse', e.target.value)}
              placeholder="Enter the memory verse with reference"
              rows={2} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="scripture_references">Scripture References</Label>
            <Input
              id="scripture_references"
              value={formData.scripture_references.join(', ')}
              onChange={(e) => handleScriptureReferencesChange(e.target.value)}
              placeholder="John 3:16, Romans 8:28, 1 Corinthians 13:4-7" />
            <p className="text-sm text-slate-500">
              Separate multiple references with commas. These will be pre-fetched for instant display.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Lesson Content */}
      <Card>
        <CardHeader>
          <CardTitle>Lesson Content</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="introduction">Introduction</Label>
            <Textarea
              id="introduction"
              value={formData.introduction}
              onChange={(e) => handleInputChange('introduction', e.target.value)}
              placeholder="Enter lesson introduction"
              rows={4} />
          </div>

          {[1, 2, 3, 4, 5].map((num) =>
            <div key={num} className="space-y-2">
              <Label htmlFor={`section_${num}`}>Section {num}</Label>
              <Textarea
                id={`section_${num}`}
                value={formData[`section_${num}`] || ''}
                onChange={(e) => handleInputChange(`section_${num}`, e.target.value)}
                placeholder={`Enter content for section ${num} (optional)`}
                rows={6} />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="questions_for_review">Questions for Review</Label>
            <Textarea
              id="questions_for_review"
              value={formData.questions_for_review}
              onChange={(e) => handleInputChange('questions_for_review', e.target.value)}
              placeholder="Enter review questions for the lesson"
              rows={4} />
          </div>
        </CardContent>
      </Card>

      {/* Quiz Section */}
      <Card>
        <CardHeader>
          <CardTitle>Quiz Questions (Bulk Input)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
           <div className="space-y-2">
             <Label htmlFor="quiz-raw-text">Quiz Content</Label>
             <Textarea
              id="quiz-raw-text"
              value={quizRawText}
              onChange={(e) => handleQuizTextChange(e.target.value)}
              placeholder={`Enter quiz questions in this format:\n\n1. What is the first book of the Bible?\n  - Exodus\n  * - Genesis\n  - Leviticus\n\n2. Who built the ark?\n  * - Noah\n  - Moses\n  - Abraham`}
              rows={15}
              className="font-mono text-sm"
            />
            <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg text-sm space-y-1">
                <p className="font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4"/>Instructions:</p>
                <ul className="list-disc pl-5">
                    <li>Start each question with a number followed by a period (e.g., "1.").</li>
                    <li>List each option on a new line, starting with a hyphen ("-").</li>
                    <li>Mark the correct answer by starting its line with an asterisk followed by a hyphen ("* -").</li>
                    <li>Separate questions with a blank line.</li>
                </ul>
            </div>
           </div>
          <QuizBuilder
            questions={formData.quiz_questions}
          />
        </CardContent>
      </Card>

      {/* Audio Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Teaching Audio (Optional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-sm">
            <p className="font-semibold mb-2">📢 Audio Upload is Optional</p>
            <p>If you upload an audio file, it will be played when users click "Play Audio". If no audio is uploaded, the system will automatically generate text-to-speech from your lesson content (title, memory verse, introduction, and sections).</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="audio">Audio File (Optional)</Label>
            <div className="flex items-center gap-4">
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) handleAudioUpload(file);
                }}
                className="hidden"
                id="audio-upload" />
              <label htmlFor="audio-upload">
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  asChild
                  className="border-slate-200 hover:bg-slate-100"
                >
                  <span>
                    <Upload className="w-4 h-4 mr-2" />
                    {uploading ? 'Uploading...' : 'Upload Audio'}
                  </span>
                </Button>
              </label>
              {formData.audio_url && (
                <span className="text-sm text-green-600">Audio uploaded successfully</span>
              )}
            </div>
            {!formData.audio_url && (
              <p className="text-sm text-slate-500">
                No audio uploaded. Text-to-speech will be used automatically.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Publishing Options */}
      <Card>
        <CardHeader>
          <CardTitle>Publishing Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="is_published">Publish Lesson</Label>
              <p className="text-sm text-slate-500">
                Make this lesson visible to students
              </p>
            </div>
            <Switch
              id="is_published"
              checked={formData.is_published}
              onCheckedChange={(checked) => handleInputChange('is_published', checked)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="publish_date">Publish Date (Optional)</Label>
            <Input
              id="publish_date"
              type="date"
              value={formData.publish_date}
              onChange={(e) => handleInputChange('publish_date', e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-6">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel} 
          disabled={saving || isProcessing}
          className="border-slate-200 hover:bg-slate-100"
        >
          <X className="w-4 h-4 mr-2" />
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={saving || isProcessing} 
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {saving || isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {isProcessing ? 'Processing...' : 'Saving...'}
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Lesson
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
