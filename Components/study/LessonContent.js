
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen } from "lucide-react";
import { findBibleReferences } from "../utils/bibleParser";

export default function LessonContent({ section, onScriptureClick }) {
  if (!section || !section.content) {
    return (
      <Card className="bg-white/90 backdrop-blur-sm w-full max-w-full border-slate-200">
        <CardContent className="p-8 text-center">
          <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600">Select a section to begin reading</p>
        </CardContent>
      </Card>
    );
  }

  const processContent = (content) => {
    const bibleRefs = findBibleReferences(content);
    
    if (bibleRefs.length === 0) {
      return content;
    }

    // Sort by start position (descending) to process from end to start
    bibleRefs.sort((a, b) => b.start - a.start);
    
    let processedContent = content;
    const result = [];
    let lastIndex = content.length;

    // Process references from end to start to maintain correct indices
    bibleRefs.forEach((ref, index) => {
      // Add text after this reference
      if (lastIndex > ref.end) {
        result.unshift(processedContent.slice(ref.end, lastIndex));
      }
      
      // Add the clickable reference
      result.unshift(
        <button
          key={`ref-${index}`}
          onClick={() => onScriptureClick(ref.text)}
          className="text-blue-600 hover:text-blue-800 underline font-medium transition-colors bg-blue-50 px-1 rounded hover:bg-blue-100"
        >
          {ref.text}
        </button>
      );
      
      lastIndex = ref.start;
    });

    // Add any remaining text at the beginning
    if (lastIndex > 0) {
      result.unshift(processedContent.slice(0, lastIndex));
    }

    return result;
  };

  return (
    <Card className="bg-white/90 backdrop-blur-sm shadow-lg w-full max-w-full border-slate-200">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-slate-800">
          {section.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="prose prose-slate max-w-none w-full">
        <div className="text-base sm:text-lg leading-relaxed text-slate-700 space-y-4 w-full">
          {section.content.split('\n\n').map((paragraph, index) => (
            <p key={index} className="mb-4 w-full break-words">
              {processContent(paragraph)}
            </p>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
