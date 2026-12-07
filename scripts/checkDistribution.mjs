import { computeDistribution } from "../src/utils/distribution.js";

const make = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `t${i}`, title: `Task ${i}`, status: "pending", assigneeId: null,
    estimatedHours: 1 + (i % 6) * 1.5, complexity: 1 + (i % 5),
  }));

for (const [tasks, members] of [[12, 4], [10, 3], [7, 3], [2, 4], [1, 1]]) {
  const ids = Array.from({ length: members }, (_, i) => `m${i + 1}`);
  const result = computeDistribution(make(tasks), ids, { fresh: true });
  console.log(
    `${tasks} tasks / ${members} members ->`,
    result.members.map((m) => `${m.id}: ${m.count} tasks, ${m.hours}h, ${m.hard} hard`).join(" | ")
  );
}