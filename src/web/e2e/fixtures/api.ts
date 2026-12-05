import type { Page, Route } from '@playwright/test';

export const API_ORIGIN = 'http://api.e2e.test';

export interface SeedActivity {
  id: number;
  description: string;
  level: 1 | 2 | 3;
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  active: boolean;
  position: number;
}

export const SEED_ACTIVITIES: SeedActivity[] = [
  { id: 1, description: 'Read 20 pages', level: 1, monday: true, tuesday: true, wednesday: true, thursday: true, friday: true, active: true, position: 1 },
  { id: 2, description: 'Make the bed', level: 2, monday: true, tuesday: true, wednesday: false, thursday: true, friday: true, active: true, position: 2 },
  { id: 3, description: 'Practice piano', level: 3, monday: true, tuesday: true, wednesday: true, thursday: true, friday: true, active: true, position: 3 },
];

const SEED_BALANCE = 20;

const REWARD_COSTS: Record<number, number> = { 1: 2, 2: 4, 3: 6 };

const buildUser = (admin: boolean) => ({
  id: admin ? 1 : 2,
  name: admin ? 'Admin User' : 'Test Kid',
  email: admin ? 'admin@e2e.test' : 'kid@e2e.test',
  active: true,
  createdAt: '2026-01-05T10:00:00Z',
  lastLoginAt: '2026-11-30T08:30:00Z',
  isAdmin: admin,
  isGoogleAccount: false,
});

const SEED_USERS = [
  buildUser(true),
  buildUser(false),
  { ...buildUser(false), id: 3, name: 'Second Kid', email: 'second.kid@e2e.test', active: false, lastLoginAt: undefined },
];

export interface MockApiOptions {
  admin?: boolean;
  signedIn?: boolean;
  completions?: Record<number, Record<string, boolean>>;
}

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(body),
  });

export async function mockApi(page: Page, { admin = false, signedIn = true, completions: seededCompletions = {} }: MockApiOptions = {}) {
  let activities = SEED_ACTIVITIES.map(activity => ({ ...activity }));
  let completions = seededCompletions;
  let totalPoints = Object.values(seededCompletions).flatMap(days => Object.values(days)).filter(Boolean).length;
  let balance = SEED_BALANCE;

  if (signedIn) {
    await page.addInitScript(() => window.localStorage.setItem('auth_token', 'e2e-fake-token'));
  }

  // The Google sign-in script would slow down or break a run.
  await page.route(/accounts\.google\.com/, route => route.abort());

  await page.route(`${API_ORIGIN}/**`, async route => {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname.replace(/^\/api/, '');

    if (method === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
          'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
        },
      });
    }

    if (method === 'GET' && path === '/Users/me') return json(route, buildUser(admin));
    if (method === 'GET' && path === '/Users') return json(route, SEED_USERS);
    if (method === 'PUT' && path.startsWith('/Users/')) return json(route, request.postDataJSON());

    if (method === 'GET' && path === '/Game') return json(route, activities.filter(activity => activity.active));
    if (method === 'GET' && path === '/Game/state') {
      return json(route, { completions, totalPoints, balance });
    }
    if (method === 'POST' && path === '/Game/toggle') {
      const { activityId, day } = request.postDataJSON() as { activityId: number; day: string };
      const current = completions[activityId] ?? {};
      const done = !current[day];
      completions = { ...completions, [activityId]: { ...current, [day]: done } };
      totalPoints += done ? 1 : -1;
      balance += done ? 1 : -1;
      return json(route, { completed: done, totalPoints, balance });
    }
    if (method === 'POST' && path === '/Game/claim') {
      const { rewardType } = request.postDataJSON() as { rewardType: number };
      balance -= REWARD_COSTS[rewardType] ?? 0;
      return json(route, { balance });
    }
    if (method === 'POST' && path === '/Game/reset') {
      completions = {};
      totalPoints = 0;
      return json(route, {});
    }

    if (method === 'POST' && path === '/Game/reset-balance') {
      balance = 0;
      return json(route, { balance });
    }

    if (method === 'GET' && path === '/Activities') return json(route, activities);
    if (method === 'POST' && path === '/Activities') {
      activities = request.postDataJSON() as SeedActivity[];
      return json(route, activities);
    }

    return json(route, { message: `No e2e mock for ${method} ${path}` }, 404);
  });
}
