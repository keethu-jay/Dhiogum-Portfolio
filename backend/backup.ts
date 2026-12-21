/** Writes a failed save to the private backup repository when those settings exist. */

export async function writeBackup(path: string, body: string) {
  const repo = process.env.BACKUP_GITHUB_REPO?.trim();
  const token = process.env.BACKUP_GITHUB_TOKEN?.trim();
  if (!repo || !token) return false;

  const url = `https://api.github.com/repos/${repo}/contents/${path}`;
  const current = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
  });
  const existing = current.ok ? ((await current.json()) as { sha?: string }) : null;
  const saved = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: "Keep an unsaved site edit",
      content: Buffer.from(body).toString("base64"),
      sha: existing?.sha,
    }),
  });
  return saved.ok;
}
