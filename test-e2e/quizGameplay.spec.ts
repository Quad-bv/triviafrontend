import { expect, test } from '@playwright/test'
import { mockTriviaApi } from './mocks/trivia-api'

test.describe('Quiz question', () => {
  test.describe('handles answer submissions', () => {
    for (const scenario of [
      { description: 'a correct answer', selectedAnswer: 'Paris', expectedColor: 'text-green' },
      { description: 'an incorrect answer', selectedAnswer: 'London', expectedColor: 'text-red' },
    ]) {
      test(`handles ${scenario.description}`, async ({ page }) => {
        // Arrange
        await mockTriviaApi(page)
        await page.goto('/')
        await page.getByRole('button', { name: 'Start quiz' }).click()

        // Act
        await page.getByRole('radio', { name: scenario.selectedAnswer }).click()
        await page.getByRole('button', { name: 'Submit answer' }).click()

        // Assert
        await expect(
          page.getByText(scenario.selectedAnswer, { exact: true }),
        ).toHaveClass(new RegExp(scenario.expectedColor))

        if (scenario.selectedAnswer === 'London') {
          await expect(
            page.getByText('Paris', { exact: true }),
          ).toHaveClass(/text-green/)
        }
      })
    }
  })

  test('advances to the next question and updates progress', async ({ page }) => {
    // Arrange
    await mockTriviaApi(page)
    await page.goto('/')
    await page.getByRole('textbox', { name: 'Number of questions' }).fill('2')
    await page.getByRole('button', { name: 'Start quiz' }).click()

    // Act
    await page.getByRole('radio', { name: 'Paris' }).click()
    await page.getByRole('button', { name: 'Submit answer' }).click()

    // Assert
    await expect(
      page.getByText('Who was the first president of the United States?'),
    ).toBeVisible()
    await expect(page.getByText('2/2')).toBeVisible()
  })

  test('finishes the quiz and allows restarting', async ({ page }) => {
    // Arrange
    await mockTriviaApi(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Start quiz' }).click()

    // Act
    await page.getByRole('radio', { name: 'Paris' }).click()
    await page.getByRole('button', { name: 'Submit answer' }).click()

    await expect(
      page.getByText('Who was the first president of the United States?'),
    ).toBeVisible()

    await page.getByRole('radio', { name: 'George Washington' }).click()
    await page.getByRole('button', { name: 'Submit answer' }).click()

    // Assert
    await expect(page.getByText('Quiz Results')).toBeVisible()
    await expect(page.getByText('100%', { exact: true })).toBeVisible()
    await expect(page.getByText('Total', { exact: true })).toBeVisible()
    await expect(page.getByText('Correct', { exact: true })).toBeVisible()

    // Act
    await page.getByRole('button', { name: 'Play Again' }).click()

    // Assert
    await expect(
      page.getByText('Ready to test your knowledge?'),
    ).toBeVisible()

    // Act
    await page.getByRole('button', { name: 'Start quiz' }).click()

    // Assert
    await expect(
      page.getByText('What is the capital of France?'),
    ).toBeVisible()
    await expect(page.getByText('1/2')).toBeVisible()
  })

  test('displays an error when answer verification fails', async ({ page }) => {
    // Arrange
    await mockTriviaApi(page, { checkAnswerStatus: 500 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Start quiz' }).click()

    // Act
    await page.getByRole('radio', { name: 'Paris' }).click()
    await page.getByRole('button', { name: 'Submit answer' }).click()

    // Assert
    await expect(
      page.getByText('API request failed: 500', { exact: false }),
    ).toBeVisible()

    await expect(
      page.getByText('What is the capital of France?'),
    ).toBeVisible()

    await expect(
      page.getByRole('radio', { name: 'Paris' }),
    ).toBeEnabled()
  })
})
