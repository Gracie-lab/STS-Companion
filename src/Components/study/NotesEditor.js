
import React from "react";
import ReactQuill from "react-quill";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PenTool, Save, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

const modules = {
  toolbar: [
    [{ 'header': [1, 2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{'list': 'ordered'}, {'list': 'bullet'}],
    ['clean']
  ],
};

export default function NotesEditor({ notesContent, onNotesChange, onSave, saveStatus }) {
  return (
    <Card className="bg-white/90 backdrop-blur-sm shadow-lg w-full max-w-full border-slate-200">
      <CardHeader>
        <div className="flex flex-col gap-4">
          <CardTitle className="text-xl font-bold text-slate-800 flex items-center gap-3">
            <PenTool className="w-5 h-5 text-blue-600" />
            My Notes & Questions
          </CardTitle>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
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
            <Button 
              onClick={onSave} 
              size="sm" 
              disabled={saveStatus === 'saving' || saveStatus === 'saved'}
              className="w-full sm:w-auto"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Notes
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="w-full max-w-full">
        <div className="bg-white rounded-lg overflow-hidden border border-slate-200 w-full">
          <ReactQuill
            theme="snow"
            value={notesContent}
            onChange={onNotesChange}
            modules={modules}
            className="[&_.ql-container]:min-h-[200px] [&_.ql-container]:text-base [&_.ql-container]:leading-relaxed [&_.ql-toolbar]:text-sm [&_.ql-editor]:p-4 w-full"
            placeholder="Type your notes and questions here..."
          />
        </div>
        <p className="text-sm text-slate-500 mt-3">
          Your notes are private and will be saved to your account.
        </p>
      </CardContent>
    </Card>
  );
}
