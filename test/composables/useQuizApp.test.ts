import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { useQuizApp } from '../../src/composables/useQuizApp'
import { QuizState } from '../../src/models/enums/QuizState'

describe('useQuizApp', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('initializes with start state', () => {
    // Arrange
    const { state } = useQuizApp()

    // Assert
    expect(state.value).toBe(QuizState.START)
  })

  it('starts the quiz', () => {
    // Arrange
    const { state, startQuiz } = useQuizApp()

    // Act
    startQuiz()

    // Assert
    expect(state.value).toBe(QuizState.QUIZ)
  })

  it('shows the results', () => {
    // Arrange
    const { state, showResults } = useQuizApp()

    // Act
    showResults()

    // Assert
    expect(state.value).toBe(QuizState.RESULTS)
  })

  it('resets the quiz to the start state', () => {
    // Arrange
    const { state, startQuiz, resetQuiz } = useQuizApp()
    startQuiz()

    // Act
    resetQuiz()

    // Assert
    expect(state.value).toBe(QuizState.START)
  })

  it('creates independent state for each composable instance', () => {
    // Arrange
    const first = useQuizApp()
    const second = useQuizApp()

    // Act
    first.startQuiz()

    // Assert
    expect(first.state.value).toBe(QuizState.QUIZ)
    expect(second.state.value).toBe(QuizState.START)
  })
})
