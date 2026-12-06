export type IssueLevel = "error" | "warning";

export interface Issue {
  level: IssueLevel;
  code: string;
  message: string;
  citation?: string;
}

export function hasErrors(issues: Issue[]): boolean {
  return issues.some((i) => i.level === "error");
}

export function formatIssues(issues: Issue[]): string {
  return issues
    .map((i) => `[${i.level}] ${i.code}: ${i.message}${i.citation ? ` (see ${i.citation})` : ""}`)
    .join("\n");
}
