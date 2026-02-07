'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import Link from 'next/link'
import { BookOpen, Gamepad2, HelpCircle, Trophy, TrendingUp, Flame } from 'lucide-react'

interface LearningState {
  currentConceptId: string | null
  xp: number
  level: number
  streak: number
  badges: string[]
}

interface Analytics {
  totalConceptsLearned: number
  averageMastery: number
  totalXP: number
  currentLevel: number
  streak: number
  conceptsByMastery: {
    mastered: number
    learning: number
    struggling: number
  }
}

export default function Dashboard() {
  const router = useRouter()
  const { isAuthenticated, student, logout } = useAuthStore()
  const [learningState, setLearningState] = useState<LearningState | null>(null)
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }

    fetchData()
  }, [isAuthenticated, router])

  const fetchData = async () => {
    try {
      const [stateRes, analyticsRes] = await Promise.all([
        api.get('/students/learning-state'),
        api.get('/students/analytics'),
      ])
      setLearningState(stateRes.data)
      setAnalytics(analyticsRes.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-700">Teacher AI</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {student?.name}!</span>
              <button
                onClick={logout}
                className="text-gray-600 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Level</p>
                <p className="text-3xl font-bold text-primary-600">{analytics?.currentLevel || 1}</p>
              </div>
              <Trophy className="h-12 w-12 text-primary-400" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">XP Points</p>
                <p className="text-3xl font-bold text-primary-600">{analytics?.totalXP || 0}</p>
              </div>
              <TrendingUp className="h-12 w-12 text-primary-400" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Streak</p>
                <p className="text-3xl font-bold text-primary-600">{analytics?.streak || 0} days</p>
              </div>
              <Flame className="h-12 w-12 text-orange-400" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Concepts Learned</p>
                <p className="text-3xl font-bold text-primary-600">{analytics?.totalConceptsLearned || 0}</p>
              </div>
              <BookOpen className="h-12 w-12 text-primary-400" />
            </div>
          </div>
        </div>

        {/* Progress Overview */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-2xl font-bold mb-4">Your Progress</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{analytics?.conceptsByMastery.mastered || 0}</p>
              <p className="text-sm text-gray-600">Mastered</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-yellow-600">{analytics?.conceptsByMastery.learning || 0}</p>
              <p className="text-sm text-gray-600">Learning</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{analytics?.conceptsByMastery.struggling || 0}</p>
              <p className="text-sm text-gray-600">Needs Practice</p>
            </div>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-600">Average Mastery: <span className="font-bold">{analytics?.averageMastery || 0}%</span></p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/learn"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer"
          >
            <BookOpen className="h-12 w-12 text-primary-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Continue Learning</h3>
            <p className="text-gray-600">Start or continue your current lesson</p>
          </Link>

          <Link
            href="/game"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer"
          >
            <Gamepad2 className="h-12 w-12 text-primary-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Play Games</h3>
            <p className="text-gray-600">Test your knowledge with fun games</p>
          </Link>

          <Link
            href="/doubt"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer"
          >
            <HelpCircle className="h-12 w-12 text-primary-600 mb-4" />
            <h3 className="text-xl font-bold mb-2">Ask Doubt</h3>
            <p className="text-gray-600">Get help with any concept</p>
          </Link>
        </div>
      </div>
    </div>
  )
}

