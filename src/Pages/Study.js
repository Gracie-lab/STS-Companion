import React, { useState, useEffect, useCallback, useRef } from "react";
import { Lesson } from "@/entities/Lesson";
import { UserProgress } from "@/entities/UserProgress";
import { UserNotes } from "@/entities/UserNotes";
import { UserHighlight } from "@/entities/UserHighlight";
import { User } from "@/entities/User";
import { InvokeLLM } from "@/integrations/Core";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  Play,
  Pause,
  ArrowLeft,
  ArrowRight,
  Quote,
  Menu
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "@/components/ui/sheet";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

import LessonContent from "../components/study/LessonContent";
import ScriptureModal from "../components/study/ScriptureModal";
import QuizSection from "../components/study/QuizSection";
import NotesEditor from "../components/study/NotesEditor";
import ReviewQuestions from "../components/study/ReviewQuestions";
import { useAudio } from "../components/AudioContext";

export default function Study() {
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [userProgress, setUserProgress] = useState(null);
  const [userNotes, setUserNotes] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedScripture, setSelectedScripture] = useState(null);
  const [showScriptureModal, setShowScriptureModal] = useState(false);
  const [currentSection, setCurrentSection] = useState('introduction');
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [showQuiz, setShowQuiz] = useState(false);
  const [notesContent, setNotesContent] = useState('');
  const [reviewAnswers, setReviewAnswers] = useState({});
  const [saveStatus, setSaveStatus] = useState({ notes: 'saved', review: 'saved' });
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const { isPlaying, togglePlay, setupAudio, currentAudioMetadata } = useAudio();
  const [highlights, setHighlights] = useState([]);

  // Refs for debounce timeouts
  const notesSaveTimeout = useRef(null);
  const reviewSaveTimeout = useRef(null);

  const loadUserData = useCallback(async (lessonId, userEmail, currentLesson) => {
    try {
      const progressData = await UserProgress.filter({
        lesson_id: lessonId,
        user_email: userEmail
      });
      if (progressData.length > 0) {
        const progress = progressData[0];
        setUserProgress(progress);
        setQuizAnswers(progress.quiz_answers || Array(currentLesson?.quiz_questions?.length || 0).fill(undefined));
        if (progress.open_ended_answers) {
          try {
            const parsedAnswers = JSON.parse(progress.open_ended_answers);
            setReviewAnswers(parsedAnswers);
          } catch {
            setReviewAnswers({});
          }
        } else {
          setReviewAnswers({});
        }
      } else {
        // Create initial progress record if none exists
        const newProgress = await UserProgress.create({
          lesson_id: lessonId,
          user_email: userEmail,
          completed: false,
          last_accessed: new Date().toISOString()
        });
        setUserProgress(newProgress);
        setQuizAnswers(Array(currentLesson?.quiz_questions?.length || 0).fill(undefined));
        setReviewAnswers({});
      }

      const notesData = await UserNotes.filter({
        lesson_id: lessonId,
        user_email: userEmail
      });
      if (notesData.length > 0) {
        setUserNotes(notesData[0]);
        setNotesContent(notesData[0].notes_content || '');
      } else {
        setUserNotes(null);
        setNotesContent('');
      }

      const highlightsData = await UserHighlight.filter({
        lesson_id: lessonId,
        user_email: userEmail
      });
      setHighlights(highlightsData);

    } catch (error) {
      console.error("Error loading user data:", error);
    }
  }, []);

  const loadSpecificLesson = useCallback(async (lessonId) => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      // Check subscription access (admins bypass)
      if (currentUser.role !== 'admin') {
        const lessonsCompleted = currentUser.lessons_completed_count || 0;
        const isActive = currentUser.subscription_status === 'active';
        
        // if (!isActive && lessonsCompleted >= 2) {
          navigate(createPageUrl('Subscribe'));
          return;
        // }
      }

      const lessonData = await Lesson.list();
      const targetLesson = lessonData.find((l) => l.id === lessonId);

      if (targetLesson) {
        setLesson(targetLesson);
        await loadUserData(targetLesson.id, currentUser.email, targetLesson);
        await User.updateMyUserData({ current_lesson_id: targetLesson.id });
      }
    } catch (error) {
      console.error("Error loading specific lesson:", error);
    }
    setLoading(false);
  }, [loadUserData]);

  const loadCurrentLesson = useCallback(async () => {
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

      const progress = await UserProgress.filter({ user_email: currentUser.email });
      const completedLessons = progress.filter((p) => p.completed).length;
      const currentWeek = Math.max(1, completedLessons + 1);

      const lessons = await Lesson.filter({ is_published: true }, "week_number");
      const currentLesson = lessons.find((l) => l.week_number === currentWeek) || lessons[0];

      if (currentLesson) {
        setLesson(currentLesson);
        await loadUserData(currentLesson.id, currentUser.email, currentLesson);
        await User.updateMyUserData({ current_lesson_id: currentLesson.id });
      }
    } catch (error) {
      console.error("Error loading current lesson:", error);
    }
    setLoading(false);
  }, [loadUserData]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const lessonId = urlParams.get('lesson');
    if (lessonId) {
      loadSpecificLesson(lessonId);
    } else {
      loadCurrentLesson();
    }
  }, [loadSpecificLesson, loadCurrentLesson]);

  const saveNotes = useCallback(async () => {
    if (!lesson || !user) {
      return;
    }

    // Allow saving empty notes to create the record
    setSaveStatus((prev) => ({ ...prev, notes: 'saving' }));
    try {
      if (userNotes && userNotes.id) {
        await UserNotes.update(userNotes.id, { notes_content: notesContent });
        setUserNotes(prev => ({ ...prev, notes_content: notesContent }));
      } else {
        const newNote = await UserNotes.create({
          lesson_id: lesson.id,
          user_email: user.email,
          notes_content: notesContent
        });
        setUserNotes(newNote);
      }
      setSaveStatus((prev) => ({ ...prev, notes: 'saved' }));
    } catch (error) {
      console.error("Error saving notes:", error);
      setSaveStatus((prev) => ({ ...prev, notes: 'error' }));
    }
  }, [lesson, user, userNotes, notesContent]);

  const saveReviewAnswers = useCallback(async () => {
    if (!lesson || !user || Object.keys(reviewAnswers).length === 0) {
      return;
    }

    setSaveStatus((prev) => ({ ...prev, review: 'saving' }));
    try {
      const progressPayload = {
        open_ended_answers: JSON.stringify(reviewAnswers),
        last_accessed: new Date().toISOString()
      };

      if (userProgress && userProgress.id) {
        await UserProgress.update(userProgress.id, progressPayload);
        setUserProgress(prev => ({ ...prev, ...progressPayload }));
      } else {
        const newProgress = await UserProgress.create({
          ...progressPayload,
          lesson_id: lesson.id,
          user_email: user.email,
          completed: false
        });
        setUserProgress(newProgress);
      }
      setSaveStatus((prev) => ({ ...prev, review: 'saved' }));
    } catch (error) {
      console.error("Error saving review answers:", error);
      setSaveStatus((prev) => ({ ...prev, review: 'error' }));
    }
  }, [lesson, user, userProgress, reviewAnswers]);

  // Auto-save for Notes - debounced
  useEffect(() => {
    // Skip if content hasn't changed from saved state
    if (userNotes && notesContent === userNotes.notes_content) return;
    // Skip if there's no content and no existing note
    if (!userNotes && notesContent.trim() === '') return;

    setSaveStatus(prev => ({ ...prev, notes: 'unsaved' }));

    if (notesSaveTimeout.current) {
      clearTimeout(notesSaveTimeout.current);
    }

    notesSaveTimeout.current = setTimeout(() => {
      saveNotes();
    }, 2000);

    return () => {
      if (notesSaveTimeout.current) {
        clearTimeout(notesSaveTimeout.current);
      }
    };
  }, [notesContent, userNotes, saveNotes]);

  // Auto-save for Review Answers - debounced
  useEffect(() => {
    if (Object.keys(reviewAnswers).length === 0) return;
    
    // Check if answers have changed from saved state
    let hasChanged = true;
    if (userProgress?.open_ended_answers) {
      try {
        const savedAnswers = JSON.parse(userProgress.open_ended_answers);
        hasChanged = JSON.stringify(reviewAnswers) !== JSON.stringify(savedAnswers);
      } catch (e) {
        hasChanged = true;
      }
    }

    if (!hasChanged) return;

    setSaveStatus(prev => ({ ...prev, review: 'unsaved' }));

    if (reviewSaveTimeout.current) {
      clearTimeout(reviewSaveTimeout.current);
    }

    reviewSaveTimeout.current = setTimeout(() => {
      saveReviewAnswers();
    }, 2000);

    return () => {
      if (reviewSaveTimeout.current) {
        clearTimeout(reviewSaveTimeout.current);
      }
    };
  }, [reviewAnswers, userProgress, saveReviewAnswers]);

  useEffect(() => {
    const sectionEl = document.getElementById('lesson-section-content');
    if (sectionEl) {
      sectionEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentSection]);

  const handlePlayAudio = () => {
    if (!lesson) return;

    const isCurrentLessonAudio = currentAudioMetadata?.lessonId === lesson.id;

    if (isCurrentLessonAudio) {
      togglePlay();
    } else {
      const audioConfig = {
        title: lesson.title,
        lessonId: lesson.id,
        userProgress: userProgress
      };

      if (lesson.audio_url && lesson.audio_url.trim()) {
        audioConfig.type = 'url';
        audioConfig.url = lesson.audio_url;
      } else {
        audioConfig.type = 'tts';
        audioConfig.lesson = lesson;
        audioConfig.title += ' (Text-to-Speech)';
      }
      setupAudio(audioConfig);
    }
  };

  const handleScriptureClick = async (reference) => {
    setSelectedScripture(reference);
    setShowScriptureModal(true);
  };

  const submitQuiz = async (submittedAnswers) => {
    if (!lesson || !user) {
      console.error("Missing lesson or user data");
      alert("Error: Missing lesson or user data. Please refresh the page and try again.");
      return;
    }

    let score = 0;
    lesson.quiz_questions?.forEach((question, index) => {
      if (submittedAnswers[index] === question.correct_answer) {
        score++;
      }
    });

    const percentage = lesson.quiz_questions?.length > 0 ?
      score / lesson.quiz_questions.length * 100 :
      100;

    try {
      const progressData = {
        quiz_answers: submittedAnswers,
        quiz_score: percentage,
        completed: percentage >= 70,
        last_accessed: new Date().toISOString()
      };

      if (userProgress && userProgress.id) {
        await UserProgress.update(userProgress.id, progressData);
      } else {
        await UserProgress.create({
          ...progressData,
          lesson_id: lesson.id,
          user_email: user.email
        });
      }

      if (percentage >= 70) {
        // Update both counters when lesson is completed
        await User.updateMyUserData({
          total_lessons_completed: (user.total_lessons_completed || 0) + 1,
          lessons_completed_count: (user.lessons_completed_count || 0) + 1
        });
      }

      setShowQuiz(false);
      alert(`Quiz completed! You scored ${Math.round(percentage)}%. ${percentage >= 70 ? 'Lesson marked as complete!' : 'Try again to complete the lesson.'}`);
      
      setTimeout(() => {
        navigate(createPageUrl("Dashboard"));
      }, 100);
      
    } catch (error) {
      console.error("Error submitting quiz:", error);
      alert("There was an error saving your quiz results. Please try again. Error: " + (error.message || error));
    }
  };

  const addHighlight = async (color, selection) => {
    if (!lesson || !user || !selection) return;

    try {
      const newHighlight = await UserHighlight.create({
        lesson_id: lesson.id,
        user_email: user.email,
        section_id: currentSection,
        text_content: selection.text,
        start_offset: selection.startOffset,
        end_offset: selection.endOffset,
        color: color
      });
      setHighlights((prev) => [...prev, newHighlight]);
    } catch (error) {
      console.error("Error adding highlight:", error);
    }
  };

  const removeHighlight = async (highlightId) => {
    if (!highlightId) return;

    try {
      await UserHighlight.delete(highlightId);
      setHighlights((prev) => prev.filter(h => h.id !== highlightId));
    } catch (error) {
      console.error("Error removing highlight:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>);

  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">No Lesson Available</h2>
            <p className="text-slate-600 mb-4">There are no lessons available at this time.</p>
            <Button onClick={() => navigate(createPageUrl("Dashboard"))} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>);

  }

  const sections = [
    { id: 'introduction', title: 'Introduction', content: lesson.introduction },
    { id: 'section_1', title: 'Section 1', content: lesson.section_1 },
    { id: 'section_2', title: 'Section 2', content: lesson.section_2 },
    { id: 'section_3', title: 'Section 3', content: lesson.section_3 },
    { id: 'section_4', title: 'Section 4', content: lesson.section_4 },
    { id: 'section_5', title: 'Section 5', content: lesson.section_5 }
  ].filter((section) => section.content);

  const currentSectionIndex = sections.findIndex((s) => s.id === currentSection);
  const currentSectionData = sections[currentSectionIndex];

  // Mobile Navigation Component
  const MobileNavigation = () =>
    <div className="space-y-1">
      {sections.map((section) =>
        <button
          key={section.id}
          onClick={() => {
            setCurrentSection(section.id);
            setShowMobileSidebar(false);
            // Scroll to top when changing sections
            document.getElementById('lesson-section-content')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors rounded-lg ${currentSection === section.id ?
            'bg-blue-50 text-blue-700' :
            'text-slate-600 hover:bg-slate-50'}`
          }>

          {section.title}
        </button>
      )}
    </div>;


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 pb-20">
      <div className="sticky top-0 bg-white/95 backdrop-blur-lg border-b border-slate-200 z-20 px-4 py-3">
        {/* Single row layout with lesson info aligned with buttons */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(createPageUrl("Dashboard"))}
            className="flex-shrink-0 border-slate-200 text-slate-700 hover:bg-slate-100">

            <ArrowLeft className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Dashboard</span>
          </Button>

          {/* Centered lesson info */}
          <div className="flex-1 text-center px-4">
            <Badge className="mb-1 bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-0.5">
              Lesson {lesson.week_number}
            </Badge>
            <h1 className="text-lg sm:text-xl font-bold text-slate-800 leading-tight">
              {lesson.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handlePlayAudio} size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
              {currentAudioMetadata?.lessonId === lesson.id && isPlaying ?
                <Pause className="w-4 h-4 sm:mr-2" /> :
                <Play className="w-4 h-4 sm:mr-2" />
              }
              <span className="hidden sm:inline">
                {currentAudioMetadata?.lessonId === lesson.id ?
                  isPlaying ? 'Pause' : 'Resume' :
                  lesson.audio_url && lesson.audio_url.trim() ? 'Play Audio' : 'Listen (TTS)'
                }
              </span>
            </Button>
            {/* Mobile Menu Trigger */}
            <Sheet open={showMobileSidebar} onOpenChange={setShowMobileSidebar}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden border-slate-200">
                  <Menu className="w-4 h-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 bg-white">
                <SheetHeader>
                  <SheetTitle className="text-slate-800">Lesson Sections</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <MobileNavigation />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <div id="main-content-area" className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-6 space-y-6">

        {currentSection === 'introduction' && lesson.memory_verse &&
          <Card className="mx-auto my-4 max-w-2xl rounded-lg shadow-sm border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <Quote className="w-5 h-5 text-purple-600 mt-1 flex-shrink-0" />
                <p className="text-base sm:text-lg italic text-slate-700 leading-relaxed">
                  {lesson.memory_verse}
                </p>
              </div>
            </CardContent>
          </Card>
        }

        {/* Scripture References - Mobile Responsive */}
        {currentSection === 'introduction' && lesson.scripture_references && lesson.scripture_references.length > 0 &&
          <Card className="bg-white/90 backdrop-blur-sm w-full max-w-full border-slate-200">
            <CardHeader className="pb-4">
              <CardTitle className="tracking-tight text-lg font-semibold text-slate-800">Text(s)

              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {lesson.scripture_references.map((reference, index) =>
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => handleScriptureClick(reference)}
                    className="hover:bg-blue-50 hover:border-blue-300 text-sm border-slate-200 text-slate-700">

                    {reference}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        }

        {/* Main Content Layout - Responsive */}
        <div className="grid lg:grid-cols-4 gap-6 w-full max-w-full">
          {/* Desktop Navigation Sidebar */}
          <div className="lg:col-span-1 hidden lg:block">
            <Card className="bg-white/90 backdrop-blur-sm sticky top-24 border-slate-200">
              <CardHeader>
                <CardTitle className="text-sm font-semibold text-slate-700">
                  Lesson Sections
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-1">
                  {sections.map((section) =>
                    <button
                      key={section.id}
                      onClick={() => {
                        setCurrentSection(section.id);
                        // Scroll to top when changing sections
                        document.getElementById('lesson-section-content')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors ${currentSection === section.id ?
                        'bg-blue-50 text-blue-700 border-r-2 border-blue-500' :
                        'text-slate-600 hover:bg-slate-50'}`
                      }>

                      {section.title}
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6 w-full max-w-full">
            <div id="lesson-section-content" className="w-full max-w-full scroll-mt-24">
              <LessonContent
                section={currentSectionData}
                onScriptureClick={handleScriptureClick}
                onHighlight={addHighlight}
                onRemoveHighlight={removeHighlight}
                highlights={highlights.filter((h) => h.section_id === currentSectionData.id)}
              />
            </div>

            {/* Mobile-Optimized Navigation */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/90 backdrop-blur-sm rounded-lg p-4 w-full border-slate-200">
              {/* Previous */}
              <Button
                variant="outline"
                onClick={() => {
                  if (currentSectionIndex > 0) {
                    setCurrentSection(sections[currentSectionIndex - 1].id);
                  }
                }}
                disabled={currentSectionIndex === 0}
                className="w-full sm:w-auto border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>

              <span className="text-sm text-slate-500 font-medium">
                {currentSectionIndex + 1} of {sections.length}
              </span>

              {/* Next */}
              <Button
                onClick={() => {
                  if (currentSectionIndex < sections.length - 1) {
                    setCurrentSection(sections[currentSectionIndex + 1].id);
                  } else {
                    // Scroll to review section when done
                    document.getElementById('review-questions')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }
                }}
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
              >
                {currentSectionIndex === sections.length - 1 ? 'Finish Reading' : 'Next'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

          </div>
        </div>

        {/* Review Questions Section - Mobile Optimized */}
        {lesson.questions_for_review && 
         (Array.isArray(lesson.questions_for_review) ? lesson.questions_for_review.length > 0 : lesson.questions_for_review.trim() !== '') &&
          <div className="w-full max-w-full" id="review-questions">
            <ReviewQuestions
              questionsText={lesson.questions_for_review}
              answers={reviewAnswers}
              onAnswerChange={setReviewAnswers}
              onSave={saveReviewAnswers}
              saveStatus={saveStatus.review} />

          </div>
        }

        {/* Quiz Button - Mobile Optimized */}
        {lesson.quiz_questions && lesson.quiz_questions.length > 0 &&
          <div className="text-center w-full">
            <Button
              size="lg"
              onClick={() => setShowQuiz(true)}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white">

              Take Lesson Quiz
            </Button>
          </div>
        }

        {/* Notes Section - Mobile Optimized */}
        <div className="w-full max-w-full">
          <NotesEditor
            notesContent={notesContent}
            onNotesChange={setNotesContent}
            onSave={saveNotes}
            saveStatus={saveStatus.notes} />

        </div>

        {/* Scripture Modal - Mobile Optimized */}
        <ScriptureModal
          isOpen={showScriptureModal}
          onClose={() => setShowScriptureModal(false)}
          reference={selectedScripture} // Pass the reference string
          user={user} // Pass the user object for preferred Bible version
          cachedScriptures={lesson?.cached_scriptures || {}} // Pass cached scriptures for faster lookup
        />

        {/* Quiz Modal */}
        {showQuiz && lesson.quiz_questions &&
          <QuizSection
            questions={lesson.quiz_questions}
            onQuizComplete={submitQuiz}
            onClose={() => setShowQuiz(false)} />

        }
      </div>
    </div>);

}