"use client";

import { useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Card, CardHeader, ConfirmModal, Field, Input, PageHeader, Select, Toggle } from "@/components/ui";
import { toast } from "@/components/toast";

const SCALE = [
  ["A1", "91–100"], ["A2", "81–90"], ["B1", "71–80"], ["B2", "61–70"], ["C1", "51–60"], ["C2", "41–50"], ["D", "33–40"], ["E", "Below 33"],
];

export default function SettingsPage() {
  const institute = useStore((s) => s.institute);
  const setInstitute = useStore((s) => s.setInstitute);
  const hydrate = useStore((s) => s.hydrate);
  const [form, setForm] = useState(institute);
  const [reset, setReset] = useState(false);
  const [defaults, setDefaults] = useState({ negative: true, shuffle: true, fullscreen: true, results: true, webcam: false, ip: false });

  return (
    <>
      <PageHeader title="Settings" sub="Institution profile, exam defaults and grading." crumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Institution" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="School name" className="sm:col-span-2"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="City / State"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
            <Field label="Affiliation code"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field>
            <Field label="Academic session">
              <Select value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
                <option>2025–26</option><option>2026–27</option><option>2027–28</option>
              </Select>
            </Field>
            <Field label="Session start"><Input type="date" defaultValue="2026-04-01" /></Field>
            <div className="sm:col-span-2"><Button onClick={() => { setInstitute(form).then((ok) => ok && toast("Institution saved")); }}><Save className="h-4 w-4" /> Save</Button></div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Exam defaults" sub="Pre-selected when teachers create a new test" />
          <div className="space-y-4 p-5">
            <Toggle checked={defaults.negative} onChange={(v) => setDefaults({ ...defaults, negative: v })} label="Negative marking" sub="−0.25 on MCQ & Assertion-Reason by default" />
            <Toggle checked={defaults.shuffle} onChange={(v) => setDefaults({ ...defaults, shuffle: v })} label="Shuffle options" sub="Each student sees options in a different order" />
            <Toggle checked={defaults.fullscreen} onChange={(v) => setDefaults({ ...defaults, fullscreen: v })} label="Lock exams to full screen" sub="Exiting full screen counts as a violation" />
            <Toggle checked={defaults.results} onChange={(v) => setDefaults({ ...defaults, results: v })} label="Instant results" sub="Show score immediately for auto-graded tests" />
            <Toggle checked={defaults.webcam} onChange={(v) => setDefaults({ ...defaults, webcam: v })} label="Webcam snapshots" sub="Capture a photo every 2 minutes (needs backend)" />
            <Toggle checked={defaults.ip} onChange={(v) => setDefaults({ ...defaults, ip: v })} label="Restrict to school network" sub="Allow exams only from lab IP addresses" />
          </div>
        </Card>

        <Card>
          <CardHeader title="Grading scale" sub="CBSE 9-point scale" />
          <div className="grid grid-cols-4 gap-3 p-5">
            {SCALE.map(([g, r]) => (
              <div key={g} className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-lg font-extrabold text-brand-700">{g}</div>
                <div className="text-xs text-muted">{r}%</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Data" />
          <div className="p-5">
            <p className="text-sm text-muted">Everything is saved on the school&apos;s server. Reload to pick up changes made by other staff since you signed in.</p>
            <Button variant="secondary" className="mt-4" onClick={() => setReset(true)}><RotateCcw className="h-4 w-4" /> Reload from server</Button>
          </div>
        </Card>
      </div>
      <ConfirmModal open={reset} onClose={() => setReset(false)} title="Reload data?" body="The latest boards, classes, people, questions, tests and results will be loaded from the server." confirmLabel="Reload" onConfirm={() => { hydrate().then(() => { setForm(useStore.getState().institute); toast("Data reloaded"); }).catch(() => toast("Couldn't reach the server", "error")); }} />
    </>
  );
}
