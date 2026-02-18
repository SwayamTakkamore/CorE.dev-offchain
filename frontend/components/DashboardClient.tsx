'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import HabitGrid from './HabitGrid';
import MonthSelector from './MonthSelector';
import Analytics from './Analytics';
import HabitManager from './HabitManager';
import { IHabit } from '@/models/Habit';
import { IDailyLog } from '@/models/DailyLog';

interface DashboardClientProps {
  user: {
    userId: string;
    email: string;
  };
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();
  const [habits, setHabits] = useState<IHabit[]>([]);
  const [logs, setLogs] = useState<IDailyLog[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showManager, setShowManager] = useState(false);
  const [isChangingMonth, setIsChangingMonth] = useState(false);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const loadData = async () => {
    try {
      // Only show full loading on initial load, not on month changes
      const isInitialLoad = habits.length === 0;
      if (isInitialLoad) {
        setLoading(true);
      } else {
        setIsChangingMonth(true);
      }

      // Load habits
      const habitsResponse = await fetch('/api/habits');
      if (!habitsResponse.ok) {
        if (habitsResponse.status === 401) {
          router.push('/auth/login');
          return;
        }
        throw new Error('Failed to load habits');
      }
      const habitsData = await habitsResponse.json();
      setHabits(habitsData.habits);

      // Load logs for selected month
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const logsResponse = await fetch(
        `/api/logs?year=${year}&month=${month}`
      );
      if (!logsResponse.ok) {
        throw new Error('Failed to load logs');
      }
      const logsData = await logsResponse.json();
      setLogs(logsData.logs);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setIsChangingMonth(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleToggleLog = async (habitId: string, date: string) => {
    // Optimistic update: immediately update UI
    const existingLogIndex = logs.findIndex(
      (log) => log.habitId.toString() === habitId && log.date === date
    );

    const isCurrentlyCompleted = existingLogIndex !== -1;

    // Create optimistic state
    let newLogs: IDailyLog[];
    if (isCurrentlyCompleted) {
      // Remove the log
      newLogs = logs.filter((_, index) => index !== existingLogIndex);
    } else {
      // Add new log
      const newLog = {
        _id: `temp-${Date.now()}` as any,
        userId: logs[0]?.userId || ('' as any),
        habitId: habitId as any,
        date,
        completed: true,
        createdAt: new Date(),
      } as IDailyLog;
      newLogs = [...logs, newLog];
    }

    // Update state immediately
    setLogs(newLogs);

    // Make API call in background
    try {
      const response = await fetch('/api/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ habitId, date }),
      });

      if (!response.ok) {
        const data = await response.json();
        // Revert on error
        setLogs(logs);
        alert(data.error || 'Failed to update log');
        return;
      }

      // Refresh to get actual log with real ID
      const year = selectedDate.getFullYear();
      const month = selectedDate.getMonth();
      const logsResponse = await fetch(
        `/api/logs?year=${year}&month=${month}`
      );
      if (logsResponse.ok) {
        const logsData = await logsResponse.json();
        setLogs(logsData.logs);
      }
    } catch (error) {
      console.error('Toggle log error:', error);
      // Revert on error
      setLogs(logs);
      alert('An error occurred');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">CorE.dev</h1>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => router.push('/profile')}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Profile
              </button>
              <button
                onClick={() => setShowManager(!showManager)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                {showManager ? 'Hide' : 'Manage Habits'}
              </button>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Habit Manager */}
        {showManager && (
          <div className="mb-8">
            <HabitManager habits={habits} onUpdate={loadData} />
          </div>
        )}

        {/* Month Selector */}
        <div className="mb-6">
          <MonthSelector
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            isLoading={isChangingMonth}
          />
        </div>

        {/* Habit Grid */}
        <div className="mb-8">
          <HabitGrid
            habits={habits}
            logs={logs}
            selectedDate={selectedDate}
            onToggleLog={handleToggleLog}
          />
        </div>

        {/* Analytics */}
        <Analytics
          habits={habits}
          logs={logs}
          selectedDate={selectedDate}
        />
      </main>
    </div>
  );
}
