/**
 * Fórmula progresiva simple para MVP:
 * Nivel 1: 0–149 XP | Nivel 2: 150–299 XP | Nivel 3: 300–449 XP...
 */
export const XP_PER_LEVEL = 150;

export function calculateLevelFromXp(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(xp / XP_PER_LEVEL) + 1;
}

export function getLevelProgress(xp: number) {
  const level = calculateLevelFromXp(xp);
  const currentLevelMinXp = (level - 1) * XP_PER_LEVEL;
  const nextLevelMinXp = level * XP_PER_LEVEL;
  const xpIntoLevel = xp - currentLevelMinXp;
  const progressPercent = Math.min(100, Math.round((xpIntoLevel / XP_PER_LEVEL) * 100));

  return {
    level,
    xp,
    currentLevelMinXp,
    nextLevelMinXp,
    xpToNextLevel: nextLevelMinXp - xp,
    progressPercent,
  };
}
