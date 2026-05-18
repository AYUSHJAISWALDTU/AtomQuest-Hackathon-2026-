import type { Goal, Achievement } from "@/lib/db";

export type GoalWithAchievements = Goal & { achievements: Achievement[] };

export function computeScore(goal: Goal, achievement: Achievement | undefined): number | null {
  if (!achievement || achievement.actual == null || achievement.actual === "") return null;
  const actual = parseFloat(achievement.actual);
  const target = parseFloat(goal.target);

  switch (goal.uomType) {
    case "min": {
      if (isNaN(actual) || isNaN(target) || target === 0) return null;
      return Math.min(200, Math.round((actual / target) * 100));
    }
    case "max": {
      if (isNaN(actual) || actual === 0) return null;
      return Math.min(200, Math.round((target / actual) * 100));
    }
    case "zero":
      return Number(achievement.actual) === 0 ? 100 : 0;
    case "timeline": {
      if (!achievement.actual || !goal.target) return null;
      return new Date(achievement.actual) <= new Date(goal.target) ? 100 : 50;
    }
  }
}

export function overallScore(goals: GoalWithAchievements[]): number | null {
  let total = 0, weight = 0;
  for (const g of goals) {
    const scores = g.achievements
      .sort((a, b) => a.quarter.localeCompare(b.quarter))
      .map((a) => computeScore(g, a))
      .filter((s): s is number => s != null);
    if (scores.length) {
      const latest = scores[scores.length - 1];
      total += latest * g.weightage;
      weight += g.weightage;
    }
  }
  return weight > 0 ? Math.round(total / weight) : null;
}

export function findAchievement(goal: GoalWithAchievements, quarter: string): Achievement | undefined {
  return goal.achievements.find((a) => a.quarter === quarter);
}
