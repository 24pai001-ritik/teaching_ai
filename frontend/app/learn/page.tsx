'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import Link from 'next/link'
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface Lesson {
  concept: {
    id: string
    title: string
    definition: string
    examples: string[]
  }
  explanation: string
  diagnosticQuestion: string
  prerequisitesStatus: Array<{ id: string; title: string; mastered: boolean }>
  studentLevel: string
}

export default function LearnPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [loading, setLoading] = useState(true)
  const [studentAnswer, setStudentAnswer] = useState('')
  const [showQuestion, setShowQuestion] = useState(false)
  const [aiResponse, setAiResponse] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }
    fetchLesson()
  }, [isAuthenticated, router])

  const fetchLesson = async () => {
    try {
      const { data } = await api.get('/students/current-lesson')
      if (data.message) {
        toast.success('Congratulations! You have completed all concepts!')
        router.push('/dashboard')
        return
      }
      setLesson(data)
      setShowQuestion(false)
      setStudentAnswer('')
      setAiResponse(null)
    } catch (error) {
      console.error('Error fetching lesson:', error)
      toast.error('Failed to load lesson')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerSubmit = async () => {
    if (!studentAnswer.trim()) {
      toast.error('Please provide an answer')
      return
    }

    try {
      // In a real implementation, we would send this to the backend
      // For now, we'll simulate a response
      setAiResponse('Great attempt! Let me help you understand this better...')
      setShowQuestion(true)
    } catch (error) {
      console.error('Error submitting answer:', error)
      toast.error('Failed to process answer')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (!lesson) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center text-primary-600 hover:text-primary-700 mb-6"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Dashboard
        </Link>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-4 text-primary-700">{lesson.concept.title}</h1>

          {/* Prerequisites Status */}
          {lesson.prerequisitesStatus.length > 0 && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold mb-2">Prerequisites:</h3>
              <div className="space-y-2">
                {lesson.prerequisitesStatus.map((prereq) => (
                  <div key={prereq.id} className="flex items-center">
                    {prereq.mastered ? (
                      <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500 mr-2" />
                    )}
                    <span className={prereq.mastered ? 'text-gray-700' : 'text-gray-500'}>
                      {prereq.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Explanation */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-3">Explanation</h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                {lesson.explanation}
              </p>
            </div>
          </div>

          {/* Examples */}
          {lesson.concept.examples.length > 0 && (
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-3">Examples</h2>
              <ul className="list-disc list-inside space-y-2">
                {lesson.concept.examples.map((example, idx) => (
                  <li key={idx} className="text-gray-700">{example}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Diagnostic Question */}
          {!showQuestion && (
            <div className="mb-6 p-6 bg-primary-50 rounded-lg">
              <h2 className="text-xl font-semibold mb-3">Check Your Understanding</h2>
              <p className="text-gray-700 mb-4">{lesson.diagnosticQuestion}</p>
              <textarea
                value={studentAnswer}
                onChange={(e) => setStudentAnswer(e.target.value)}
                placeholder="Type your answer here..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4"
                rows={4}
              />
              <button
                onClick={handleAnswerSubmit}
                className="bg-primary-600 text-white px-6 py-2 rounded-lg hover:bg-primary-700 transition"
              >
                Submit Answer
              </button>
            </div>
          )}

          {/* AI Response */}
          {aiResponse && (
            <div className="mb-6 p-6 bg-green-50 rounded-lg">
              <h2 className="text-xl font-semibold mb-3">Teacher's Feedback</h2>
              <p className="text-gray-700">{aiResponse}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-4">
            <Link
              href="/game"
              className="flex-1 bg-primary-600 text-white text-center py-3 px-6 rounded-lg hover:bg-primary-700 transition"
            >
              Play Game to Test Knowledge
            </Link>
            <button
              onClick={fetchLesson}
              className="flex-1 bg-gray-200 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-300 transition"
            >
              Next Concept
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

