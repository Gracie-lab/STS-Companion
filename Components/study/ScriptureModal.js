import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookOpen, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InvokeLLM } from "@/integrations/Core";

const BIBLE_VERSIONS = [
  { value: "KJV", label: "KJV", fullName: "King James Version" },
  { value: "ESV", label: "ESV", fullName: "English Standard Version" },
  { value: "NIV", label: "NIV", fullName: "New International Version" },
  { value: "NKJV", label: "NKJV", fullName: "New King James Version" },
  { value: "NLT", label: "NLT", fullName: "New Living Translation" }
];

export default function ScriptureModal({ isOpen, onClose, reference, cachedScriptures = {} }) {
  const [selectedVersion, setSelectedVersion] = useState("KJV");
  const [scriptureText, setScriptureText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && reference) {
      // Reset to KJV whenever a new reference is opened
      setSelectedVersion("KJV");
      loadScripture(reference, "KJV");
    }
  }, [isOpen, reference]);

  const loadScripture = async (ref, version) => {
    if (!ref || !version) return;

    // First, check if we have cached scripture for this reference and version
    const cachedText = cachedScriptures[ref]?.[version];
    
    if (cachedText) {
      // Instant loading from cache
      setScriptureText(cachedText);
      setIsLoading(false);
      return;
    }

    // Fallback to API call if not cached
    setIsLoading(true);
    setScriptureText("");
    
    try {
      const result = await InvokeLLM({
        prompt: `Please provide the exact Bible text for ${ref} from the ${version} translation. Return ONLY the verse text without any commentary, URLs, links, or additional information. Do not include any website references or external links.`,
        add_context_from_internet: false,
      });
      setScriptureText(result);
    } catch (error) {
      console.error("Error fetching scripture:", error);
      setScriptureText("Error loading scripture. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVersionChange = (newVersion) => {
    setSelectedVersion(newVersion);
    loadScripture(reference, newVersion);
  };

  const selectedVersionData = BIBLE_VERSIONS.find(v => v.value === selectedVersion);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-w-[96vw] max-h-[92vh] p-0 gap-0 m-2 sm:m-6">
        {/* Compact Header with Inline Version Selector */}
        <DialogHeader className="px-4 sm:px-6 py-4 sm:py-5 border-b bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-lg">
          <div className="flex items-center justify-between gap-3">
            {/* Title and Version Selector Combined */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 flex-shrink-0" />
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <DialogTitle className="text-lg sm:text-xl font-bold text-slate-800 truncate">
                  {reference}
                </DialogTitle>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <span className="text-sm text-slate-500">•</span>
                  <Select value={selectedVersion} onValueChange={handleVersionChange}>
                    <SelectTrigger className="h-8 w-auto min-w-[60px] bg-white/80 border-slate-300 hover:bg-white focus:border-blue-500 focus:ring-blue-500 text-sm font-medium">
                      <SelectValue className="text-blue-700">
                        {selectedVersionData?.label}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="min-w-[200px]">
                      {BIBLE_VERSIONS.map((version) => (
                        <SelectItem key={version.value} value={version.value} className="py-2">
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="font-semibold text-slate-800">{version.label}</span>
                            <span className="text-xs text-slate-500">{version.fullName}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>
        
        {/* Content Area - Optimized for Reading */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-6 min-h-[200px] max-h-[60vh]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-32 gap-3">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-sm text-slate-600">Loading scripture...</p>
            </div>
          ) : (
            <div className="prose prose-slate max-w-none">
              <p className="text-base sm:text-lg leading-relaxed text-slate-800 font-medium whitespace-pre-wrap mb-0">
                {scriptureText}
              </p>
            </div>
          )}
        </div>
        
        {/* Footer - Mobile Optimized */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-slate-50 border-t rounded-b-lg">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <BookOpen className="w-3 h-3" />
              <span className="hidden sm:inline">Tap outside or press Esc to close</span>
              <span className="sm:hidden">Tap outside to close</span>
            </div>
            
            {/* Desktop Close Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="hidden sm:flex border-slate-300 hover:bg-slate-100"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}