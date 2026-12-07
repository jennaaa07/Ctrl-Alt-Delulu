// Fair task distribution. No network, no React: just maths you can run and test.

export const DEFAULT_HOURS = 2;
export const DEFAULT_COMPLEXITY = 3;
const HARD_FROM = 4; // complexity 4 or 5 counts as a "hard" task

export const hoursOf = (task) => (Number(task.estimatedHours) > 0 ? Number(task.estimatedHours) : DEFAULT_HOURS);
export const isHardTask = (task) => (task.complexity ?? DEFAULT_COMPLEXITY) >= HARD_FROM;
export const needsEstimate = (task) => !(Number(task.estimatedHours) > 0) || task.estimateSource === "default";
export const formatHours = (h) => `${Math.round(h * 10) / 10}h`;

const spreadOf = (values) => Math.max(...values) - Math.min(...values);

// Heaviest first. Ties are broken the same way every time, so results are repeatable.
const byHeaviest = (a, b) =>
  hoursOf(b) - hoursOf(a) ||
  (b.complexity ?? DEFAULT_COMPLEXITY) - (a.complexity ?? DEFAULT_COMPLEXITY) ||
  a.title.localeCompare(b.title) ||
  String(a.id).localeCompare(String(b.id));

/**
 * tasks:     [{ id, title, status, assigneeId, estimatedHours, complexity }]
 * memberIds: ids of EVERY accepted member (the owner included)
 * fresh:     true  = "AI Task Distribution": re-deal ALL tasks that have not been started
 *            false = "Rebalance": keep current owners and only move tasks when it is clearly unfair
 *
 * Rules:
 *  - Completed tasks keep their owner and still count toward that person's load.
 *  - Tasks already in progress stay with their owner and count toward the load.
 *  - Only "pending" (Not Started) tasks are ever moved.
 *  - Task COUNTS differ by at most one when possible, then estimated hours are balanced,
 *    and hard tasks are spread out.
 */
export function computeDistribution(tasks, memberIds, { fresh = true } = {}) {
  if (memberIds.length === 0) throw new Error("There are no members to assign tasks to.");

  const members = memberIds.map((id) => ({ id, count: 0, hours: 0, hard: 0, movable: [] }));
  const byId = new Map(members.map((m) => [m.id, m]));
  const assign = new Map(); // taskId -> memberId, for tasks that can move
  const before = new Map(tasks.map((t) => [t.id, t.assigneeId || null]));
  const pool = []; // tasks that still need an owner

  const addLoad = (member, task) => {
    member.count += 1;
    member.hours += hoursOf(task);
    if (isHardTask(task)) member.hard += 1;
  };
  const place = (member, task) => {
    addLoad(member, task);
    member.movable.push(task);
    assign.set(task.id, member.id);
  };

  for (const task of tasks) {
    const owner = byId.get(task.assigneeId); // undefined if unassigned or a former member
    if (task.status === "completed") {
      if (owner) addLoad(owner, task); // keeps its owner
    } else if (task.status === "in_progress") {
      if (owner) addLoad(owner, task); // keeps its owner
      else pool.push(task);
    } else if (!fresh && owner) {
      place(owner, task); // rebalance starts from today's owners
    } else {
      pool.push(task);
    }
  }

  // Deal out the pool: heaviest first, always to someone who has the fewest tasks so far,
  // and among those to the person with the least work (and, for hard tasks, the fewest hard ones).
  pool.sort(byHeaviest);
  for (const task of pool) {
    const fewest = Math.min(...members.map((m) => m.count));
    const eligible = members.filter((m) => m.count === fewest);
    eligible.sort((a, b) => a.hours - b.hours || (isHardTask(task) ? a.hard - b.hard : 0));
    place(eligible[0], task);
  }

  improve(members, assign, { onlyIfSignificant: !fresh });

  const moves = [];
  for (const [taskId, memberId] of assign) {
    if (before.get(taskId) !== memberId) moves.push({ taskId, from: before.get(taskId), to: memberId });
  }

  return {
    assign,
    moves,
    members: members.map(({ id, count, hours, hard }) => ({ id, count, hours, hard })),
  };
}

