import { useState } from 'react';
import { View } from 'react-native';
import { addDays, todayKey } from '../lib/dates';
import { getPrefs } from '../lib/prefs';
import { create, remove, update } from '../lib/store';
import { space } from '../lib/theme';
import type { Task, TaskCategory, TaskPriority } from '../lib/types';
import { DateStepper } from './DateStepper';
import { confirmDelete, taskCategoryLabels } from './TaskRow';
import { Button, Chip, Input, Sheet, T, styles } from './ui';

const times = ['08:00', '10:00', '13:00', '18:00', '21:00'];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Add or edit a task: title, day, time, category, priority and notes. */
export function TaskSheet({ task, initialDate, onClose }: { task?: Task; initialDate?: string | null; onClose: () => void }) {
  const today = todayKey();
  const [title, setTitle] = useState(task?.title ?? '');
  const [dueDate, setDueDate] = useState<string | null>(task ? task.dueDate : (initialDate ?? today));
  const [dueTime, setDueTime] = useState(task?.dueTime ?? '');
  const [category, setCategory] = useState<TaskCategory | null>(task?.category ?? null);
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const timeOk = !dueTime || timePattern.test(dueTime);

  function save() {
    if (!title.trim() || !timeOk) return;
    const fields = {
      title: title.trim(),
      dueDate,
      dueTime: dueDate && dueTime ? dueTime : null,
      category,
      priority,
      notes: notes.trim() || null,
    };
    if (task) update('tasks', task.id, fields);
    else create('tasks', { ...fields, workspace: getPrefs().mode, status: 'TODO', completedAt: null });
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <View style={styles.grid2}>
          {task ? (
            <Button
              variant="danger"
              label="Delete"
              onPress={() =>
                confirmDelete('this task', () => {
                  remove('tasks', task.id);
                  onClose();
                })
              }
            />
          ) : null}
          <Button style={{ flex: 1 }} label="Save" onPress={save} disabled={!title.trim() || !timeOk} />
        </View>
      }
    >
      <Input label="What needs doing?" value={title} onChangeText={setTitle} placeholder="Pay electricity bill" autoFocus={!task} />

      <View style={{ gap: space.sm }}>
        <T variant="label">When</T>
        <View style={styles.wrap}>
          <Chip label="Today" selected={dueDate === today} onPress={() => setDueDate(today)} />
          <Chip label="Tomorrow" selected={dueDate === addDays(today, 1)} onPress={() => setDueDate(addDays(today, 1))} />
          <Chip label="Next week" selected={dueDate === addDays(today, 7)} onPress={() => setDueDate(addDays(today, 7))} />
          <Chip label="Some day" selected={dueDate === null} onPress={() => setDueDate(null)} />
        </View>
        {dueDate ? <DateStepper label="Day" value={dueDate} onChange={setDueDate} allowFuture /> : null}
      </View>

      {dueDate ? (
        <View style={{ gap: space.sm }}>
          <T variant="label">Time (optional)</T>
          <View style={styles.wrap}>
            <Chip label="Any time" selected={!dueTime} onPress={() => setDueTime('')} />
            {times.map((t) => (
              <Chip key={t} label={t} selected={dueTime === t} onPress={() => setDueTime(t)} />
            ))}
          </View>
          <Input value={dueTime} onChangeText={setDueTime} placeholder="Or type a time, like 16:30" accessibilityLabel="Time" maxLength={5} />
          {!timeOk ? <T variant="label">Use 24-hour time, like 07:45 or 16:30</T> : null}
        </View>
      ) : null}

      <View style={{ gap: space.sm }}>
        <T variant="label">Category</T>
        <View style={styles.wrap}>
          {(Object.keys(taskCategoryLabels) as TaskCategory[]).map((cat) => (
            <Chip
              key={cat}
              label={taskCategoryLabels[cat]}
              selected={category === cat}
              onPress={() => setCategory(category === cat ? null : cat)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label">Priority</T>
        <View style={styles.wrap}>
          {(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => (
            <Chip key={p} label={p[0] + p.slice(1).toLowerCase()} selected={priority === p} onPress={() => setPriority(p)} />
          ))}
        </View>
      </View>

      <Input label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Account number, where, who..." multiline />
    </Sheet>
  );
}
