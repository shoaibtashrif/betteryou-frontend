'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import { fetchOnboardingQuestions } from '@/lib/apiClient';
import { OnboardingQuestion } from '@/lib/types';
import { BetterYouMark } from '@/components/V3AuthVisual';

export default function OnboardingPage() {
  const router = useRouter();
  const { authUser, completeOnboarding } = useAppContext();
  const [started, setStarted] = useState(false);
  const [questions, setQuestions] = useState<OnboardingQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void fetchOnboardingQuestions()
      .then(setQuestions)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load questions');
      });
  }, []);

  const selectAnswer = async (questionId: string, optionId: string) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);
    setError('');
    if (index < questions.length - 1) {
      window.setTimeout(() => setIndex((value) => value + 1), 180);
      return;
    }
    setSubmitting(true);
    try {
      await completeOnboarding(nextAnswers);
      router.replace(authUser?.role === 'admin' ? '/admin' : '/coach');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your preferences');
      setSubmitting(false);
    }
  };

  const question = questions[index];

  return (
    <div className="v3-onboarding-page">
      <header className="v3-onboarding-top">
        <div className="v3-onboarding-brand">
          <BetterYouMark size={24} />
          <span>BetterYou</span>
        </div>
        {started && questions.length > 0 && (
          <span className="v3-onboarding-step-label">
            Step {index + 1} of {questions.length}
          </span>
        )}
      </header>

      <main className="v3-onboarding-center">
        {!started ? (
          <div className="v3-onboarding-welcome">
            <div className="v3-onboarding-emblem">
              <BetterYouMark size={54} />
            </div>
            <h1>Hi, I&apos;m your coach.</h1>
            <p>Let&apos;s set up your first week. It takes about 60 seconds.</p>
            <button type="button" className="v3-onboarding-cta" onClick={() => setStarted(true)}>
              Let&apos;s go →
            </button>
          </div>
        ) : (
          <section className="v3-onboarding-card">
            <div className="v3-onboarding-bar" aria-label={`Step ${index + 1} of ${questions.length}`}>
              <span style={{ width: questions.length ? `${((index + 1) / questions.length) * 100}%` : '10%' }} />
            </div>

            {question ? (
              <>
                <h2>{question.question}</h2>
                <div className="v3-onboarding-options">
                  {question.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`v3-onboarding-opt${answers[question.id] === option.id ? ' is-selected' : ''}`}
                      disabled={submitting}
                      onClick={() => void selectAnswer(question.id, option.id)}
                    >
                      <span>{option.label}</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ padding: '24px 0' }}>
                <div className="v3-skel" style={{ height: 28, width: '70%', marginBottom: 16 }} />
                <div className="v3-skel" style={{ height: 50, width: '100%', marginBottom: 10 }} />
                <div className="v3-skel" style={{ height: 50, width: '100%' }} />
              </div>
            )}

            <div className="v3-onboarding-actions">
              {index > 0 && !submitting && (
                <button type="button" className="v3-onboarding-back" onClick={() => setIndex(index - 1)}>
                  ← Back
                </button>
              )}
              {submitting && <p style={{ color: '#7DD3FC', margin: 0 }}>Personalizing your coach…</p>}
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Dotted mountain wave footer matching onboarding_1.png */}
      <svg className="v3-onboarding-dots" viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M0 140 L180 80 L310 108 L590 38 L860 112 L1010 86 L1200 135"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeDasharray="1 18"
          strokeLinecap="round"
        />
        <path
          d="M0 158 L180 100 L310 126 L590 58 L860 130 L1010 106 L1200 152"
          fill="none"
          stroke="#4A9BE0"
          strokeOpacity="0.55"
          strokeWidth="2.5"
          strokeDasharray="1 18"
          strokeLinecap="round"
        />
        <path
          d="M0 174 L180 118 L310 144 L590 78 L860 148 L1010 124 L1200 168"
          fill="none"
          stroke="#4A9BE0"
          strokeOpacity="0.28"
          strokeWidth="2"
          strokeDasharray="1 18"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