// Fixes unequal task counts first, then shrinks the gap in hours with moves and swaps.
function improve(members, assign, { onlyIfSignificant }) {
  if (members.length < 2) return;

  const move = (task, from, to) => {
    from.movable.splice(from.movable.indexOf(task), 1);
    to.movable.push(task);
    const hard = isHardTask(task) ? 1 : 0;
    from.count -= 1; from.hours -= hoursOf(task); from.hard -= hard;
    to.count += 1; to.hours += hoursOf(task); to.hard += hard;
    assign.set(task.id, to.id);
  };

  // The spreads we would get if some members' numbers changed by [index, hours, hard, count]
  const simulate = (changes) => {
    const hours = members.map((m) => m.hours);
    const hards = members.map((m) => m.hard);
    const counts = members.map((m) => m.count);
    for (const [i, dh, dhard, dc] of changes) {
      hours[i] += dh; hards[i] += dhard; counts[i] += dc;
    }
    return { hours: spreadOf(hours), hard: spreadOf(hards), counts: spreadOf(counts) };
  };

  for (let round = 0; round < 100; round++) {
    const counts = members.map((m) => m.count);
    const mostTasks = Math.max(...counts);
    const fewestTasks = Math.min(...counts);
    const hoursSpread = spreadOf(members.map((m) => m.hours));
    const hardSpread = spreadOf(members.map((m) => m.hard));
    let best = null;
    const consider = (score, apply) => {
      if (!best || score < best.score - 1e-9) best = { score, apply };
    };

    // 1) Counts: nobody should have 2 or more tasks than someone else
    if (mostTasks - fewestTasks > 1) {
      members.forEach((A, ai) => {
        if (A.count !== mostTasks) return;
        members.forEach((B, bi) => {
          if (B.count !== fewestTasks) return;
          A.movable.forEach((task) => {
            const h = hoursOf(task);
            const hd = isHardTask(task) ? 1 : 0;
            const s = simulate([[ai, -h, -hd, -1], [bi, h, hd, 1]]);
            consider(s.hours + s.hard, () => move(task, A, B));
          });
        });
      });
      if (!best) break;
      best.apply();
      continue;
    }

    // 2) Hours: is the gap worth fixing?
    const mean = members.reduce((sum, m) => sum + m.hours, 0) / members.length;
    if (onlyIfSignificant && hoursSpread <= Math.max(1, 0.2 * mean)) break; // rebalance: leave a fair-enough plan alone
    if (hoursSpread < 0.5) break;

    const ai = members.reduce((best_i, m, i) => (m.hours > members[best_i].hours ? i : best_i), 0);
    const A = members[ai]; // the most loaded member
    members.forEach((B, bi) => {
      if (bi === ai) return;
      for (const t1 of A.movable) {
        const h1 = hoursOf(t1);
        const hd1 = isHardTask(t1) ? 1 : 0;
        // give a task away (counts must stay within one of each other)
        const m = simulate([[ai, -h1, -hd1, -1], [bi, h1, hd1, 1]]);
        if (m.counts <= 1 && m.hard <= Math.max(1, hardSpread) && m.hours < hoursSpread - 0.05) {
          consider(m.hours, () => move(t1, A, B));
        }
        // or swap with a task of theirs (counts stay the same)
        for (const t2 of B.movable) {
          const h2 = hoursOf(t2);
          const hd2 = isHardTask(t2) ? 1 : 0;
          const s = simulate([[ai, -h1 + h2, -hd1 + hd2, 0], [bi, h1 - h2, hd1 - hd2, 0]]);
          if (s.hard <= Math.max(1, hardSpread) && s.hours < hoursSpread - 0.05) {
            consider(s.hours, () => {
              move(t1, A, B);
              move(t2, B, A);
            });
          }
        }
      }
    });
    if (!best) break;
    best.apply();
  }
}