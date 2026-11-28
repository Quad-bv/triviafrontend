import { test, expect } from '@playwright/test'
import { mockTriviaApi } from './mocks/trivia-api'

test.describe('Trivia quiz', () => {
    test.beforeEach(async ({ page }) => {
        await mockTriviaApi(page)
    })

    test('starts a quiz with the default settings', async ({ page }) => {
        // Arrange
        await page.goto('/')

        // Assert start screen and defaults
        await expect(
            page.getByText('Ready to test your knowledge?'),
        ).toBeVisible()

        await expect(
            page.getByRole('textbox', { name: 'Number of questions' }),
        ).toHaveValue('10')

        // Act
        await page.getByRole('button', { name: 'Start quiz' }).click()

        // Assert first question is displayed
        await expect(
            page.getByText('What is the capital of France?'),
        ).toBeVisible()
    })

    test.describe('starts a quiz with custom quiz settings', () => {
        for (const settings of [
            { amount: '10', difficulty: 'Any', difficultyValue: null, type: 'Random', typeValue: null },
            { amount: '20', difficulty: 'Easy', difficultyValue: 'EASY', type: 'Multiple Choice', typeValue: 'MULTIPLE' },
            { amount: '30', difficulty: 'Easy', difficultyValue: 'EASY', type: 'True / False', typeValue: 'BOOLEAN' },
            { amount: '5', difficulty: 'Medium', difficultyValue: 'MEDIUM', type: 'Multiple Choice', typeValue: 'MULTIPLE' },
            { amount: '15', difficulty: 'Medium', difficultyValue: 'MEDIUM', type: 'True / False', typeValue: 'BOOLEAN' },
            { amount: '25', difficulty: 'Hard', difficultyValue: 'HARD', type: 'Multiple Choice', typeValue: 'MULTIPLE' },
            { amount: '50', difficulty: 'Hard', difficultyValue: 'HARD', type: 'True / False', typeValue: 'BOOLEAN' },
        ]) {
            test(`starts a quiz with ${settings.amount} ${settings.difficulty} ${settings.type} questions`, async ({ page }) => {
                // Arrange
                await page.goto('/')

                // Act
                await page.getByRole('textbox', { name: 'Number of questions' })
                    .fill(settings.amount)

                await page.getByLabel('Difficulty').press('Enter')
                await page.getByRole('option', { name: settings.difficulty }).click()

                await page.getByLabel('Question type').press('Enter')
                await page.getByRole('option', { name: settings.type }).click()

                const questionsRequestPromise = page.waitForRequest(
                    request => request.url().includes('/questions'),
                )

                await page.getByRole('button', { name: 'Start quiz' }).click()

                const questionsRequest = await questionsRequestPromise

                // Assert
                const params = new URL(questionsRequest.url()).searchParams

                expect(params.get('amount')).toBe(settings.amount)
                expect(params.get('difficulty')).toBe(settings.difficultyValue)
                expect(params.get('type')).toBe(settings.typeValue)

                await expect(
                    page.getByText('What is the capital of France?'),
                ).toBeVisible()
            })
        }
    })

    test.describe('validates quiz rules', () => {
        for (const scenario of [
            { amount: '0', expectedValue: '1', expectedError: null },
            { amount: '1.5', expectedValue: '1', expectedError: null },
            { amount: '51', expectedValue: '50', expectedError: null },
            { amount: '-1', expectedValue: '1', expectedError: null },
        ]) {
            test(`handles ${scenario.amount} questions`, async ({ page }) => {
                // Arrange
                await page.goto('/')

                const amountInput = page.getByRole('textbox', { name: 'Number of questions' })

                // Act
                await amountInput.fill(scenario.amount)

                // Assert
                await expect(amountInput).toHaveValue(scenario.expectedValue)

                // Act
                await page.getByRole('button', { name: 'Start quiz' }).click()

                // Assert
                if (scenario.expectedError) {
                    await expect(page.getByText(scenario.expectedError)).toBeVisible()
                    await expect(page.getByText('What is the capital of France?')).not.toBeVisible()
                } else {
                    await expect(page.getByText('What is the capital of France?')).toBeVisible()
                }
            })
        }
        test.describe('validates quiz rules', () => {
            for (const scenario of [
                { amount: '0', expectedValue: '1' },
                { amount: '1.5', expectedValue: '1' },
                { amount: '51', expectedValue: '50' },
                { amount: '-1', expectedValue: '1' },
            ]) {
                test(`handles ${scenario.amount} questions`, async ({ page }) => {
                    // Arrange
                    await page.goto('/')

                    const amountInput = page.getByRole('textbox', {
                        name: 'Number of questions',
                    })

                    // Act
                    await amountInput.fill(scenario.amount)
                    await amountInput.press('Tab')

                    // Assert input is normalised
                    await expect(amountInput).toHaveValue(scenario.expectedValue)

                    // Act
                    await page.getByRole('button', { name: 'Start quiz' }).click()

                    // Assert quiz starts
                    await expect(
                        page.getByText('What is the capital of France?'),
                    ).toBeVisible()
                })
            }
        })
        test.describe('handles quiz start errors', () => {
            for (const scenario of [
                { status: 400, error: 'API request failed: 400 Bad Request' },
                { status: 404, error: 'API request failed: 404 Not Found' },
                { status: 429, error: 'API request failed: 429 Too Many Requests' },
                { status: 502, error: 'API request failed: 502 Bad Gateway' },
                { status: 503, error: 'API request failed: 503 Service Unavailable' },
            ]) {
                test(`displays an error when the backend returns ${scenario.status}`, async ({ page }) => {
                    await mockTriviaApi(page, { questionsStatus: scenario.status })
                    await page.goto('/')
                    await page.getByRole('button', { name: 'Start quiz' }).click()
                    await expect(page.getByText(scenario.error)).toBeVisible()
                    await expect(page.getByText('Ready to test your knowledge?')).toBeVisible()
                })
            }
        })
    })
})
