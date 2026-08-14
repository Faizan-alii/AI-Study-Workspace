'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { studyPlanApi } from '@/lib/api/features';
import { Button } from '@/components/ui/Button';
import { Label, Input, Select, Textarea } from '@/components/ui/Input';
import { StudyPlanTimeline } from '@/features/study-plan/StudyPlanTimeline';
import { ProgressSteps } from '@/components/feedback/ProgressSteps';
import { StudyPlanSkeleton } from '@/components/feedback/Skeletons';
import { useToast } from '@/components/feedback/Toast';
import { StudyPlan } from '@/types';

const STEPS = [
  { label: 'Reviewing your topics', durationMs: 900 },
  { label: 'Balancing your schedule', durationMs: 1400 },
  { label: 'Adding revision and quiz sessions', durationMs: 1600 },
];

export default function StudyPlanPage() {
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState(2);
  const [confidence, setConfidence] = useState<'low' | 'medium' | 'high'>('medium');
  const [topics, setTopics] = useState('');
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const { push } = useToast();

  const generate = async () => {
    if (!subject.trim() || !examDate) {
      push({ tone: 'error', title: 'A little more information needed', description: 'Please add a subject and exam date.' });
      return;
    }
    setGenerating(true);
    setPlan(null);
    try {
      const result = await studyPlanApi.create({
        subject: subject.trim(),
        examDate,
        hoursPerDay,
        confidence,
        topics: topics
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setPlan(result);
    } catch (err: any) {
      push({ tone: 'error', title: "Couldn't build that plan", description: err?.message });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-ink-900">Study Plan</h1>
        <p className="text-[13.5px] text-ink-500 mt-1.5">A day-by-day plan, paced to your exam date.</p>
      </div>

      {!plan && !generating && (
        <div className="rounded-lg border border-border bg-surface px-6 py-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <Label>Subject</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Operating Systems" />
            </div>
            <div>
              <Label>Exam date</Label>
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </div>
            <div>
              <Label>Hours available per day</Label>
              <Select value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    {h} hour{h > 1 ? 's' : ''}/day
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Current confidence</Label>
              <Select value={confidence} onChange={(e) => setConfidence(e.target.value as any)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Topics (comma-separated, optional)</Label>
            <Textarea
              rows={2}
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="e.g. Process scheduling, Deadlocks, Memory management"
            />
          </div>
          <Button onClick={generate}>
            <Sparkles className="h-3.5 w-3.5" />
            Build my plan
          </Button>
        </div>
      )}

      {generating && (
        <div className="rounded-lg border border-border bg-surface px-6 py-6">
          <ProgressSteps steps={STEPS} done={!generating} />
          <div className="mt-6">
            <StudyPlanSkeleton />
          </div>
        </div>
      )}

      {plan && !generating && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-serif text-[17px] text-ink-900">{plan.subject}</p>
              <p className="text-[12.5px] text-ink-500 mt-0.5">Exam on {plan.examDate}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setPlan(null)}>
              New plan
            </Button>
          </div>
          <StudyPlanTimeline days={plan.days} />
        </div>
      )}
    </div>
  );
}
