
import React, { useState, useEffect } from "react";
import { Lesson } from "@/entities/Lesson";
import { User } from "@/entities/User";
import { UploadFile } from "@/integrations/Core";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Upload,
  Save,
  FileText,
  Calendar,
  CheckCircle2,
  Clock
} from "lucide-react";

import LessonForm from "../components/admin/LessonForm";
import QuizBuilder from "../components/admin/QuizBuilder";

export default function Admin() {
  const [lessons, setLessons] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);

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

      // Fetch lessons sorted by week_number
      const lessonData = await Lesson.list("week_number");
      setLessons(lessonData);
    } catch (error) {
      console.error("Error loading data:", error);
    }
    setLoading(false);
  };

  const handleSaveLesson = async (lessonData) => {
    try {
      if (editingLesson) {
        await Lesson.update(editingLesson.id, lessonData);
      } else {
        await Lesson.create(lessonData);
      }
      
      setShowForm(false);
      setEditingLesson(null);
      loadData();
    } catch (error) {
      console.error("Error saving lesson:", error);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800">
              Lesson Management
            </h1>
            <p className="text-slate-600 mt-2">
              Create and manage Bible study lessons for your students
            </p>
          </div>
          <Button 
            onClick={() => setShowForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white w-full md:w-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Lesson
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Lessons</p>
                  <p className="text-2xl sm:text-3xl font-bold text-blue-600">{lessons.length}</p>
                </div>
                <FileText className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Published</p>
                  <p className="text-2xl sm:text-3xl font-bold text-green-600">
                    {lessons.filter(l => l.is_published).length}
                  </p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Draft</p>
                  <p className="text-2xl sm:text-3xl font-bold text-orange-600">
                    {lessons.filter(l => !l.is_published).length}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lessons List */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-slate-800">
              All Lessons
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lessons.map((lesson) => (
                <div 
                  key={lesson.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors"
                >
                  <div className="flex-1 w-full">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <Badge variant="secondary">
                        Lesson {lesson.week_number}
                      </Badge>
                      <Badge 
                        className={lesson.is_published 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-orange-100 text-orange-800'
                        }
                      >
                        {lesson.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-slate-800 text-lg">
                      {lesson.title}
                    </h3>
                    <p className="text-slate-600 text-sm mt-1 truncate">
                      {lesson.memory_verse}
                    </p>
                    {lesson.publish_date && (
                      <p className="text-slate-500 text-xs mt-2">
                        <Calendar className="w-3 h-3 inline mr-1" />
                        Publish date: {new Date(lesson.publish_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={lesson.is_published}
                        onCheckedChange={() => togglePublishStatus(lesson)}
                        id={`publish-${lesson.id}`}
                      />
                      <Label htmlFor={`publish-${lesson.id}`} className="text-sm text-slate-600 hidden sm:block">
                        {lesson.is_published ? 'Published' : 'Draft'}
                      </Label>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEditLesson(lesson)}
                      className="border-slate-200 hover:bg-slate-100"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteLesson(lesson.id)}
                      className="text-red-600 hover:text-red-700 border-slate-200 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              
              {lessons.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-slate-600 mb-2">
                    No lessons yet
                  </h3>
                  <p className="text-slate-500 mb-4">
                    Create your first Bible study lesson to get started
                  </p>
                  <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto">
                    Create First Lesson
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Lesson Form Modal */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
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
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
