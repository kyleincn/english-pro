import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useReviewStore } from '../../src/stores/reviewStore';
import * as reviewService from '../../src/services/review';

vi.mock('../../src/services/review', () => ({
  getReviewOverview: vi.fn(),
  getDueWords: vi.fn(),
  submitReview: vi.fn()
}));

const dueWords = [
  {
    recordId: 1,
    wordId: 101,
    word: 'analyze',
    definition: '分析',
    status: 'learning' as const,
    masteryLevel: 2,
    reviewCount: 1,
    lastReview: null
  },
  {
    recordId: 2,
    wordId: 102,
    word: 'vivid',
    definition: '生动的',
    status: 'new' as const,
    masteryLevel: 1,
    reviewCount: 0,
    lastReview: null
  }
];

describe('useReviewStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    useReviewStore.setState({
      overview: null,
      dueWords: [],
      currentWordIndex: 0,
      currentWord: null,
      reviewedCount: 0,
      correctCount: 0,
      wrongCount: 0,
      isLoading: false,
      error: null
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('拉取待复习单词后应初始化首张卡片与统计', async () => {
    vi.mocked(reviewService.getDueWords).mockResolvedValue(dueWords);

    await useReviewStore.getState().fetchDueWords(20);

    const state = useReviewStore.getState();
    expect(reviewService.getDueWords).toHaveBeenCalledWith(20);
    expect(state.dueWords).toEqual(dueWords);
    expect(state.currentWord?.wordId).toBe(101);
    expect(state.reviewedCount).toBe(0);
    expect(state.correctCount).toBe(0);
    expect(state.wrongCount).toBe(0);
  });

  it('提交“记住了”后应累计正确数并自动切换到下一词', async () => {
    vi.mocked(reviewService.submitReview).mockResolvedValue({
      message: 'ok',
      result: {
        wordId: 101,
        isCorrect: true,
        status: 'mastered',
        masteryLevel: 3,
        nextReview: '2026-04-05T00:00:00.000Z',
        reviewCount: 2
      }
    });

    useReviewStore.setState({
      dueWords,
      currentWordIndex: 0,
      currentWord: dueWords[0],
      reviewedCount: 0,
      correctCount: 0,
      wrongCount: 0,
      isLoading: false,
      error: null,
      overview: null
    });

    await useReviewStore.getState().submitReview(3);

    expect(reviewService.submitReview).toHaveBeenCalledWith({
      wordId: 101,
      isCorrect: true,
      level: 3
    });
    expect(useReviewStore.getState().reviewedCount).toBe(1);
    expect(useReviewStore.getState().correctCount).toBe(1);
    expect(useReviewStore.getState().wrongCount).toBe(0);

    await vi.advanceTimersByTimeAsync(300);

    expect(useReviewStore.getState().currentWord?.wordId).toBe(102);
    expect(useReviewStore.getState().currentWordIndex).toBe(1);
  });
});
