import AsyncStorage from '@react-native-async-storage/async-storage';

// The weekly goal a new user picks during the welcome intro, before they've
// signed in or made a crew. Stashed locally so it can pre-fill the first crew's
// target once they land on the crew screen — a small "you already told us"
// touch that makes onboarding feel continuous.

const GOAL_KEY = 'huddle.onboarding.goal';
const SEEN_KEY = 'huddle.onboarding.seenWelcome';

export async function setOnboardingGoal(days: number): Promise<void> {
  try {
    await AsyncStorage.setItem(GOAL_KEY, String(days));
  } catch {
    // best-effort
  }
}

/** Read and clear the stored goal (one-shot). */
export async function takeOnboardingGoal(): Promise<number | null> {
  try {
    const v = await AsyncStorage.getItem(GOAL_KEY);
    if (v) await AsyncStorage.removeItem(GOAL_KEY);
    const n = v ? parseInt(v, 10) : NaN;
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export async function markWelcomeSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(SEEN_KEY, '1');
  } catch {
    // best-effort
  }
}

export async function hasSeenWelcome(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(SEEN_KEY)) === '1';
  } catch {
    return false;
  }
}
