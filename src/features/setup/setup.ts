export class SetupError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function testConnection(
  owner: string,
  repo: string,
  token: string,
  doFetch: typeof fetch = (...args) => fetch(...args),
): Promise<void> {
  const response = await doFetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  })
  if (response.status === 401) throw new SetupError(401, 'Token expired or invalid.')
  if (response.status === 404) throw new SetupError(404, 'Repository not found or token lacks access.')
  if (!response.ok) throw new SetupError(response.status, 'Could not test the connection.')
  const data = await response.json() as { private?: boolean }
  if (data.private !== true) throw new SetupError(403, 'The data repository must be private.')
}
