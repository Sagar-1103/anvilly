export interface SuggestionItem {
  label: string;
  prompt: string;
}

export const WEB_SUGGESTIONS: SuggestionItem[] = [
  {
    label: 'Portfolio & Showcase',
    prompt:
      'Build a modern developer portfolio website with an about section, an interactive project showcase with category filters, a skills grid, and a dark mode contact form.',
  },
  {
    label: 'Kanban Task Board',
    prompt:
      'Build a task management Kanban board with columns for To Do, In Progress, and Completed, task priority tags, search filters, and an interactive modal to edit tasks.',
  },
  {
    label: 'Expense & Budget Tracker',
    prompt:
      'Build a personal finance dashboard with monthly budget progress bars, category breakdown charts, an interactive transaction list, and an expense entry form.',
  },
  {
    label: 'Pomodoro Focus Timer',
    prompt:
      'Build a Pomodoro productivity timer with custom work and break intervals, session progress counter, and a clean daily task checklist.',
  },
];

export const MOBILE_SUGGESTIONS: SuggestionItem[] = [
  {
    label: 'Habit & Streak Tracker',
    prompt:
      'Build a mobile habit tracker app with daily completion checkmarks, streak day counters, weekly progress rings, habit category tags, and an add habit modal.',
  },
  {
    label: 'Personal Expense Tracker',
    prompt:
      'Build a mobile expense tracker with account balance summary cards, quick transaction entry form with category icons, and a monthly spending breakdown chart.',
  },
  {
    label: 'Fitness Workout Logger',
    prompt:
      'Build a mobile workout tracker with exercise routine cards, set and rep counters, an interactive rest timer between sets, and workout history summary.',
  },
  {
    label: 'Daily Focus Timer',
    prompt:
      'Build a mobile focus timer app with customizable work sprints, ambient sound selection, session streak statistics, and a minimalist dark aesthetic.',
  },
];
