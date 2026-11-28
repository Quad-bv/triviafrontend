import type { Page } from '@playwright/test'
import type { QuestionsResponse } from '../../src/models/QuestionsResponse'
import type { CheckAnswerRequest } from '../../src/models/CheckAnswerRequest'

interface MockTriviaApiOptions {
    questions?: QuestionsResponse[]
    correctAnswers?: Record<string, string>
    questionsStatus?: number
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

export async function mockTriviaApi(
    page: Page,
    options: MockTriviaApiOptions = {},
) {
    const questions = options.questions ?? defaultQuestions
    const correctAnswers = options.correctAnswers ?? defaultCorrectAnswers
    const questionsStatus = options.questionsStatus ?? 200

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
