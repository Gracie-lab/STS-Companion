import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Zap, BookOpen, Award, Sparkles, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/test_00g16L8xv6Iw5YA3cc";

export default function Subscribe() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);

      // Check if returning from successful payment
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('success') === 'true') {
        setVerifying(true);
        // Verify subscription status with backend
        try {
          await base44.functions.verifySubscription({ user_email: currentUser.email });
          // Reload user data to get updated subscription status
          const updatedUser = await base44.auth.me();
          if (updatedUser.subscription_status === 'active') {
            // Redirect to dashboard
            navigate(createPageUrl('Dashboard'));
            return;
          }
        } catch (error) {
          console.error("Error verifying subscription:", error);
        }
        setVerifying(false);
      }

      // If already subscribed, redirect to dashboard
      if (currentUser.subscription_status === 'active') {
        navigate(createPageUrl('Dashboard'));
        return;
      }
    } catch (error) {
      console.error("Error loading user:", error);
    }
    setLoading(false);
  };

  if (loading || verifying) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          {verifying && <p className="text-slate-600">Verifying your subscription...</p>}
        </div>
      </div>
    );
  }

  const lessonsCompleted = user?.lessons_completed_count || 0;
  const isActive = user?.subscription_status === 'active';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-semibold mb-4">
            <Crown className="w-4 h-4" />
            Upgrade to Premium
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-3">
            Continue Your Bible Study Journey
          </h1>
          <p className="text-lg text-slate-600">
            You've completed {lessonsCompleted} free {lessonsCompleted === 1 ? 'study' : 'studies'}. Unlock unlimited access to continue growing in God's Word.
          </p>
        </div>

        {/* Pricing Card */}
        <Card className="border-2 border-blue-200 shadow-2xl bg-white mb-8">
          <CardHeader className="text-center pb-8 bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-t-lg">
            <div className="mx-auto mb-4 w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <CardTitle className="text-3xl font-bold mb-2">Premium Access</CardTitle>
            <CardDescription className="text-blue-100 text-lg">
              Full access to all Bible study lessons
            </CardDescription>
            <div className="mt-6">
              <span className="text-5xl font-bold">£2</span>
              <span className="text-blue-200 text-xl ml-2">/month</span>
            </div>
          </CardHeader>

          <CardContent className="pt-8 pb-8">
            <div className="grid gap-4 mb-8">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Unlimited Lesson Access</h3>
                  <p className="text-sm text-slate-600">Study all available Bible lessons at your own pace</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Audio Teachings</h3>
                  <p className="text-sm text-slate-600">Listen to pre-recorded audio or text-to-speech for every lesson</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Personal Notes & Highlights</h3>
                  <p className="text-sm text-slate-600">Take notes and highlight key passages in your studies</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Interactive Quizzes</h3>
                  <p className="text-sm text-slate-600">Test your knowledge and track your progress</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Progress Tracking</h3>
                  <p className="text-sm text-slate-600">Monitor your study progress and achievements</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">Cancel Anytime</h3>
                  <p className="text-sm text-slate-600">No long-term commitment required</p>
                </div>
              </div>
            </div>

            <a
              href={`${STRIPE_PAYMENT_LINK}?client_reference_id=${user?.email}&success_url=${window.location.origin}${createPageUrl('Subscribe')}?success=true`}
              className="block w-full"
            >
              <Button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-6 text-lg shadow-lg">
                <Crown className="w-5 h-5 mr-2" />
                Subscribe Now
              </Button>
            </a>

            <p className="text-center text-sm text-slate-500 mt-4">
              Secure payment powered by Stripe
            </p>
          </CardContent>
        </Card>

        {/* Trust Indicators */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="text-center p-6 border-slate-200">
            <BookOpen className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-800 mb-1">Weekly Lessons</h3>
            <p className="text-sm text-slate-600">New content added regularly</p>
          </Card>

          <Card className="text-center p-6 border-slate-200">
            <Award className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-800 mb-1">Track Progress</h3>
            <p className="text-sm text-slate-600">See your growth over time</p>
          </Card>

          <Card className="text-center p-6 border-slate-200">
            <Zap className="w-10 h-10 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-800 mb-1">Instant Access</h3>
            <p className="text-sm text-slate-600">Start studying immediately</p>
          </Card>
        </div>

        {/* FAQ */}
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-xl">Frequently Asked Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-slate-800 mb-1">Can I cancel anytime?</h4>
              <p className="text-sm text-slate-600">Yes, you can cancel your subscription at any time with no penalties.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-1">What happens after I subscribe?</h4>
              <p className="text-sm text-slate-600">You'll get instant access to all lessons and features. Simply refresh the page after payment.</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 mb-1">Is my payment secure?</h4>
              <p className="text-sm text-slate-600">Yes, all payments are processed securely through Stripe, a trusted payment provider.</p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}