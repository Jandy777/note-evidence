const categories = {
  Project: /\b(project|milestone|roadmap|launch)\b/i,
  Research: /\b(research|experiment|measure|evidence|compare)\b/i,
  Journal: /\b(today i|felt|reflection|grateful)\b/i,
  Decision: /\b(decided|decision|chose|agreed)\b/i,
  Idea: /\b(idea|what if|could we|brainstorm)\b/i,
};
const stop = new Set(
  "about after again also been before between could deadline finish from have here into just like need next note project should some that their them then there these they this those through tomorrow today very want were what when where which will with would".split(
    " ",
  ),
);
export function classify(source, created) {
  const matching = Object.entries(categories)
    .filter(([, rx]) => rx.test(source))
    .map(([label]) => label);
  const tags = [
    ...new Set(
      (source.toLowerCase().match(/[\p{L}]{4,}/gu) || [])
        .filter((word) => !stop.has(word))
        .map((word) => word.slice(0, 36)),
    ),
  ].slice(0, 14);
  let project = null;
  // A project label belongs to its own line. Avoid a cross-line
  // whitespace pattern, which can repeatedly scan the same blank lines.
  for (const line of source.split(/\r?\n/u)) {
    const value = line.match(/^[^\S\r\n]*Project:[^\S\r\n]*([^\r\n]{1,80})/i)?.[1].trim();
    if (value) {
      project = value;
      break;
    }
  }
  const commitments = [];
  for (const line of source.split(/\n|(?<=[.!?])\s+/u)) {
    const match = line
      .trim()
      .match(
        /^(?:I (?:will|need to|must|promised to)|(?:Action|TODO):)\s*(.{1,240})$/i,
      );
    if (!match) continue;
    const dueText = match[1].match(/\b(?:by|due)\s+(.+?)[.!?]?$/i)?.[1] || null;
    let due = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dueText || "")) {
      const date = new Date(dueText);
      if (!Number.isNaN(+date) && date.toISOString().slice(0, 10) === dueText)
        due = dueText;
    }
    commitments.push({
      action: match[1].split(/\s+(?:by|due)\s+/i)[0],
      due,
      dueText,
      evidence: line.trim(),
      reference: created.slice(0, 10),
    });
    if (commitments.length === 8) break;
  }
  return {
    category: matching[0] || "Unclassified",
    tags,
    project,
    commitments,
    review:
      matching.length !== 1 || commitments.some((c) => c.dueText && !c.due),
    suppressed: false,
  };
}

export function relationship(left, right) {
  if (!left || !right || left.suppressed || right.suppressed) return null;
  if (
    left.project &&
    right.project &&
    left.project.toLowerCase() === right.project.toLowerCase()
  )
    return "Both notes belong to " + left.project + ".";
  const overlap = left.tags.filter((tag) => right.tags.includes(tag));
  return overlap.length >= 2
    ? "Both notes discuss " + overlap.slice(0, 3).join(", ") + "."
    : null;
}

export function refine(base, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { category, tags, project, review } = value;
  if (
    typeof category !== "string" ||
    !category.trim() ||
    category.length > 60 ||
    !Array.isArray(tags) ||
    tags.length > 14 ||
    tags.some((t) => typeof t !== "string" || !t.trim() || t.length > 36) ||
    !(
      project === null ||
      (typeof project === "string" && project.length <= 80)
    ) ||
    typeof review !== "boolean"
  )
    return null;
  return {
    ...base,
    category: category.trim(),
    tags: [...new Set(tags.map((t) => t.trim().toLowerCase()))],
    project: project?.trim() || null,
    suppressed: false,
    review: review || base.commitments.some((c) => c.dueText && !c.due),
  };
}

export async function refineWithContext(base, value, item, findTarget) {
  const result = refine(base, value);
  if (!result) return null;
  const { rationale, links } = value;
  if (rationale !== undefined) {
    if (
      typeof rationale !== "string" ||
      !rationale.trim() ||
      rationale.length > 600
    )
      return null;
    result.rationale = rationale.trim();
  }
  if (links === undefined) return result;
  if (!Array.isArray(links) || links.length > 8) return null;
  const seen = new Set();
  const validated = [];
  const quote = (value) =>
    typeof value === "string" &&
    value.trim().length >= 8 &&
    value.length <= 300;
  for (const link of links) {
    if (!link || typeof link !== "object") return null;
    const { target, explanation, sourceEvidence, targetEvidence } = link;
    if (
      typeof target !== "string" ||
      target === item.id ||
      seen.has(target) ||
      typeof explanation !== "string" ||
      explanation.trim().length < 12 ||
      explanation.length > 600 ||
      !quote(sourceEvidence) ||
      !quote(targetEvidence) ||
      !item.source.includes(sourceEvidence)
    )
      return null;
    const other = await findTarget(target);
    if (!other?.source.includes(targetEvidence)) return null;
    seen.add(target);
    validated.push({
      target,
      explanation: explanation.trim(),
      sourceEvidence,
      targetEvidence,
    });
  }
  return { ...result, links: validated };
}
