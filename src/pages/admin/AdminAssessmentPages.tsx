import React, { useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../../components/ui';
import { formatDateOnlyIST, parseCsvText } from '../../lib/utils';
import type { DifficultyLevel, PracticeCategory } from '../../types/lms';

const SAMPLE_CSV = `prompt,option_a,option_b,option_c,option_d,correct,explanation,difficulty,marks,negative_marks,topic
"Which river flowed near the Harappan site of Lothal?",Ravi,Bhogava,Indus,Ghaggar,b,"Lothal dockyard was linked to the Bhogava river in Gujarat.",easy,2,0.5,Harappan Geography
"Who authored the Arthashastra?",Megasthenes,Kautilya,Banabhatta,Kalidasa,b,"Kautilya (Chanakya) compiled the Arthashastra treatise on statecraft.",easy,2,0.5,Mauryan Empire`;

export const AdminQuestionsPage: React.FC<{ pyqOnly?: boolean }> = ({ pyqOnly = false }) => {
  const { user } = useAuth();
  const { db, createQuestion, bulkAddQuestions, deleteQuestion } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [batchFilter, setBatchFilter] = useState('All');

  const [form, setForm] = useState({
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correct: 'a',
    explanation: '',
    subjectId: db.subjects[0]?.id ?? 'sub-hist',
    batchId: db.batches[0]?.id ?? 'batch-a',
    difficulty: 'medium' as DifficultyLevel,
    marks: 2,
    negativeMarks: 0.5,
    topicTag: 'General',
    isPyq: pyqOnly,
    pyqExamName: 'UPSC Prelims (Sample)',
    pyqYear: 2023,
  });

  const list = db.questions.filter((q) => {
    if (pyqOnly && !q.isPyq) return false;
    if (batchFilter !== 'All' && !q.batchIds.includes(batchFilter)) return false;
    return true;
  });

  const handleImportCsv = () => {
    if (!user) return;
    const { headers, rows } = parseCsvText(csvText);
    const required = ['prompt', 'option_a', 'option_b', 'option_c', 'option_d', 'correct'];
    const missing = required.filter((h) => !headers.includes(h));
    if (missing.length > 0) {
      setCsvErrors([`Missing required CSV columns: ${missing.join(', ')}`]);
      return;
    }

    const errors: string[] = [];
    const validItems: Parameters<typeof bulkAddQuestions>[0] = [];
    const col = (name: string) => headers.indexOf(name);

    rows.forEach((r, idx) => {
      const prompt = r[col('prompt')] ?? '';
      const correct = (r[col('correct')] ?? '').toLowerCase();
      if (!prompt) {
        errors.push(`Row ${idx + 2}: prompt is empty.`);
        return;
      }
      if (!['a', 'b', 'c', 'd'].includes(correct)) {
        errors.push(`Row ${idx + 2}: "correct" must be a, b, c, or d (got "${correct}").`);
        return;
      }
      validItems.push({
        batchIds: [form.batchId],
        subjectId: form.subjectId,
        type: 'single_choice',
        prompt,
        options: [
          { id: 'a', text: r[col('option_a')] ?? 'Option A' },
          { id: 'b', text: r[col('option_b')] ?? 'Option B' },
          { id: 'c', text: r[col('option_c')] ?? 'Option C' },
          { id: 'd', text: r[col('option_d')] ?? 'Option D' },
        ],
        correctOptionIds: [correct],
        explanation: r[col('explanation')] ?? 'Explanation pending.',
        difficulty: (['easy', 'medium', 'hard'].includes(r[col('difficulty')] ?? '')
          ? r[col('difficulty')]
          : 'medium') as DifficultyLevel,
        marks: Number(r[col('marks')]) || 2,
        negativeMarks: Number(r[col('negative_marks')]) || 0.5,
        topicTag: r[col('topic')] ?? 'Imported',
        isPyq: pyqOnly,
        pyqExamName: pyqOnly ? 'Imported Sample PYQ' : undefined,
        pyqYear: pyqOnly ? 2023 : undefined,
        isPublished: true,
        createdBy: user.id,
      });
    });

    setCsvErrors(errors);
    if (validItems.length > 0) {
      const count = bulkAddQuestions(validItems, user);
      showToast(`Imported ${count} questions`, 'success', errors.length ? `${errors.length} rows skipped.` : 'All rows passed validation.');
      if (errors.length === 0) setCsvOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={pyqOnly ? 'PYQ Library Management' : 'MCQ Question Bank'}
        description={
          pyqOnly
            ? 'Manage sample previous-year-style questions with exam year and source metadata.'
            : 'Author single-choice MCQs with explanations, negative marking, or bulk-import via CSV.'
        }
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => setCsvOpen(true)}>
              <Upload className="h-4 w-4" /> CSV Import
            </Button>
            <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add question
            </Button>
          </>
        }
      />

      <Select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="max-w-xs">
        <option value="All">All batches</option>
        {db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </Select>

      <div className="space-y-3">
        {list.map((q) => (
          <Card key={q.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={q.isPyq ? 'violet' : 'blue'}>{q.isPyq ? `${q.pyqExamName} ${q.pyqYear}` : 'MCQ'}</Badge>
                <Badge tone="neutral">{q.difficulty}</Badge>
                <Badge tone="green">+{q.marks} / -{q.negativeMarks}</Badge>
                {q.batchIds.map((bid) => (
                  <Badge key={bid} tone="navy">{db.batches.find((b) => b.id === bid)?.code}</Badge>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!user) return;
                  deleteQuestion(q.id, user);
                  showToast('Question deleted', 'success');
                }}
                className="rounded p-1 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[#172554]">{q.prompt}</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Correct option: <strong className="uppercase text-[#16A34A]">{q.correctOptionIds.join(', ')}</strong> · {q.explanation}
            </p>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create MCQ" size="lg">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            createQuestion(
              {
                batchIds: [form.batchId],
                subjectId: form.subjectId,
                type: 'single_choice',
                prompt: form.prompt,
                options: [
                  { id: 'a', text: form.optA },
                  { id: 'b', text: form.optB },
                  { id: 'c', text: form.optC },
                  { id: 'd', text: form.optD },
                ],
                correctOptionIds: [form.correct],
                explanation: form.explanation,
                difficulty: form.difficulty,
                marks: Number(form.marks) || 2,
                negativeMarks: Number(form.negativeMarks) || 0,
                topicTag: form.topicTag,
                isPyq: form.isPyq,
                pyqExamName: form.isPyq ? form.pyqExamName : undefined,
                pyqYear: form.isPyq ? Number(form.pyqYear) : undefined,
                isPublished: true,
                createdBy: user.id,
              },
              user
            );
            showToast('Question added', 'success');
            setModalOpen(false);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div><FieldLabel required>Batch</FieldLabel><Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
            <div><FieldLabel required>Subject</FieldLabel><Select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>{db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          </div>
          <div><FieldLabel required>Question prompt</FieldLabel><Textarea rows={2} required value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><FieldLabel required>Option A</FieldLabel><Input required value={form.optA} onChange={(e) => setForm({ ...form, optA: e.target.value })} /></div>
            <div><FieldLabel required>Option B</FieldLabel><Input required value={form.optB} onChange={(e) => setForm({ ...form, optB: e.target.value })} /></div>
            <div><FieldLabel required>Option C</FieldLabel><Input required value={form.optC} onChange={(e) => setForm({ ...form, optC: e.target.value })} /></div>
            <div><FieldLabel required>Option D</FieldLabel><Input required value={form.optD} onChange={(e) => setForm({ ...form, optD: e.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div><FieldLabel>Correct</FieldLabel><Select value={form.correct} onChange={(e) => setForm({ ...form, correct: e.target.value })}><option value="a">A</option><option value="b">B</option><option value="c">C</option><option value="d">D</option></Select></div>
            <div><FieldLabel>Difficulty</FieldLabel><Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as DifficultyLevel })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></Select></div>
            <div><FieldLabel>Marks</FieldLabel><Input type="number" step="0.5" value={form.marks} onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })} /></div>
            <div><FieldLabel>Negative</FieldLabel><Input type="number" step="0.25" value={form.negativeMarks} onChange={(e) => setForm({ ...form, negativeMarks: Number(e.target.value) })} /></div>
          </div>
          <div><FieldLabel>Explanation</FieldLabel><Textarea rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save question</Button>
          </div>
        </form>
      </Modal>

      <Modal open={csvOpen} onClose={() => setCsvOpen(false)} title="Bulk CSV Question Import" size="lg">
        <div className="space-y-4">
          <p className="text-xs text-[#64748B]">
            Paste CSV rows matching the header template. Every row is validated before insertion.
          </p>
          <Textarea rows={7} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="font-mono text-xs" />
          {csvErrors.length > 0 && (
            <div className="rounded-lg border border-[#DC2626]/30 bg-[#FEE2E2] p-3 text-xs text-[#991B1B]">
              {csvErrors.map((err, i) => <p key={i}>{err}</p>)}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCsvOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleImportCsv}>Validate & Import</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const AdminPracticeSetsPage: React.FC<{ category: PracticeCategory }> = ({ category }) => {
  const { user } = useAuth();
  const { db, createPracticeSet, deletePracticeSet } = useData();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    batchId: db.batches[0]?.id ?? 'batch-a',
    subjectId: db.subjects[0]?.id ?? 'sub-hist',
    durationMinutes: 15,
    dueDate: new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10),
    selectedQuestionIds: [] as string[],
    negativeMarkingEnabled: true,
  });

  const sets = db.practiceSets.filter((s) =>
    category === 'dpp' ? s.category === 'dpp' : s.category === 'mock_test' || s.category === 'custom_test' || s.category === 'pyq'
  );

  const availableQs = db.questions.filter((q) => q.batchIds.includes(form.batchId));

  return (
    <div className="space-y-6">
      <PageHeader
        title={category === 'dpp' ? 'DPP Management' : 'Tests & Results'}
        description={
          category === 'dpp'
            ? 'Assign daily practice sets linked to batches and chapters, and track student submissions.'
            : 'Manage mock tests, sample PYQ sets, and review authoritative student scores.'
        }
        actions={
          <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            {category === 'dpp' ? 'Create DPP' : 'Create test set'}
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {sets.map((set) => {
          const attemptsCount = db.attempts.filter((a) => a.practiceSetId === set.id).length;
          return (
            <Card key={set.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="blue">{db.batches.find((b) => b.id === set.batchId)?.code}</Badge>
                  <Badge tone={set.category === 'dpp' ? 'amber' : 'violet'}>{set.category.toUpperCase()}</Badge>
                  <Badge tone="green">{attemptsCount} attempts</Badge>
                </div>
                <button
                  type="button"
                  onClick={() => user && deletePracticeSet(set.id, user)}
                  className="rounded p-1 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-[#172554]">{set.title}</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                {set.questionIds.length} Qs · {set.totalMarks} marks · {set.durationMinutes} min
                {set.dueDate ? ` · Due ${formatDateOnlyIST(set.dueDate)}` : ''}
              </p>
            </Card>
          );
        })}
      </div>

      {/* Recent Attempts Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#E2E8F0] px-5 py-3">
          <h3 className="text-sm font-bold text-[#172554]">Recent student attempts</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
              <tr>
                <th className="px-4 py-2.5 font-bold">Student</th>
                <th className="px-4 py-2.5 font-bold">Practice Set</th>
                <th className="px-4 py-2.5 font-bold">Score</th>
                <th className="px-4 py-2.5 font-bold">Accuracy</th>
                <th className="px-4 py-2.5 font-bold">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {db.attempts.slice(0, 8).map((att) => (
                <tr key={att.id}>
                  <td className="px-4 py-2.5 font-semibold text-[#172554]">{db.users.find((u) => u.id === att.studentId)?.fullName ?? 'Student'}</td>
                  <td className="px-4 py-2.5">{db.practiceSets.find((s) => s.id === att.practiceSetId)?.title ?? att.practiceSetId}</td>
                  <td className="px-4 py-2.5 font-bold tabular-nums">{att.score}/{att.maxScore}</td>
                  <td className="px-4 py-2.5"><Badge tone={att.accuracyPercent >= 70 ? 'green' : 'amber'}>{att.accuracyPercent}%</Badge></td>
                  <td className="px-4 py-2.5 text-[#64748B]">{formatDateOnlyIST(att.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={category === 'dpp' ? 'Create DPP' : 'Create Test Set'} size="lg">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!user) return;
            const qIds = form.selectedQuestionIds.length > 0 ? form.selectedQuestionIds : availableQs.slice(0, 2).map((q) => q.id);
            const totalMarks = qIds.reduce((sum, id) => sum + (db.questions.find((q) => q.id === id)?.marks ?? 2), 0);
            createPracticeSet(
              {
                title: form.title,
                description: form.description || 'Assigned practice set.',
                instructions: ['Computed via authoritative scoring engine.'],
                category,
                batchId: form.batchId,
                subjectId: form.subjectId,
                questionIds: qIds,
                durationMinutes: Number(form.durationMinutes) || 10,
                totalMarks,
                negativeMarkingEnabled: form.negativeMarkingEnabled,
                assignedDate: new Date().toISOString(),
                dueDate: new Date(form.dueDate).toISOString(),
                isPublished: true,
                createdBy: user.id,
              },
              user
            );
            showToast('Practice set published', 'success');
            setModalOpen(false);
          }}
        >
          <div><FieldLabel required>Title</FieldLabel><Input required placeholder="DPP 02: Vedic Period Quick Drill" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><FieldLabel>Batch</FieldLabel><Select value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value, selectedQuestionIds: [] })}>{db.batches.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}</Select></div>
            <div><FieldLabel>Duration (min)</FieldLabel><Input type="number" min={2} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} /></div>
            <div><FieldLabel>Due date</FieldLabel><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
          </div>
          <div>
            <FieldLabel>Select questions ({availableQs.length} available in batch)</FieldLabel>
            <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[#E2E8F0] p-2">
              {availableQs.map((q) => {
                const checked = form.selectedQuestionIds.includes(q.id);
                return (
                  <label key={q.id} className="flex cursor-pointer items-start gap-2 rounded p-1.5 text-xs hover:bg-[#F8FAFC]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setForm({
                          ...form,
                          selectedQuestionIds: checked
                            ? form.selectedQuestionIds.filter((id) => id !== q.id)
                            : [...form.selectedQuestionIds, q.id],
                        })
                      }
                    />
                    <span className="text-[#334155]">{q.prompt}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Publish set</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
