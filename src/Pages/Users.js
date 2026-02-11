import React, { useState, useEffect } from "react";
import { User } from "@/entities/User";
import { UserProgress } from "@/entities/UserProgress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, UserX } from "lucide-react";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [progressData, setProgressData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const currentUser = await User.me();
      if (currentUser.role !== 'admin') {
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setIsAdmin(true);

      const allUsers = await User.list();
      const allProgress = await UserProgress.list();
      
      setUsers(allUsers);
      setProgressData(allProgress);
    } catch (error) {
      console.error("Error loading user data:", error);
    }
    setLoading(false);
  };
  
  const getUserStats = (email) => {
    const userProgress = progressData.filter(p => p.user_email === email);
    const completed = userProgress.filter(p => p.completed).length;
    
    const scores = userProgress.filter(p => p.quiz_score !== undefined).map(p => p.quiz_score);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    
    return { completed, avgScore };
  };

  const toggleUserStatus = async (user) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    if (window.confirm(`Are you sure you want to set this user to ${newStatus}?`)) {
      try {
        await User.update(user.id, { status: newStatus });
        loadData();
      } catch (error) {
        console.error("Failed to update user status:", error);
        alert("Error: Could not update user status.");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
        <p className="text-slate-600 mt-2">You do not have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <h1 className="text-4xl font-bold text-slate-800">User Management</h1>
        
        <Card>
          <CardHeader>
            <CardTitle>All Users ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Lessons Completed</TableHead>
                  <TableHead>Avg. Score</TableHead>
                  <TableHead>Subscription</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(user => {
                  const stats = getUserStats(user.email);
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="font-medium">{user.full_name}</div>
                        <div className="text-sm text-slate-500">{user.email}</div>
                      </TableCell>
                      <TableCell>{stats.completed}</TableCell>
                      <TableCell>{Math.round(stats.avgScore)}%</TableCell>
                      <TableCell>
                        <Badge variant={user.subscription_status === 'active' ? 'default' : 'secondary'}>
                          {user.subscription_status}
                        </Badge>
                      </TableCell>
                       <TableCell>
                        <Badge variant={user.status === 'active' ? 'outline' : 'destructive'} className={user.status === 'active' ? 'border-green-300 text-green-700 bg-green-50' : ''}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                           <Switch
                            checked={user.status === 'active'}
                            onCheckedChange={() => toggleUserStatus(user)}
                            aria-label={`Deactivate user ${user.full_name}`}
                          />
                          <span className="text-sm text-slate-600">{user.status === 'active' ? 'Active' : 'Inactive'}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card variant="outline" className="border-yellow-300 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">Admin Actions</CardTitle>
          </CardHeader>
          <CardContent className="text-yellow-700 space-y-2">
            <p><span className="font-semibold">Deactivating an account</span> will prevent the user from logging in. They will not be able to access any content.</p>
            <p>Password resets must be handled by the user through the standard "Forgot Password" flow on the login page. Manual password resets are not available here for security reasons.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}