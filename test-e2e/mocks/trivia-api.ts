import type { CheckAnswerRequest } from '../../src/models/CheckAnswerRequest'
import type { QuestionsResponse } from '../../src/models/QuestionsResponse'
import type { Page } from '@playwright/test'

interface MockTriviaApiOptions {
  questions?: QuestionsResponse[]
  correctAnswers?: Record<string, string>
  questionsStatus?: number
  checkAnswerStatus?: number
}

const defaultQuestions: QuestionsResponse[] = [
  {
    type: 'multiple',
    difficulty: 'easy',
    category: 'Geography',
    question: 'What is the capital of France?',
    verificationToken: 'token-1',
    answers: ['Paris', 'London', 'Berlin', 'Madrid'],
  },
  {
    type: 'multiple',
    difficulty: 'medium',
    category: 'History',
    question: 'Who was the first president of the United States?',
    verificationToken: 'token-2',
    answers: [
      'George Washington',
      'Abraham Lincoln',
      'John Adams',
      'Thomas Jefferson',
    ],
  },
]

const defaultCorrectAnswers: Record<string, string> = {
  'token-1': 'Paris',
  'token-2': 'George Washington',
}

export async function mockTriviaApi (
  page: Page,
  options: MockTriviaApiOptions = {},
) {
  const questions = options.questions ?? defaultQuestions
  const correctAnswers = options.correctAnswers ?? defaultCorrectAnswers
  const questionsStatus = options.questionsStatus ?? 200
  const checkAnswerStatus = options.checkAnswerStatus ?? 200

  await page.route('**/questions**', async route => {
    await route.fulfill({
      status: questionsStatus,
      contentType: 'application/json',
      body: JSON.stringify(
        questionsStatus === 200
          ? questions
          : { message: 'Internal Server Error' },
      ),
    })
  })

  await page.route('**/checkanswers', async route => {
    if (checkAnswerStatus !== 200) {
      await route.fulfill({
        status: checkAnswerStatus,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      })
      return
    }

    const request = route.request().postDataJSON() as CheckAnswerRequest
    const correctAnswer = correctAnswers[request.verificationToken]

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        correct: request.selectedAnswer === correctAnswer,
      }),
    })
  })
}
