
import React, { useState, useEffect } from "react";
import { UserNotes } from "@/entities/UserNotes";
import { Lesson } from "@/entities/Lesson";
import { User } from "@/entities/User";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PenTool, Trash2, Save, X, Edit, Loader2 } from "lucide-react";
import ReactQuill from "react-quill";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const modules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{'list': 'ordered'}, {'list': 'bullet'}],
    ['clean']
  ],
};

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingNote, setEditingNote] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editorContent, setEditorContent] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const currentUser = await User.me();
      const userNotes = await UserNotes.filter({ user_email: currentUser.email }, "-updated_date");
      const allLessons = await Lesson.list();
      setNotes(userNotes);
      setLessons(allLessons);
    } catch (error) {
      console.error("Error loading notes:", error);
    }
    setLoading(false);
  };
  
  const getLessonTitle = (lessonId) => {
    const lesson = lessons.find(l => l.id === lessonId);
    return lesson ? `Lesson ${lesson.week_number}: ${lesson.title}` : "Unknown Lesson";
  };

  const handleEdit = (note) => {
    setEditingNote(note);
    setEditorContent(note.notes_content);
    setShowEditor(true);
  };

  const handleSave = async () => {
    if (!editingNote) return;
    try {
      await UserNotes.update(editingNote.id, { notes_content: editorContent });
      setShowEditor(false);
      setEditingNote(null);
      loadData();
    } catch (error) {
      console.error("Error saving note:", error);
    }
  };

  const handleDelete = async (noteId) => {
    if (window.confirm("Are you sure you want to delete this note? This action cannot be undone.")) {
      try {
        await UserNotes.delete(noteId);
        loadData();
      } catch (error) {
        console.error("Error deleting note:", error);
      }
    }
  };

  const stripHtml = (html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent || "";
  }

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
          <h1 className="text-4xl font-bold text-slate-800">My Notes</h1>
          <p className="text-lg text-slate-600 mt-2">All your thoughts and reflections in one place.</p>
        </div>

        <div className="space-y-6">
          {notes.length === 0 ? (
            <Card className="text-center p-12">
              <CardTitle>No Notes Yet</CardTitle>
              <CardContent className="mt-4">
                <p className="text-slate-600">Start a lesson to begin taking notes.</p>
              </CardContent>
            </Card>
          ) : (
            notes.map(note => (
              <Card key={note.id} className="bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                    <div className="flex-1">
                      <CardTitle>{getLessonTitle(note.lesson_id)}</CardTitle>
                      <p className="text-sm text-slate-500 mt-1">
                        Last updated on {new Date(note.updated_date).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2 self-start sm:self-center flex-shrink-0">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(note)} className="border-slate-200 hover:bg-slate-100">
                        <Edit className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Edit</span>
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => handleDelete(note.id)}>
                        <Trash2 className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Delete</span>
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div 
                    className="prose prose-slate max-w-none text-sm max-h-24 overflow-hidden relative"
                  >
                    <div dangerouslySetInnerHTML={{ __html: note.notes_content }} />
                    <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-white to-transparent" />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <Dialog open={showEditor} onOpenChange={setShowEditor}>
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>Edit Note for {editingNote ? getLessonTitle(editingNote.lesson_id) : ''}</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <ReactQuill
                theme="snow"
                value={editorContent}
                onChange={setEditorContent}
                modules={modules}
                className="[&_.ql-container]:min-h-[300px]"
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowEditor(false)} className="border-slate-200 hover:bg-slate-100">
                <X className="w-4 h-4 mr-2" /> Cancel
              </Button>
              <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Save className="w-4 h-4 mr-2" /> Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
