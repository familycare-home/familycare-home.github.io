export function GuideScreen() {
  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">FamilyCare guide</h1>
      <section aria-labelledby="guide-add" className="space-y-2 rounded-xl border border-border bg-surface p-4">
        <h2 id="guide-add" className="text-lg font-semibold">Add and review documents</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Choose Add, select the files, and save them for review. The original file is kept encrypted.</li>
          <li>Review the person, date, and document details. Correct guesses before filing.</li>
          <li>Press Confirm to file. Nothing is filed automatically; uncertain files stay in Review Inbox.</li>
          <li>For a new name, create a profile, save it as an existing person's alias, or skip it.</li>
        </ol>
      </section>
      <section aria-labelledby="guide-invite" className="space-y-2 rounded-xl border border-border bg-surface p-4">
        <h2 id="guide-invite" className="text-lg font-semibold">Invite a family member</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Open More, then Invite member. Verify their token has access to the fixed family vault.</li>
          <li>Choose their role and generate the invite. Send the invite link and six-word code through separate channels.</li>
          <li>Viewer access is read-only. Removing a member record does not revoke their GitHub token.</li>
        </ol>
      </section>
      <section aria-labelledby="guide-lost-phone" className="space-y-2 rounded-xl border border-border bg-surface p-4">
        <h2 id="guide-lost-phone" className="text-lg font-semibold">If a phone is lost</h2>
        <p>Revoke that device's fine-grained GitHub token in GitHub token settings. Removing its member record alone does not end repository access. Then invite the replacement device.</p>
        <a className="underline" href="https://github.com/settings/tokens" target="_blank" rel="noreferrer">Open GitHub token settings</a>
      </section>
      <section aria-labelledby="guide-recover" className="space-y-2 rounded-xl border border-border bg-surface p-4">
        <h2 id="guide-recover" className="text-lg font-semibold">Recover on a new device</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>From the locked first screen, choose Recover. Use a fine-grained token that can read the fixed family vault.</li>
          <li>Enter the recovery key and choose a new passphrase. Recovery verifies access and decrypts an existing record before saving.</li>
          <li>Keep the recovery key and passphrase separate from the GitHub token. If you have an invite instead, choose Join with invite.</li>
        </ol>
      </section>
    </article>
  )
}
