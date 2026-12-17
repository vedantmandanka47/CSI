'use client';

import React from 'react';
import type { CommitteeWorkspaceDetails, TaskResponse } from '@csi/shared';
import { Plus, Trash2, Clock, Flag, Filter } from 'lucide-react';

interface WorkspaceTasksTabProps {
  workspace: CommitteeWorkspaceDetails;
  filteredTasks: TaskResponse[];
  taskFilterStatus: string;
  setTaskFilterStatus: (val: string) => void;
  taskFilterPriority: string;
  setTaskFilterPriority: (val: string) => void;
  showNewTaskForm: boolean;
  setShowNewTaskForm: (val: boolean) => void;
  taskTitle: string;
  setTaskTitle: (val: string) => void;
  taskDesc: string;
  setTaskDesc: (val: string) => void;
  taskPriority: string;
  setTaskPriority: (val: string) => void;
  taskAssignee: string;
  setTaskAssignee: (val: string) => void;
  taskDueDate: string;
  setTaskDueDate: (val: string) => void;
  onCreateTask: (e: React.FormEvent) => Promise<void>;
  onUpdateTaskStatus: (taskId: string, newStatus: string) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export function WorkspaceTasksTab({
  workspace,
  filteredTasks,
  taskFilterStatus,
  setTaskFilterStatus,
  taskFilterPriority,
  setTaskFilterPriority,
  showNewTaskForm,
  setShowNewTaskForm,
  taskTitle,
  setTaskTitle,
  taskDesc,
  setTaskDesc,
  taskPriority,
  setTaskPriority,
  taskAssignee,
  setTaskAssignee,
  taskDueDate,
  setTaskDueDate,
  onCreateTask,
  onUpdateTaskStatus,
  onDeleteTask,
}: WorkspaceTasksTabProps) {
  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-text">
            <Filter className="h-3.5 w-3.5 text-text-muted" />
            <span className="font-medium text-text-muted">Status:</span>
            <select
              value={taskFilterStatus}
              onChange={(e) => setTaskFilterStatus(e.target.value)}
              className="bg-transparent font-medium text-text outline-none"
            >
              <option value="all">All</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-text">
            <Flag className="h-3.5 w-3.5 text-text-muted" />
            <span className="font-medium text-text-muted">Priority:</span>
            <select
              value={taskFilterPriority}
              onChange={(e) => setTaskFilterPriority(e.target.value)}
              className="bg-transparent font-medium text-text outline-none"
            >
              <option value="all">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        <button
          onClick={() => setShowNewTaskForm(!showNewTaskForm)}
          className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {showNewTaskForm && (
        <form onSubmit={onCreateTask} className="rounded-lg border border-border bg-surface p-6 shadow-sm space-y-4">
          <h3 className="font-display text-md font-bold text-text">Create Committee Task</h3>
          <div>
            <label className="block text-xs font-semibold text-text mb-1">Title</label>
            <input
              type="text"
              required
              placeholder="Task title (min 3 chars)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              placeholder="Supporting instructions, links, or requirements"
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text mb-1">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
                className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text mb-1">Assignee (Optional)</label>
              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none"
              >
                <option value="">Unassigned</option>
                {workspace.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name} ({m.roleName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text mb-1">Due Date (Optional)</label>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              Create Task
            </button>
            <button
              type="button"
              onClick={() => setShowNewTaskForm(false)}
              className="rounded-md border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-raised"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filteredTasks.map((t) => (
          <div key={t.id} className="rounded-lg border border-border bg-surface p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-text">{t.title}</span>
                <span className="rounded-pill bg-surface-raised px-2 py-0.5 text-[10px] font-semibold text-primary uppercase">
                  {t.priority}
                </span>
              </div>
              {t.description && <p className="text-xs text-text-muted">{t.description}</p>}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-text-muted pt-1">
                {t.assignedTo && <span>Assigned: {t.assignedTo.fullName}</span>}
                {t.dueDate && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Due {new Date(t.dueDate).toLocaleDateString()}
                  </span>
                )}
                <span>Created by {t.createdBy?.fullName}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <select
                value={t.status}
                onChange={(e) => void onUpdateTaskStatus(t.id, e.target.value)}
                className="rounded-md border border-border bg-canvas px-2.5 py-1.5 text-xs font-semibold text-primary uppercase"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <button
                onClick={() => void onDeleteTask(t.id)}
                className="rounded-md p-1.5 text-text-muted hover:text-accent hover:bg-surface-raised"
                title="Delete task"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {filteredTasks.length === 0 && (
          <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-text-muted">
            No tasks match the active filters.
          </div>
        )}
      </div>
    </div>
  );
}
