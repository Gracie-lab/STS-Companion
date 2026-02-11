import React from "react";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";

export default function QuizBuilder({ questions }) {

  if (!questions || questions.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500 border-dashed border-2 rounded-lg">
        <p>No valid quiz questions parsed yet.</p>
        <p className="text-xs">Follow the format above to add questions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
       <h3 className="text-lg font-medium text-slate-800">Quiz Preview</h3>
      {questions.map((question, questionIndex) => (
        <Card key={questionIndex} className="border-slate-200 bg-slate-50/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-base font-semibold">Question {questionIndex + 1}: {question.question}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
              <Label className="text-sm font-medium text-slate-600">Answer Options</Label>
                {question.options.map((option, optionIndex) => (
                  <div key={optionIndex} className={`flex items-center space-x-3 p-2 rounded-md border ${
                    optionIndex === question.correct_answer 
                      ? 'bg-green-100 border-green-300' 
                      : 'bg-white'
                  }`}>
                    {optionIndex === question.correct_answer && (
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                    )}
                    <p className={`flex-1 text-sm ${optionIndex === question.correct_answer ? 'font-semibold text-green-800' : 'text-slate-700'}`}>
                      {option}
                    </p>
                  </div>
                ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}