
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CheckCircle2, XCircle, Award, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function QuizSection({ questions, onQuizComplete, onClose }) {
  const [answers, setAnswers] = useState(Array(questions.length).fill(undefined));
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const handleAnswerSelect = (questionIndex, answerIndex) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((question, index) => {
      if (answers[index] === question.correct_answer) {
        correct++;
      }
    });
    return {
      correct,
      total: questions.length,
      percentage: Math.round((correct / questions.length) * 100)
    };
  };

  const handleFinishQuiz = () => {
    setShowResults(true);
  };

  if (showResults) {
    const score = calculateScore();

    return (
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl font-bold">
              <Award className="w-6 h-6 text-yellow-500" />
              Quiz Results: You scored {score.correct} out of {score.total}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
            {questions.map((q, i) => {
              const userAnswer = answers[i];
              const isCorrect = userAnswer === q.correct_answer;
              return (
                <Card key={i} className={`border-2 ${isCorrect ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <CardContent className="p-4">
                    <p className="font-semibold mb-3">{i+1}. {q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((option, optIndex) => (
                        <div key={optIndex} className={`flex items-center gap-3 p-2 rounded-md ${
                          optIndex === q.correct_answer ? 'bg-green-100' : 
                          (optIndex === userAnswer && !isCorrect) ? 'bg-red-100' : ''
                        }`}>
                          {optIndex === q.correct_answer ? <Check className="w-5 h-5 text-green-600" /> : 
                           (optIndex === userAnswer && !isCorrect) ? <X className="w-5 h-5 text-red-600" /> : 
                           <div className="w-5 h-5" />}
                          <span className="flex-1 text-slate-800">{option}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          <div className="flex gap-3 justify-end mt-4">
            <Button variant="outline" onClick={() => { setShowResults(false); setCurrentQuestion(0); }} className="border-slate-200 hover:bg-slate-100">
              Review Answers
            </Button>
            <Button onClick={() => onQuizComplete(answers)} className="bg-blue-600 hover:bg-blue-700 text-white">
              Complete Lesson & Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold text-slate-800">
              Lesson Quiz
            </DialogTitle>
            <Badge variant="outline">
              Question {currentQuestion + 1} of {questions.length}
            </Badge>
          </div>
        </DialogHeader>
        
        <Card className="mt-4 border-0 shadow-none">
          <CardHeader className="px-1">
            <CardTitle className="text-lg font-semibold text-slate-800">
              {questions[currentQuestion].question}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-1">
            <RadioGroup
              value={answers[currentQuestion] !== undefined ? answers[currentQuestion].toString() : ""}
              onValueChange={(value) => handleAnswerSelect(currentQuestion, parseInt(value))}
            >
              {questions[currentQuestion].options.map((option, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-slate-50 transition-colors has-[:checked]:bg-blue-50 has-[:checked]:border-blue-300 mb-2">
                  <RadioGroupItem value={index.toString()} id={`q${currentQuestion}-option${index}`} />
                  <Label htmlFor={`q${currentQuestion}-option${index}`} className="flex-1 cursor-pointer text-slate-700 text-base">
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>
        
        <div className="flex justify-between items-center mt-6">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0}
          >
            Previous
          </Button>
          
          <div className="flex gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`w-3 h-3 rounded-full transition-all ${
                  index === currentQuestion
                    ? 'bg-blue-500 scale-125'
                    : answers[index] !== undefined
                      ? 'bg-green-500'
                      : 'bg-slate-300'
                }`}
              />
            ))}
          </div>
          
          {currentQuestion === questions.length - 1 ? (
            <Button
              onClick={handleFinishQuiz}
              disabled={answers.includes(undefined)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Finish Quiz
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
              disabled={answers[currentQuestion] === undefined}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Next
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
