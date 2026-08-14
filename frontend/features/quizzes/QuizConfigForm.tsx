'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Label, Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils/format';
import { Difficulty } from '@/types';

export interface QuizConfig {
  numQuestions: number;
  difficulty: Difficulty;
  questionTypes: string[];
  topic?: string;
}

const NUM_OPTIONS = [5, 10, 15, 20];
const DIFFICULTY_OPTIONS: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'mixed', label: 'Mixed' },
];
const QUESTION_TYPE_OPTIONS = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'multiple_select', label: 'Multiple select' },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-sm px-3 py-1.5 text-[12.5px] font-medium transition-colors border',
        active
          ? 'bg-accent-subtle text-accent-text border-accent/30'
          : 'bg-surface text-ink-500 border-border hover:border-border-strong hover:text-ink-800',
      )}
    >
      {children}
    </button>
  );
}

export function QuizConfigForm({ onGenerate, loading }: { onGenerate: (config: QuizConfig) => void; loading: boolean }) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState<Difficulty>('mixed');
  const [types, setTypes] = useState<string[]>(['mcq']);
  const [topic, setTopic] = useState('');

  const toggleType = (value: string) => {
    setTypes((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));
  };

  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-6 space-y-5">
      <div>
        <Label>Number of questions</Label>
        <div className="flex gap-2">
          {NUM_OPTIONS.map((n) => (
            <Chip key={n} active={numQuestions === n} onClick={() => setNumQuestions(n)}>
              {n}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <Label>Difficulty</Label>
        <div className="flex gap-2">
          {DIFFICULTY_OPTIONS.map((opt) => (
            <Chip key={opt.value} active={difficulty === opt.value} onClick={() => setDifficulty(opt.value)}>
              {opt.label}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <Label>Question types</Label>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPE_OPTIONS.map((opt) => (
            <Chip key={opt.value} active={types.includes(opt.value)} onClick={() => toggleType(opt.value)}>
              {opt.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="max-w-sm">
        <Label>Focus topic (optional)</Label>
        <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Deadlocks" />
      </div>

      <Button
        onClick={() =>
          onGenerate({ numQuestions, difficulty, questionTypes: types.length ? types : ['mcq'], topic: topic.trim() || undefined })
        }
        loading={loading}
      >
        <Sparkles className="h-3.5 w-3.5" />
        Generate quiz
      </Button>
    </div>
  );
}
