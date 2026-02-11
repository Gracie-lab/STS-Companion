import React, { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Save, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function ReviewQuestions({ questionsText, answers, onAnswerChange, onSave, saveStatus }) {
  // Handle both array format (new) and string format (legacy)
  const questions = Array.isArray(questionsText) 
    ? questionsText.map((q, i) => {
        // Add number prefix if not already present
        if (!/^\d+\./.test(q.trim())) {
          return `${i + 1}. ${q.trim()}`;
        }
        return q.trim();
      })
    : questionsText 
      ? questionsText.split('\n').filter(q => q.trim() !== '')
      : [];

  const autosizeTextarea = (element) => {
    if (!element) return;
    // Temporarily shrink to get the correct scrollHeight
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  };

  // Call useEffect unconditionally at the top level
  useEffect(() => {
    // Only run the DOM query if there are questions to avoid errors
    if (questions.length > 0) {
      const textareas = document.querySelectorAll('#review-questions textarea');
      textareas.forEach(autosizeTextarea);
    }
  }, [questions, answers]); // Re-run when questions or answers change

  const handleAnswerInput = (index, value, event) => {
    onAnswerChange({ ...answers, [index]: value });
    autosizeTextarea(event.target);
  };
  
  // Conditional return *after* all hooks have been called
  if (!questionsText || 
      (Array.isArray(questionsText) && questionsText.length === 0) ||
      (typeof questionsText === 'string' && questionsText.trim() === '') ||
      questions.length === 0) {
    return null; // Don't render if there are no questions
  }

  return (
    <Card id="review-questions" className="bg-white/90 backdrop-blur-sm shadow-lg w-full max-w-full border-slate-200">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-purple-600" />
            Questions for Review
          </CardTitle>
          <div className="flex items-center gap-3 self-end sm:self-center">
            {saveStatus === 'saving' && (
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                Saving...
              </Badge>
            )}
             {saveStatus === 'unsaved' && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                Unsaved Changes
              </Badge>
            )}
            {saveStatus === 'saved' && (
              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Saved
              </Badge>
            )}
             {saveStatus === 'error' && (
              <Badge variant="destructive">
                <AlertCircle className="w-3 h-3 mr-1" />
                Error
              </Badge>
            )}
            <Button onClick={onSave} size="sm" disabled={saveStatus === 'saving' || saveStatus === 'saved'} className="bg-blue-600 hover:bg-blue-700 text-white">
              <Save className="w-4 h-4 mr-2" />
              Save Now
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 w-full max-w-full">
        {questions.map((question, index) => (
          <div key={index} className="space-y-2 w-full">
            <Label htmlFor={`review-q-${index}`} className="text-base font-medium text-slate-700">
              {question}
            </Label>
            <Textarea
              id={`review-q-${index}`}
              value={answers[index] || ''}
              onChange={(e) => handleAnswerInput(index, e.target.value, e)}
              placeholder="Your answer..."
              rows={3} // Start with a smaller initial size
              className="text-base w-full resize-none overflow-hidden border-slate-200 focus:border-purple-500 focus:ring-purple-500 transition-height duration-200 ease-in-out"
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}