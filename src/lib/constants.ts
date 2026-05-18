export const THRUST_AREAS = [
  "Revenue Growth",
  "Operational Excellence",
  "Customer Success",
  "Innovation",
  "People Development",
  "Compliance & Risk",
];

export const UOM_TYPES = [
  { id: "min", label: "Numeric/% — Higher is better", hint: "Sales, NPS, CSAT" },
  { id: "max", label: "Numeric/% — Lower is better", hint: "TAT, Cost, Defect rate" },
  { id: "timeline", label: "Timeline (Date-based)", hint: "Project deadlines" },
  { id: "zero", label: "Zero-based (0 = Success)", hint: "Safety incidents, breaches" },
] as const;

export const QUARTERS = [
  { id: "q1", label: "Q1", window: "July" },
  { id: "q2", label: "Q2", window: "October" },
  { id: "q3", label: "Q3", window: "January" },
  { id: "q4", label: "Q4 / Annual", window: "March–April" },
] as const;

export const PHASES = [
  { id: "goal_setting", label: "Goal Setting" },
  { id: "q1", label: "Q1 Check-in" },
  { id: "q2", label: "Q2 Check-in" },
  { id: "q3", label: "Q3 Check-in" },
  { id: "q4", label: "Q4 / Annual" },
] as const;

export const STATUS_OPTIONS = ["Not Started", "On Track", "Completed"] as const;

export const STATUS_COLORS: Record<string, string> = {
  draft: "bg-stone-100 text-stone-700 ring-stone-200",
  submitted: "bg-amber-50 text-amber-800 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  returned: "bg-rose-50 text-rose-800 ring-rose-200",
  "Not Started": "bg-stone-100 text-stone-700 ring-stone-200",
  "On Track": "bg-sky-50 text-sky-800 ring-sky-200",
  Completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export const ACTION_LABELS: Record<string, string> = {
  goal_create: "Created goal",
  goal_update: "Updated goal",
  goal_delete: "Deleted goal",
  sheet_submit: "Submitted goal sheet",
  sheet_approve: "Approved goal sheet",
  sheet_return: "Returned for rework",
  mgr_checkin: "Logged manager check-in",
  checkin_submit: "Submitted achievement",
  shared_goal_push: "Pushed shared KPI",
  cycle_change: "Changed cycle phase",
  goal_unlock: "Unlocked goal sheet",
};

export const MAX_GOALS = 8;
export const MIN_WEIGHT = 10;
export const TOTAL_WEIGHT = 100;
