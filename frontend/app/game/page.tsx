'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'
import api from '@/lib/api'
import Link from 'next/link'
import { ArrowLeft, Trophy, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

interface GameQuestion {
  id: string
  question: string
  options: string[]
  correctAnswer: string
  explanation: string
  timeLimit?: number
}

export default function GamePage() {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const [questions, setQuestions] = useState<GameQuestion[]>([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  const [gameStarted, setGameStarted] = useState(false)
  const [gameFinished, setGameFinished] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login')
      return
    }
    fetchQuestions()
  }, [isAuthenticated, router])

  useEffect(() => {
    if (gameStarted && timeLeft > 0 && !gameFinished) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000)
      return () => clearTimeout(timer)
    } else if (timeLeft === 0 && !gameFinished) {
      handleAnswer(null)
    }
  }, [timeLeft, gameStarted, gameFinished])

  const fetchQuestions = async () => {
    try {
      // Get current concept from learning state
      const stateRes = await api.get('/students/learning-state')
      const conceptId = stateRes.data.currentConceptId

      if (!conceptId) {
        toast.error('No concept available. Please start a lesson first.')
        router.push('/learn')
        return
      }

      const { data } = await api.get(`/students/game-questions/${conceptId}`)
      setQuestions(data.questions)
    } catch (error: any) {
      console.error('Error fetching questions:', error)
      toast.error(error.response?.data?.error || 'Failed to load questions')
    } finally {
      setLoading(false)
    }
  }

  const startGame = () => {
    setGameStarted(true)
    setTimeLeft(questions[currentQuestion]?.timeLimit || 30)
  }

  const handleAnswer = (answer: string | null) => {
    if (selectedAnswer !== null) return // Already answered

    const question = questions[currentQuestion]
    const isCorrect = answer === question.correctAnswer
    setSelectedAnswer(answer)

    if (isCorrect) {
      setScore(score + 1)
      toast.success('Correct! 🎉')
    } else {
      toast.error(`Wrong! The correct answer is: ${question.correctAnswer}`)
    }

    // Move to next question after 2 seconds
    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1)
        setSelectedAnswer(null)
        setTimeLeft(questions[currentQuestion + 1]?.timeLimit || 30)
      } else {
        finishGame()
      }
    }, 2000)
  }

  const finishGame = async () => {
    setGameFinished(true)
    try {
      const stateRes = await api.get('/students/learning-state')
      const conceptId = stateRes.data.currentConceptId

      const gameResult = {
        conceptId,
        score: (score / questions.length) * 100,
        timeSpent: (questions.length * 30) - (timeLeft + (questions.length - currentQuestion - 1) * 30),
        correctAnswers: score,
        totalQuestions: questions.length,
        errorAnalysis: {
          wrongAnswers: questions
            .map((q, idx) => ({
              questionId: q.id,
              studentAnswer: selectedAnswer || 'No answer',
              correctAnswer: q.correctAnswer,
            }))
            .filter((_, idx) => {
              // This is simplified - in real app, track each answer
              return false
            }),
        },
      }

      const { data } = await api.post('/students/game-result', gameResult)
      toast.success(`Game completed! You earned ${data.xp} XP!`)
      if (data.leveledUp) {
        toast.success('Level Up! 🎉')
      }
    } catch (error) {
      console.error('Error submitting game result:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl mb-4">No questions available</p>
          <Link href="/learn" className="text-primary-600 hover:underline">
            Start learning first
          </Link>
        </div>
      </div>
    )
  }

  if (gameFinished) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center max-w-md">
          <Trophy className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">Game Complete!</h2>
          <p className="text-2xl mb-2">Score: {score}/{questions.length}</p>
          <p className="text-lg text-gray-600 mb-6">
            {((score / questions.length) * 100).toFixed(0)}% Correct
          </p>
          <div className="space-y-3">
            <Link
              href="/dashboard"
              className="block w-full bg-primary-600 text-white py-3 px-6 rounded-lg hover:bg-primary-700 transition"
            >
              Back to Dashboard
            </Link>
            <button
              onClick={() => {
                setGameFinished(false)
                setGameStarted(false)
                setCurrentQuestion(0)
                setScore(0)
                setSelectedAnswer(null)
                fetchQuestions()
              }}
              className="block w-full bg-gray-200 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-300 transition"
            >
              Play Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const question = questions[currentQuestion]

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

        {!gameStarted ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <h1 className="text-3xl font-bold mb-4">Ready to Play?</h1>
            <p className="text-gray-600 mb-6">
              Answer {questions.length} questions to test your knowledge!
            </p>
            <button
              onClick={startGame}
              className="bg-primary-600 text-white px-8 py-3 rounded-lg hover:bg-primary-700 transition text-lg"
            >
              Start Game
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-sm text-gray-600">Question {currentQuestion + 1} of {questions.length}</p>
                <p className="text-sm text-gray-600">Score: {score}/{questions.length}</p>
              </div>
              <div className="flex items-center text-primary-600">
                <Clock className="h-5 w-5 mr-2" />
                <span className="font-semibold">{timeLeft}s</span>
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-6">{question.question}</h2>

            <div className="space-y-3">
              {question.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAnswer(option)}
                  disabled={selectedAnswer !== null}
                  className={`w-full text-left p-4 rounded-lg border-2 transition ${
                    selectedAnswer === option
                      ? option === question.correctAnswer
                        ? 'border-green-500 bg-green-50'
                        : 'border-red-500 bg-red-50'
                      : selectedAnswer !== null && option === question.correctAnswer
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-300 hover:border-primary-500'
                  } ${selectedAnswer !== null ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {option}
                </button>
              ))}
            </div>

            {selectedAnswer && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="font-semibold mb-2">Explanation:</p>
                <p className="text-gray-700">{question.explanation}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

