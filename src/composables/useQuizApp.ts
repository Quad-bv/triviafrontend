import { ref } from 'vue'
import { useQuizStore } from '@/composables/useQuizStore.ts'
import { QuizState } from '@/models/enums/QuizState'

export function useQuizApp () {
  const quizStore = useQuizStore()
  const state = ref<QuizState>(QuizState.START)

  function startQuiz () {
    state.value = QuizState.QUIZ
  }

  function showResults () {
    state.value = QuizState.RESULTS
  }

  function resetQuiz () {
    quizStore.resetQuiz()
    state.value = QuizState.START
  }

  return {
    state,
    startQuiz,
    showResults,
    resetQuiz,
  }
}
