<template>
  <QuizStart
    v-if="state === QuizState.START"
    @started="startQuiz"
  />

  <QuizPage
    v-else-if="state === QuizState.QUIZ"
    @finished="showResults"
  />

  <QuizResults
    v-else-if="state === QuizState.RESULTS"
    @restart="resetQuiz"
  />
</template>

<script lang="ts" setup>
  import { useQuizApp } from '@/composables/useQuizApp'
  import { QuizState } from '@/models/enums/QuizState'
  import QuizPage from '@/views/pages/QuizPage.vue'
  import QuizResults from '@/views/pages/QuizResults.vue'
  import QuizStart from '@/views/pages/QuizStart.vue'

  const {
    state,
    startQuiz,
    showResults,
    resetQuiz,
  } = useQuizApp()
</script>
