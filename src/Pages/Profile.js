
import React, { useState, useEffect, useCallback } from "react";
import { User } from "@/entities/User";
import { InvokeLLM } from "@/integrations/Core";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  User2,
  Mail,
  Globe,
  Crown,
  CreditCard,
  Settings,
  Book,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

// IMPORTANT: Admin should replace this with their actual Stripe Payment Link
const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/your_link_here";

export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null); // Stores the original user data from the backend
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved', 'saving', 'unsaved', 'error'
  const [editableUser, setEditableUser] = useState({
    full_name: '',
    preferred_bible_version: 'ESV',
    country: ''
  });

  const fetchCountry = useCallback(async () => {
    try {
      // Use LLM to infer country based on IP if not provided by user data
      const countryResult = await InvokeLLM({ prompt: "What is my current country based on my IP address? Respond with only the two-letter country code (e.g., US, GB)." });
      if (countryResult && countryResult.length === 2) {
        setEditableUser(prev => ({ ...prev, country: countryResult.toUpperCase() }));
        // Mark as unsaved because we just updated a field from an external source
        setSaveStatus('unsaved');
      }
    } catch (error) {
      console.error("Could not fetch country:", error);
    }
  }, []); // Dependencies are stable setters

  const loadUserData = useCallback(async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser); // Keep original user data separate for comparison if needed
      setEditableUser({
        full_name: currentUser.full_name || '',
        preferred_bible_version: currentUser.preferred_bible_version || 'ESV',
        country: currentUser.country || ''
      });
      // Fetch country if it's not already set
      if (!currentUser.country) {
        fetchCountry();
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      navigate(createPageUrl("Dashboard"));
    }
    setLoading(false);
  }, [navigate, fetchCountry]); // Added dependencies

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const handleSavePreferences = async () => {
    setSaving(true);
    setSaveStatus('saving');
    try {
      await User.updateMyUserData(editableUser);
      setSaveStatus('saved');
      // Update the main user state to reflect saved changes
      setUser(prev => ({
        ...prev,
        full_name: editableUser.full_name,
        preferred_bible_version: editableUser.preferred_bible_version,
        country: editableUser.country
      }));
      // Force a reload to update the name in the layout, as it might be rendered elsewhere
      setTimeout(() => window.location.reload(), 1000);
    } catch (error) {
      console.error("Error saving preferences:", error);
      setSaveStatus('error');
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to log out?")) {
      try {
        await User.logout();
        window.location.reload();
      } catch (error) {
        console.error("Error logging out:", error);
      }
    }
  };

  const getSubscriptionPrice = () => {
    if (!user?.country) return "£5/month";

    const higherPriceRegions = ['GB', 'US', 'CA', 'DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'NO', 'DK', 'FI'];
    return higherPriceRegions.includes(user.country.toUpperCase()) ? "£5/month" : "£1/month";
  };

  const isTrialExpired = user?.trial_start_date &&
    new Date() > new Date(new Date(user.trial_start_date).getTime() + 30 * 24 * 60 * 60 * 1000);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Determine if there are actual unsaved changes by comparing editableUser with the user state (original data)
  const hasUnsavedChanges =
    editableUser.full_name !== (user?.full_name || '') ||
    editableUser.preferred_bible_version !== (user?.preferred_bible_version || 'ESV') ||
    editableUser.country !== (user?.country || '');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-2xl font-bold text-white">
                {editableUser.full_name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="text-left">
              <h1 className="text-3xl md:text-4xl font-bold text-slate-800">
                {editableUser.full_name || 'User Profile'}
              </h1>
              <p className="text-slate-600 mt-1">Manage your account and preferences</p>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <User2 className="w-6 h-6 text-blue-500" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full-name" className="text-slate-700">Full Name</Label>
                <div className="relative">
                  <User2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <Input
                    id="full-name"
                    value={editableUser.full_name}
                    onChange={(e) => {
                      setEditableUser(prev => ({ ...prev, full_name: e.target.value }));
                      setSaveStatus('unsaved');
                    }}
                    placeholder="Enter your full name"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700">Email Address</Label>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                  <Mail className="w-5 h-5 text-slate-400" />
                  <span className="text-slate-800">{user?.email || 'Not provided'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-700">Account Role</Label>
              <div className="flex items-center gap-3">
                <Badge variant={user?.role === 'admin' ? 'default' : 'secondary'} className="text-sm">
                  {user?.role === 'admin' ? 'Administrator' : 'Student'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscription Information */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Crown className="w-6 h-6 text-amber-500" />
              Subscription Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg">
              <div className="flex items-center gap-3">
                <CreditCard className="w-8 h-8 text-blue-500" />
                <div>
                  <h3 className="font-semibold text-slate-800">
                    {user?.subscription_status === 'active' ? 'Premium Subscription' : 'Free Trial'}
                  </h3>
                  <p className="text-sm text-slate-600">
                    {user?.subscription_status === 'active'
                      ? `Active subscription - ${getSubscriptionPrice()}`
                      : isTrialExpired
                        ? 'Trial expired - Upgrade to continue'
                        : 'Free trial active'
                    }
                  </p>
                </div>
              </div>

              <div className="text-right">
                <Badge
                  variant={user?.subscription_status === 'active' ? 'default' : 'outline'}
                  className={
                    user?.subscription_status === 'active'
                      ? 'bg-green-100 text-green-800'
                      : isTrialExpired
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800'
                  }
                >
                  {user?.subscription_status === 'active'
                    ? 'Premium'
                    : isTrialExpired
                      ? 'Expired'
                      : 'Trial'
                  }
                </Badge>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={user?.subscription_status === 'active' ? undefined : STRIPE_PAYMENT_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
              >
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  disabled={user?.subscription_status === 'active'}
                >
                  <Crown className="w-4 h-4 mr-2" />
                  {user?.subscription_status === 'active' ? 'Already Premium' : `Upgrade to Premium - ${getSubscriptionPrice()}`}
                </Button>
              </a>

              {user?.subscription_status === 'active' && (
                <Button variant="outline" className="flex-1 border-slate-200 hover:bg-slate-100" disabled>
                  <Settings className="w-4 h-4 mr-2" />
                  Manage Subscription (via Stripe)
                </Button>
              )}
            </div>
            {user?.subscription_status !== 'active' && (
              <p className="text-xs text-center text-slate-500">You will be redirected to our secure payment partner, Stripe.</p>
            )}
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Settings className="w-6 h-6 text-slate-500" />
              Study Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bible-version" className="text-slate-700">
                  Preferred Bible Version
                </Label>
                <Select 
                  value={editableUser.preferred_bible_version}
                  onValueChange={(value) => {
                    setEditableUser(prev => ({ ...prev, preferred_bible_version: value }));
                    setSaveStatus('unsaved');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue>
                      <div className="flex items-center gap-2">
                        <Book className="w-4 h-4 text-slate-400" />
                        {editableUser.preferred_bible_version}
                      </div>
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ESV">ESV (English Standard Version)</SelectItem>
                    <SelectItem value="NIV">NIV (New International Version)</SelectItem>
                    <SelectItem value="KJV">KJV (King James Version)</SelectItem>
                    <SelectItem value="NKJV">NKJV (New King James Version)</SelectItem>
                    <SelectItem value="NLT">NLT (New Living Translation)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="country" className="text-slate-700">
                  Country/Region
                </Label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <Input
                    id="country"
                    value={editableUser.country}
                    onChange={(e) => {
                      setEditableUser(prev => ({ ...prev, country: e.target.value }));
                      setSaveStatus('unsaved');
                    }}
                    placeholder="e.g., US, GB"
                    className="pl-10"
                    maxLength={2} // Typically country codes are 2 letters
                    pattern="[A-Za-z]{2}" // Ensure only two letters are entered
                    title="Please enter a two-letter country code (e.g., US, GB)"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                {saveStatus === 'saving' && (
                  <div className="flex items-center gap-2 text-blue-600">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Saving...</span>
                  </div>
                )}
                {saveStatus === 'saved' && !hasUnsavedChanges && (
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="text-sm">Preferences saved</span>
                  </div>
                )}
                 {saveStatus === 'unsaved' && hasUnsavedChanges && (
                  <div className="flex items-center gap-2 text-yellow-600">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">Unsaved changes</span>
                  </div>
                )}
                {saveStatus === 'error' && (
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">Error saving</span>
                  </div>
                )}
              </div>
              
              <Button 
                onClick={handleSavePreferences}
                disabled={saving || (saveStatus === 'saved' && !hasUnsavedChanges)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                Save Preferences
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Account Actions */}
        <Card className="bg-white/80 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle className="text-slate-800">Account Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                variant="outline" 
                onClick={() => navigate(createPageUrl("Dashboard"))}
                className="flex-1 border-slate-200 hover:bg-slate-100"
              >
                Return to Dashboard
              </Button>
              
              <Button 
                variant="destructive" 
                onClick={handleLogout}
                className="flex-1"
              >
                Log Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
