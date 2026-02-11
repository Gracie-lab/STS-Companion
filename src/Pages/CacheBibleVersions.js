import React, { useState } from "react";
import { Lesson } from "@/entities/Lesson";
import { User } from "@/entities/User";
import { InvokeLLM } from "@/integrations/Core";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  BookOpen, 
  Play, 
  Pause, 
  CheckCircle2, 
  AlertCircle, 
  Loader2,
  Download
} from "lucide-react";
import { extractAllScriptureReferences } from "../components/utils/bibleParser";

const BIBLE_VERSIONS = ["KJV", "ESV", "NIV", "NKJV", "NLT"];

export default function CacheBibleVersions() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("");
  const [progress, setProgress] = useState({
    currentLesson: 0,
    totalLessons: 0,
    currentReference: 0,
    totalReferences: 0,
    currentVersion: 0,
    totalVersions: 5,
    overallProgress: 0
  });
  const [results, setResults] = useState({
    processed: 0,
    errors: 0,
    cached: 0
  });
  const [logs, setLogs] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  React.useEffect(() => {
    checkAdminAuth();
  }, []);

  const checkAdminAuth = async () => {
    try {
      const user = await User.me();
      setIsAdmin(user.role === 'admin');
    } catch (error) {
      setIsAdmin(false);
    }
    setCheckingAuth(false);
  };

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, message, type }]);
  };

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  const cacheBibleVersionsForAllLessons = async () => {
    setIsProcessing(true);
    setIsPaused(false);
    setLogs([]);
    setResults({ processed: 0, errors: 0, cached: 0 });
    
    addLog("Starting retroactive Bible version caching process...", 'info');

    try {
      // Step 1: Retrieve all lessons
      addLog("Fetching all lessons from database...", 'info');
      const allLessons = await Lesson.list();
      addLog(`Found ${allLessons.length} lessons to process`, 'success');

      setProgress(prev => ({ 
        ...prev, 
        totalLessons: allLessons.length,
        currentLesson: 0
      }));

      // Step 2: Process each lesson
      for (let lessonIndex = 0; lessonIndex < allLessons.length; lessonIndex++) {
        if (isPaused) {
          addLog("Process paused by user", 'warning');
          return;
        }

        const lesson = allLessons[lessonIndex];
        
        setProgress(prev => ({ ...prev, currentLesson: lessonIndex + 1 }));
        setCurrentStatus(`Processing Lesson ${lesson.week_number}: ${lesson.title}`);
        addLog(`Processing Lesson ${lesson.week_number}: ${lesson.title}`, 'info');

        try {
          // Step 3: Extract all unique scripture references
          const allReferences = extractAllScriptureReferences(lesson);
          addLog(`Found ${allReferences.length} unique references in lesson ${lesson.week_number}`, 'info');

          if (allReferences.length === 0) {
            addLog(`No scripture references found in lesson ${lesson.week_number}, skipping`, 'warning');
            continue;
          }

          setProgress(prev => ({ 
            ...prev, 
            totalReferences: allReferences.length,
            currentReference: 0
          }));

          // Step 4: Initialize new cache structure
          const newCacheStructure = {};

          // Step 5: Iterate through references and versions
          for (let refIndex = 0; refIndex < allReferences.length; refIndex++) {
            if (isPaused) {
              addLog("Process paused by user", 'warning');
              return;
            }

            const reference = allReferences[refIndex];
            setProgress(prev => ({ ...prev, currentReference: refIndex + 1 }));
            setCurrentStatus(`Lesson ${lesson.week_number} - Processing ${reference}`);

            newCacheStructure[reference] = {};

            for (let versionIndex = 0; versionIndex < BIBLE_VERSIONS.length; versionIndex++) {
              if (isPaused) {
                addLog("Process paused by user", 'warning');
                return;
              }

              const version = BIBLE_VERSIONS[versionIndex];
              setProgress(prev => ({ ...prev, currentVersion: versionIndex + 1 }));
              setCurrentStatus(`Lesson ${lesson.week_number} - ${reference} (${version})`);

              try {
                addLog(`Fetching ${reference} in ${version}...`, 'info');
                
                const scriptureText = await InvokeLLM({
                  prompt: `Please provide the exact Bible text for ${reference} from the ${version} translation. Return ONLY the verse text without any commentary, URLs, links, or additional information. Do not include any website references or external links.`,
                  add_context_from_internet: false
                });

                newCacheStructure[reference][version] = scriptureText;
                setResults(prev => ({ ...prev, cached: prev.cached + 1 }));
                
                // Small delay to prevent overwhelming the API
                await delay(500);

              } catch (error) {
                console.error(`Error fetching ${reference} in ${version}:`, error);
                newCacheStructure[reference][version] = "Error fetching text.";
                setResults(prev => ({ ...prev, errors: prev.errors + 1 }));
                addLog(`Error fetching ${reference} in ${version}: ${error.message}`, 'error');
              }
            }
          }

          // Step 6: Update lesson entity
          addLog(`Updating lesson ${lesson.week_number} with cached scriptures...`, 'info');
          await Lesson.update(lesson.id, { cached_scriptures: newCacheStructure });
          addLog(`Successfully updated lesson ${lesson.week_number}`, 'success');
          
          setResults(prev => ({ ...prev, processed: prev.processed + 1 }));

          // Calculate overall progress
          const overallProgress = ((lessonIndex + 1) / allLessons.length) * 100;
          setProgress(prev => ({ ...prev, overallProgress }));

        } catch (error) {
          console.error(`Error processing lesson ${lesson.week_number}:`, error);
          addLog(`Error processing lesson ${lesson.week_number}: ${error.message}`, 'error');
          setResults(prev => ({ ...prev, errors: prev.errors + 1 }));
        }
      }

      addLog("Retroactive caching process completed successfully!", 'success');
      setCurrentStatus("Process completed");

    } catch (error) {
      console.error("Error in caching process:", error);
      addLog(`Fatal error in caching process: ${error.message}`, 'error');
    } finally {
      setIsProcessing(false);
      setIsPaused(false);
    }
  };

  const pauseProcess = () => {
    setIsPaused(true);
    addLog("Pause requested - will stop after current operation", 'warning');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">Access Denied</h2>
            <p className="text-slate-600">Administrator privileges required to access this tool.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800 mb-4">
            Bible Versions Cache Tool
          </h1>
          <p className="text-lg text-slate-600">
            Retroactively cache all Bible versions for existing lessons to enable instant loading
          </p>
        </div>

        {/* Warning Card */}
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Important Notice
            </CardTitle>
          </CardHeader>
          <CardContent className="text-amber-700 space-y-2">
            <p>This process will:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Process all existing lessons in the database</li>
              <li>Fetch scripture text for 5 Bible versions (KJV, ESV, NIV, NKJV, NLT)</li>
              <li>Take a considerable amount of time due to API calls</li>
              <li>Update lesson records with cached scripture data</li>
            </ul>
            <p className="font-semibold mt-3">
              This is a one-time process that will significantly improve user experience.
            </p>
          </CardContent>
        </Card>

        {/* Progress and Status */}
        {isProcessing && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">Overall Progress</span>
                  <span className="text-sm text-slate-600">
                    {progress.currentLesson} / {progress.totalLessons} lessons
                  </span>
                </div>
                <Progress value={progress.overallProgress} className="h-2" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{results.processed}</div>
                  <div className="text-sm text-blue-700">Lessons Processed</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{results.cached}</div>
                  <div className="text-sm text-green-700">Verses Cached</div>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{results.errors}</div>
                  <div className="text-sm text-red-700">Errors</div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-sm text-slate-600 mb-2">{currentStatus}</p>
                <Button
                  variant="outline"
                  onClick={pauseProcess}
                  disabled={isPaused}
                  className="border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  <Pause className="w-4 h-4 mr-2" />
                  {isPaused ? 'Pausing...' : 'Pause Process'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Process Control</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button
                onClick={cacheBibleVersionsForAllLessons}
                disabled={isProcessing}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Play className="w-4 h-4 mr-2" />
                {isProcessing ? 'Processing...' : 'Start Caching Process'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Logs */}
        {logs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Process Logs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {logs.map((log, index) => (
                  <div key={index} className="flex items-start gap-3 text-sm">
                    <span className="text-slate-500 font-mono text-xs mt-0.5">
                      {log.timestamp}
                    </span>
                    <Badge
                      variant={
                        log.type === 'error' ? 'destructive' :
                        log.type === 'success' ? 'default' :
                        log.type === 'warning' ? 'secondary' : 'outline'
                      }
                      className="text-xs"
                    >
                      {log.type}
                    </Badge>
                    <span className="flex-1">{log.message}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}