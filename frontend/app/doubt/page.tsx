'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import Link from 'next/link'
import { ArrowLeft, Send, HelpCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function DoubtPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [answer, setAnswer] = useState<string | null>(null)
  const [shouldLearnFirst, setShouldLearnFirst] = useState<string[]>([])

  if (!isAuthenticated) {
    router.push('/login')
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!question.trim()) {
      toast.error('Please enter your question')
      return
    }

    setLoading(true)
    try {
      const { data } = await api.post('/students/doubt', { question })
      setAnswer(data.answer)
      setShouldLearnFirst(data.shouldLearnFirst || [])
      toast.success('Doubt resolved!')
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to resolve doubt')
    } finally {
      setLoading(false)
    }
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
          <div className="flex items-center mb-6">
            <HelpCircle className="h-8 w-8 text-primary-600 mr-3" />
            <h1 className="text-3xl font-bold text-primary-700">Ask Your Doubt</h1>
          </div>

          <form onSubmit={handleSubmit} className="mb-6">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Type your question here... (e.g., Why do plants need sunlight?)"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4"
              rows={5}
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center"
            >
              <Send className="h-5 w-5 mr-2" />
              {loading ? 'Resolving...' : 'Ask Doubt'}
            </button>
          </form>

          {shouldLearnFirst && shouldLearnFirst.length > 0 && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="font-semibold text-yellow-800 mb-2">Learn These First:</h3>
              <ul className="list-disc list-inside text-yellow-700">
                {shouldLearnFirst.map((concept, idx) => (
                  <li key={idx}>{concept}</li>
                ))}
              </ul>
            </div>
          )}

          {answer && (
            <div className="p-6 bg-primary-50 rounded-lg">
              <h2 className="text-xl font-semibold mb-3">Teacher's Answer</h2>
              <p className="text-gray-700 whitespace-pre-line leading-relaxed">{answer}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

