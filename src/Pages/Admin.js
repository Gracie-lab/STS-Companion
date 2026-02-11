import React, { useState, useEffect } from "react";
import { Lesson } from "@/entities/Lesson";
import { User } from "@/entities/User";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Plus, 
  Edit, 
  Trash2, 
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  BookOpen,
  Users,
  Loader2, // Added Loader2 icon
  AlertCircle // Added AlertCircle icon
} from "lucide-react";

import LessonForm from "../components/admin/LessonForm";
import BulkUploadModal from "../components/admin/BulkUploadModal";

export default function Admin() {
  const [lessons, setLessons] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  // New state for tracking scripture caching across lessons
  const [cachingStatuses, setCachingStatuses] = useState({}); // { lessonId: { status: 'caching' | 'completed' | 'error', progress: string, startTime: number, endTime?: number } }

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      if (currentUser.role !== 'admin') {
        return;
      }

      const lessonData = await Lesson.list("week_number");
      setLessons(lessonData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setLoading(false);
  };

  // Function to update caching status from child components
  const updateCachingStatus = (lessonId, status, progress = "") => {
    setCachingStatuses(prev => {
      const newStatusEntry = {
        status,
        progress,
        startTime: status === 'caching' ? Date.now() : prev[lessonId]?.startTime,
        endTime: (status === 'completed' || status === 'error') ? Date.now() : null
      };

      // Auto-remove completed or error statuses after 30 seconds
      if (status === 'completed' || status === 'error') {
        setTimeout(() => {
          setCachingStatuses(currentPrev => {
            const newStatuses = { ...currentPrev };
            // Only delete if it's still the same status we set, avoiding deleting new caching processes
            if (newStatuses[lessonId]?.status === status && newStatuses[lessonId]?.endTime === newStatusEntry.endTime) {
              delete newStatuses[lessonId];
            }
            return newStatuses;
          });
        }, 30000);
      }
      return {
        ...prev,
        [lessonId]: newStatusEntry
      };
    });
  };

  const handleSaveLesson = async (lessonData) => {
    try {
      let savedLesson;
      if (editingLesson) {
        // The onSave function in the form passes the *full* lesson object.
        // The background cacher will pass the ID and the data object.
        // This function only handles the form submission case.
        await Lesson.update(editingLesson.id, lessonData);
        // Return the updated lesson with ID for caching
        savedLesson = { ...lessonData, id: editingLesson.id };
      } else {
        const newLesson = await Lesson.create(lessonData);
        // Return the newly created lesson with ID for caching
        savedLesson = newLesson;
      }
      
      setShowForm(false);
      setEditingLesson(null);
      loadData(); // Reload all lessons to reflect changes
      
      // Return the saved lesson for caching (LessonForm will use this ID)
      return savedLesson;
    } catch (error) {
      console.error("Error saving lesson:", error);
      throw error;
    }
  };

  const handleEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setShowForm(true);
  };

  const handleDeleteLesson = async (lessonId) => {
    if (confirm("Are you sure you want to delete this lesson?")) {
      try {
        await Lesson.delete(lessonId);
        // Remove from caching statuses if it exists
        setCachingStatuses(prev => {
          const newStatuses = { ...prev };
          delete newStatuses[lessonId];
          return newStatuses;
        });
        loadData();
      } catch (error) {
        console.error("Error deleting lesson:", error);
      }
    }
  };

  const togglePublishStatus = async (lesson) => {
    try {
      await Lesson.update(lesson.id, { 
        is_published: !lesson.is_published 
      });
      loadData();
    } catch (error) {
      console.error("Error updating lesson:", error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Helper function to calculate elapsed time for caching processes
  const getElapsedTime = (startTime) => {
    if (!startTime) return '';
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Access Denied</h2>
            <p className="text-slate-600">You need administrator privileges to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const publishedCount = lessons.filter(l => l.is_published).length;
  const draftCount = lessons.filter(l => !l.is_published).length;
  // Calculate active caching processes for the stats card
  const activeCachingProcesses = Object.keys(cachingStatuses).filter(id => cachingStatuses[id].status === 'caching');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
                <BookOpen className="w-8 h-8 text-blue-600" />
                Lesson Management
              </h1>
              <p className="text-slate-600 mt-2">
                Create, edit, and manage Bible study lessons for your students
              </p>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={() => setShowBulkUpload(true)}
                size="lg"
                variant="outline"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <Loader2 className="w-5 h-5 mr-2" />
                Upload Study
              </Button>
              <Button 
                onClick={() => setShowForm(true)}
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Lesson
              </Button>
            </div>
          </div>
        </div>

        {/* Scripture Caching Status - Only show if there are any caching statuses */}
        {Object.keys(cachingStatuses).length > 0 && (
          <Card className="bg-white shadow-lg border-slate-200">
            <CardHeader className="border-b bg-slate-50">
              <CardTitle className="text-lg font-bold text-slate-800 flex items-center gap-3">
                <Clock className="w-5 h-5 text-blue-600" />
                Scripture Caching Status ({activeCachingProcesses.length} active)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-3">
                {Object.entries(cachingStatuses).map(([lessonId, status]) => {
                  const lesson = lessons.find(l => l.id === lessonId);
                  const lessonTitle = lesson ? `Lesson ${lesson.week_number}: ${lesson.title}` : `Lesson ID: ${lessonId}`;
                  
                  return (
                    <div key={lessonId} className={`p-4 rounded-lg border-2 ${
                      status.status === 'caching' ? 'border-blue-200 bg-blue-50' :
                      status.status === 'completed' ? 'border-green-200 bg-green-50' :
                      'border-red-200 bg-red-50'
                    }`}>
                      <div className="flex items-center gap-3">
                        {status.status === 'caching' && <Loader2 className="w-5 h-5 animate-spin text-blue-600" />}
                        {status.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                        {status.status === 'error' && <AlertCircle className="w-5 h-5 text-red-600" />}
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className={`font-medium ${
                              status.status === 'caching' ? 'text-blue-800' :
                              status.status === 'completed' ? 'text-green-800' :
                              'text-red-800'
                            }`}>
                              {lessonTitle}
                            </p>
                            {status.status === 'caching' && (
                              <span className="text-sm text-blue-600 font-mono">
                                {getElapsedTime(status.startTime)}
                              </span>
                            )}
                          </div>
                          <p className={`text-sm ${
                            status.status === 'caching' ? 'text-blue-600' :
                            status.status === 'completed' ? 'text-green-600' :
                            'text-red-600'
                          }`}>
                            {status.status === 'caching' ? 'Caching scriptures...' :
                             status.status === 'completed' ? 'Scripture caching completed' :
                             'Scripture caching failed'}
                          </p>
                          {status.progress && (
                            <p className="text-xs text-slate-600 mt-1">
                              {status.progress}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">Total Lessons</p>
                  <p className="text-3xl font-bold text-blue-700">{lessons.length}</p>
                </div>
                <FileText className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600">Published</p>
                  <p className="text-3xl font-bold text-green-700">{publishedCount}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-50 to-orange-100 border-amber-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-600">Drafts</p>
                  <p className="text-3xl font-bold text-amber-700">{draftCount}</p>
                </div>
                <Clock className="w-8 h-8 text-amber-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-indigo-100 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600">Caching Active</p>
                  <p className="text-3xl font-bold text-purple-700">{activeCachingProcesses.length}</p>
                </div>
                <Loader2 className={`w-8 h-8 text-purple-500 ${activeCachingProcesses.length > 0 ? 'animate-spin' : ''}`} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lessons Table */}
        <Card className="bg-white shadow-lg border-slate-200">
          <CardHeader className="border-b bg-slate-50">
            <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-3">
              <FileText className="w-5 h-5 text-slate-600" />
              All Lessons ({lessons.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {lessons.length === 0 ? (
              <div className="text-center py-16">
                <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-600 mb-2">
                  No lessons yet
                </h3>
                <p className="text-slate-500 mb-6 max-w-md mx-auto">
                  Create your first Bible study lesson to get started with your curriculum
                </p>
                <Button onClick={() => setShowForm(true)} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white">
                  <Plus className="w-5 h-5 mr-2" />
                  Create First Lesson
                </Button>
              </div>
            ) : (
              <div className="overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-slate-200">
                      <TableHead className="w-20 text-center">Week</TableHead>
                      <TableHead className="min-w-[300px]">Title & Details</TableHead>
                      <TableHead className="w-32 text-center">Status</TableHead>
                      <TableHead className="w-32 text-center">Quiz</TableHead>
                      <TableHead className="w-32 text-center">Audio</TableHead>
                      <TableHead className="w-40 text-center">Publish Date</TableHead>
                      <TableHead className="w-48 text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lessons.map((lesson) => (
                      <TableRow 
                        key={lesson.id} 
                        className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                      >
                        <TableCell className="text-center">
                          <Badge variant="outline" className="font-semibold">
                            {lesson.week_number}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <h3 className="font-semibold text-slate-800 mb-1">
                              {lesson.title}
                            </h3>
                            <p className="text-sm text-slate-600 mb-2 line-clamp-1">
                              {lesson.memory_verse}
                            </p>
                            {lesson.scripture_references && lesson.scripture_references.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {lesson.scripture_references.slice(0, 3).map((ref, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs bg-blue-50 text-blue-700">
                                    {ref}
                                  </Badge>
                                ))}
                                {lesson.scripture_references.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{lesson.scripture_references.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Switch
                              checked={lesson.is_published}
                              onCheckedChange={() => togglePublishStatus(lesson)}
                              size="sm"
                            />
                            <Badge 
                              className={lesson.is_published 
                                ? 'bg-green-100 text-green-800 border-green-300' 
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                              }
                            >
                              {lesson.is_published ? (
                                <>
                                  <Eye className="w-3 h-3 mr-1" />
                                  Published
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3 mr-1" />
                                  Draft
                                </>
                              )}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge 
                            variant={lesson.quiz_questions?.length > 0 ? 'default' : 'secondary'}
                            className={lesson.quiz_questions?.length > 0 ? 'bg-blue-100 text-blue-800' : ''}
                          >
                            {lesson.quiz_questions?.length || 0} questions
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge 
                            variant={lesson.audio_url ? 'default' : 'secondary'}
                            className={lesson.audio_url ? 'bg-purple-100 text-purple-800' : ''}
                          >
                            {lesson.audio_url ? 'Yes' : 'TTS'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center text-sm text-slate-600">
                          <div className="flex items-center justify-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(lesson.publish_date)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditLesson(lesson)}
                              className="border-slate-200 hover:bg-blue-50 hover:border-blue-300"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="text-red-600 hover:text-red-700 border-slate-200 hover:bg-red-50 hover:border-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Lesson Form Modal */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="sm:max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">
                {editingLesson ? 'Edit Lesson' : 'Create New Lesson'}
              </DialogTitle>
            </DialogHeader>
            <LessonForm
              lesson={editingLesson}
              onSave={handleSaveLesson}
              onCancel={() => {
                setShowForm(false);
                setEditingLesson(null);
              }}
              onCachingStatusChange={updateCachingStatus} // Pass the status updater to LessonForm
            />
          </DialogContent>
        </Dialog>

        {/* Bulk Upload Modal */}
        <BulkUploadModal
          isOpen={showBulkUpload}
          onClose={() => setShowBulkUpload(false)}
          onSuccess={loadData}
          onCachingStatusChange={updateCachingStatus}
        />
      </div>
    </div>
  );
}