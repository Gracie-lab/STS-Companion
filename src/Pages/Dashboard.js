import React, { useState, useEffect, useCallback } from "react";
import { Lesson } from "@/entities/Lesson";
import { UserProgress } from "@/entities/UserProgress";
import { User } from "@/entities/User";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Award,
  Crown,
  TrendingUp,
  Sun,
  Moon,
  ArrowLeft,
  ArrowRight
} from "lucide-react";

// IMPORTANT: Admin should replace this with their actual Stripe Payment Link
const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/your_link_here";

export default function Dashboard() {
  const [lessons, setLessons] = useState([]);
  const [userProgress, setUserProgress] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentLessonId, setCurrentLessonId] = useState(null);
  const [carouselItems, setCarouselItems] = useState([]);
  const [currentItemIndex, setCurrentItemIndex] = useState(1); // Default to "My Current Lesson"
  const location = useLocation();

  useEffect(() => {
    loadData();
  }, [location.key]); // Re-run loadData when the route location changes

  const updateCarouselItems = useCallback(() => {
    const sortedLessons = [...lessons].sort((a, b) => a.week_number - b.week_number);
    const currentIndex = sortedLessons.findIndex((l) => l.id === currentLessonId);

    const previousLesson = currentIndex > 0 ? sortedLessons[currentIndex - 1] : null;
    const currentLesson = sortedLessons[currentIndex];
    const nextLesson = currentIndex < sortedLessons.length - 1 ? sortedLessons[currentIndex + 1] : null;

    const items = [
      { label: "Previous Lesson", lesson: previousLesson },
      { label: "My Current Lesson", lesson: currentLesson },
      { label: "Next Lesson", lesson: nextLesson }
    ];

    setCarouselItems(items);
  }, [lessons, currentLessonId]); // Added lessons and currentLessonId as dependencies

  useEffect(() => {
    if (lessons.length > 0 && currentLessonId) {
      updateCarouselItems();
    }
  }, [lessons, currentLessonId, updateCarouselItems]); // Added updateCarouselItems as a dependency

  const loadData = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Check subscription access (admins bypass)
      if (currentUser.role !== 'admin') {
        const lessonsCompleted = currentUser.lessons_completed_count || 0;
        const isActive = currentUser.subscription_status === 'active';
        
        if (!isActive && lessonsCompleted >= 2) {
          navigate(createPageUrl('Subscribe'));
          return;
        }
      }

      const publishedLessons = await Lesson.filter({ is_published: true }, "week_number");
      setLessons(publishedLessons);

      const progress = await UserProgress.filter({ user_email: currentUser.email });
      setUserProgress(progress);

      // Set current lesson ID from user data or default to first lesson
      const userCurrentLessonId = currentUser.current_lesson_id;
      if (userCurrentLessonId && publishedLessons.find((l) => l.id === userCurrentLessonId)) {
        setCurrentLessonId(userCurrentLessonId);
      } else if (publishedLessons.length > 0) {
        // Default to first incomplete lesson or first lesson
        const incompleteLesson = publishedLessons.find((lesson) => {
          const lessonProgress = progress.find((p) => p.lesson_id === lesson.id);
          return !lessonProgress?.completed;
        });
        const defaultLessonId = incompleteLesson?.id || publishedLessons[0]?.id;
        setCurrentLessonId(defaultLessonId);
        // Save this as user's current lesson
        if (defaultLessonId) {
          await User.updateMyUserData({ current_lesson_id: defaultLessonId });
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setLoading(false);
  };

  const handleCurrentLessonChange = async (lessonId) => {
    setCurrentLessonId(lessonId);
    try {
      await User.updateMyUserData({ current_lesson_id: lessonId });
      // Update user state to reflect the change
      setUser((prev) => ({ ...prev, current_lesson_id: lessonId }));
    } catch (error) {
      console.error("Error updating current lesson:", error);
    }
  };

  const getProgressForLesson = (lessonId) => {
    return userProgress.find((p) => p.lesson_id === lessonId);
  };

  const completedLessons = userProgress.filter((p) => p.completed).length;
  const totalLessons = lessons.length;
  const completionRate = totalLessons > 0 ? completedLessons / totalLessons * 100 : 0;

  const isTrialExpired = user?.trial_start_date &&
    new Date() > new Date(new Date(user.trial_start_date).getTime() + 30 * 24 * 60 * 60 * 1000);

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { message: "Good morning", icon: Sun };
    if (hour < 17) return { message: "Good afternoon", icon: Sun };
    return { message: "Good evening", icon: Moon };
  };

  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;

  const goToPrev = () => {
    setCurrentItemIndex((prev) => Math.max(0, prev - 1));
  };

  const goToNext = () => {
    setCurrentItemIndex((prev) => Math.min(carouselItems.length - 1, prev + 1));
  };

  const currentCarouselItem = carouselItems[currentItemIndex];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>);

  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Welcome/Greeting Card */}
        <Card className="bg-blue-600 text-white shadow-xl border-0">
          <CardContent className="bg-blue-600 p-6 md:p-8">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <GreetingIcon className="w-8 h-8 text-blue-100" />
                  <h2 className="text-2xl md:text-3xl font-bold">
                    {greeting.message}, {user?.full_name?.split(' ')[0] || 'Friend'}!
                  </h2>
                </div>
                <p className="text-blue-100 text-base font-normal leading-relaxed">Ready to dive deeper into God's Word?</p>
              </div>
              <div className="hidden md:block">
                <BookOpen className="w-20 h-20 text-blue-200 opacity-50" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trial/Subscription Status */}
        {isTrialExpired && user?.subscription_status !== 'active' &&
          <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <Crown className="w-8 h-8 text-emerald-600" />
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="font-bold text-emerald-800">Your free trial has ended</h3>
                  <p className="text-emerald-700 mt-1">Subscribe to continue your Bible study journey</p>
                </div>
                <a href={STRIPE_PAYMENT_LINK} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                    Subscribe Now
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        }

        {/* Current Lesson Selection */}
        <Card className="bg-white/90 backdrop-blur-sm shadow-lg border-slate-200">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-slate-800">
              Select Your Current Lesson
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={currentLessonId || ""} onValueChange={handleCurrentLessonChange}>
              <SelectTrigger className="w-full border-slate-200 focus:border-blue-500 focus:ring-blue-500">
                <SelectValue placeholder="Choose your current lesson">
                  {currentLessonId && lessons.find((l) => l.id === currentLessonId) ?
                    `Lesson ${lessons.find((l) => l.id === currentLessonId).week_number}: ${lessons.find((l) => l.id === currentLessonId).title}` :
                    "Select a lesson"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {lessons.map((lesson) => {
                  const progress = getProgressForLesson(lesson.id);
                  return (
                    <SelectItem key={lesson.id} value={lesson.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>Lesson {lesson.week_number}: {lesson.title}</span>
                        {progress?.completed &&
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-2" />
                        }
                      </div>
                    </SelectItem>);

                })}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Weekly Focus Carousel */}
        <Card className="bg-white/90 backdrop-blur-sm shadow-lg overflow-hidden border-slate-200">
          <CardHeader className="border-b bg-slate-50 border-slate-200">
            <div className="flex items-center justify-between">
              <Button variant="outline" size="icon" onClick={goToPrev} disabled={currentItemIndex === 0} className="border-slate-200 hover:bg-blue-50 hover:border-blue-300">
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-600">Study Focus</p>
                <h2 className="text-lg font-bold text-slate-800">{currentCarouselItem?.label}</h2>
              </div>
              <Button variant="outline" size="icon" onClick={goToNext} disabled={currentItemIndex === carouselItems.length - 1} className="border-slate-200 hover:bg-blue-50 hover:border-blue-300">
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {currentCarouselItem?.lesson ?
              <div className="space-y-4">
                <div>
                  <Badge className="bg-blue-100 text-blue-800 mb-2 px-2.5 py-0.5 text-xs font-semibold">
                    Lesson {currentCarouselItem.lesson.week_number}
                  </Badge>
                  <h3 className="text-2xl font-bold text-slate-800">{currentCarouselItem.lesson.title}</h3>
                </div>
                <p className="text-slate-600 italic">
                  "{currentCarouselItem.lesson.memory_verse}"
                </p>
                <div className="flex flex-wrap gap-2">
                  {currentCarouselItem.lesson.scripture_references?.map((ref, index) =>
                    <Badge key={index} variant="secondary" className="bg-slate-100 text-slate-700">{ref}</Badge>
                  )}
                </div>
                <Link to={`${createPageUrl("Study")}?lesson=${currentCarouselItem.lesson.id}`}>
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white mt-4 px-8 w-full sm:w-auto">
                    <BookOpen className="w-5 h-5 mr-2" />
                    Start Studying
                  </Button>
                </Link>
              </div> :

              <div className="text-center py-10 text-slate-500">
                <BookOpen className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                <h3 className="font-semibold text-slate-600">No Lesson Available</h3>
                <p>
                  {currentItemIndex === 0 ? "This is the first lesson in the series." :
                    currentItemIndex === 2 ? "You've reached the last lesson in the series." :
                      "No lesson available for this position."}
                </p>
              </div>
            }
          </CardContent>
        </Card>

        {/* Completion Rate Card */}
        <Card className="bg-white/90 backdrop-blur-sm shadow-lg border-slate-200">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-3">
              <TrendingUp className="w-6 h-6 text-emerald-600" />
              Your Study Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-base font-medium text-slate-700 mb-2">
                <span>Overall Completion</span>
                <span className="text-blue-600">{completedLessons} / {totalLessons} lessons</span>
              </div>
              <Progress value={completionRate} className="h-3 bg-slate-200 [&>div]:bg-blue-500" />
              <p className="text-sm text-slate-600 mt-2">
                {Math.round(completionRate)}% of all lessons completed. Keep up the great work!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>);

}