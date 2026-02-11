
import React, { useState, useEffect } from "react";
import { Lesson } from "@/entities/Lesson";
import { UserProgress } from "@/entities/UserProgress";
import { User } from "@/entities/User";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Play, Loader2, BarChart3, TrendingUp, Award } from "lucide-react";
import { useLocation } from "react-router-dom";

export default function ProgressPage() {
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    loadData();
  }, [location.key]); // Re-run loadData when the route location changes

  const loadData = async () => {
    setLoading(true);
    try {
      const currentUser = await User.me();
      const allLessons = await Lesson.filter({ is_published: true }, "week_number");
      const userProgress = await UserProgress.filter({ user_email: currentUser.email });
      setLessons(allLessons);
      setProgress(userProgress);
    } catch (error) {
      console.error("Error loading progress data:", error);
    }
    setLoading(false);
  };

  const getLessonProgress = (lessonId) => {
    return progress.find(p => p.lesson_id === lessonId);
  };

  const totalLessons = lessons.length;
  const completedCount = progress.filter(p => p.completed).length;
  const overallCompletion = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;
  
  const avgScore = progress.length > 0
    ? progress.reduce((sum, p) => sum + (p.quiz_score || 0), 0) / progress.filter(p => p.quiz_score !== undefined).length
    : 0;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800">Your Progress</h1>
          <p className="text-lg text-slate-600 mt-2">Track your journey through the scriptures.</p>
        </div>

        {/* Overall Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><BarChart3/>Overall Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-medium text-slate-700">Total Completion</span>
                <span className="font-semibold text-blue-600">{completedCount} / {totalLessons} Lessons</span>
              </div>
              <Progress value={overallCompletion} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <Award className="w-8 h-8 text-green-600"/>
                <div>
                  <p className="text-sm text-green-800">Average Quiz Score</p>
                  <p className="text-2xl font-bold text-green-700">{Math.round(avgScore)}%</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-lg">
                <TrendingUp className="w-8 h-8 text-orange-600"/>
                <div>
                  <p className="text-sm text-orange-800">Lessons Completed</p>
                  <p className="text-2xl font-bold text-orange-700">{completedCount}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Lesson by Lesson Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Lesson Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lessons.map(lesson => {
                const lessonProgress = getLessonProgress(lesson.id);
                const status = lessonProgress?.completed ? 'completed' : lessonProgress ? 'in_progress' : 'not_started';
                const score = lessonProgress?.quiz_score;

                return (
                  <div key={lesson.id} className="p-4 border rounded-lg flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {status === 'completed' && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                        {status === 'in_progress' && <Play className="w-5 h-5 text-blue-500" />}
                        {status === 'not_started' && <Circle className="w-5 h-5 text-slate-400" />}
                        <h3 className="font-semibold text-slate-800">Lesson {lesson.week_number}: {lesson.title}</h3>
                      </div>
                      <p className="text-sm text-slate-600 pl-7">
                        Review Questions: {lessonProgress?.open_ended_answers ? 'Answered' : 'Not Answered'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 self-end sm:self-center">
                      {score !== undefined && (
                        <Badge variant={score >= 70 ? "default" : "destructive"} className={score >= 70 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                          Quiz Score: {Math.round(score)}%
                        </Badge>
                      )}
                      {score === undefined && (
                         <Badge variant="outline">
                          Quiz Not Taken
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
