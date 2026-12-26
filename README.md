# Outcome OS A · Can the print run fit?

A print studio has room for 140 prints. One job has two possible counts. Which number should the team use, who can correct it, and what happens to an approved file when the number changes?

This offline reviewer edition runs selected application code against a fictional list. It keeps the calculation, the planner’s note and download permission on one versioned work record. **It checks the stated quantities. The planner still owns the list, its meaning and the commitment.**

## Start with the verified command

Extract all files together. In a writable directory with Node.js 24, run the following command. No packages, service, login, provider or network connection are needed.

```sh
node replay.cjs
```

Open **handoff.docx** in the printed `capacity-…` folder. The editable handoff should show 133 of 140 prints, seven spare and the instruction to keep the proof sheet with the drying rack. The adjacent **state.json** contains synthetic source history, the contributor receipt and the approval. Each run writes to a new folder. IDs, times and file hashes vary.

Try `node replay.cjs 56` for an exact fit or `node replay.cjs 61` for five over. The argument changes the Marigold count. Choose 1–99 except its original 64.

| Step | What the replay checks |
| --- | --- |
| Complete list | Marigold 64 + Lagoon 53 + Orchid 31 = 148. Iris has already been delivered and consumes no capacity. |
| Unsupported field | Replacing 53 with “approx 53” leaves only a known subtotal of 95. Review, approval and deleting the unresolved job fail. Correcting that cell in a new list version restores 148. |
| Separate uncertain list | “53 or 59” leaves Lagoon open. An owner correction to 53 preserves the other rows. The owner reviews the list, saves a note, assigns only Marigold and approves download. |
| Contributor correction | A single correction from 64 to 49 changes the result to 133. The owner’s note survives. The earlier review, staged file and permission are retired. |
| Release | Revoke the assignment, review again and reapprove. The old permission still fails with current revision details. A fresh Node process loads the saved state, verifies it and exports the first DOCX. Its digest must match both staging and approval. |

Each run asserts 12 denied operations with unchanged saved state, including wrong-item, stale and spent-grant requests. The 403 and 409 values are local exceptions. Assertion failures produce a nonzero exit.

## Change the whole list

Open [index.html](index.html) from the extracted folder in a modern browser with local storage and Web Crypto available. The browser interface is optional. Its command wiring and generated markup were exercised with simulated elements. Browser navigation, storage persistence and download behavior remain unverified for this edition.

1. Choose **Uncertain count** and **Check the list**. Enter 53 for Lagoon and save. Choose **Review updated comparison**. Alternatively, change a count to “approx 53” and correct it in **Update the source**.
2. Save an owner note. Under **Share one count**, choose Marigold and allow the press lead to correct it. Approve download without downloading.
3. In the simulated contributor panel, confirm 49. Check the retired approval. Revoke access, review the updated comparison and approve again.
4. Reopen the same page in the same browser profile and download Word if storage persists. **New job** clears the saved example. Use one tab and fictional data only. A day-long validity limit does not erase stored data.

### Reliable input format

```text
Capacity: 140 prints
Item | Status | Count
Marigold | booked | 64
Lagoon | required | 53
Orchid | confirmed | 31
Iris | delivered | 28
```

Use one current capacity and 1–24 distinct rows. Use one nonnegative whole count of up to nine digits per cell, without leading zeros, arithmetic or conversion. Omit the row unit or match the capacity unit exactly. Use one status per row. Confirmed, committed, required and booked count toward the total. Delivered is excluded.

The reader recognizes three columns in different orders with consistent pipes, tabs, commas or aligned spaces. Single-space rows are more restrictive. Put status between a multiword name and its count or use explicit cells. A blank or unresolved value needs clarification. Other malformed rows may require a source amendment. Replacing the list supersedes earlier field corrections and permissions. An incompatible historical record may remain inaccessible. No migration is provided.

## Evidence and limits

RX10 failed on ambiguous evidence. RX11 failed when unsupported loose quantities reached release. Both findings stand. In the writer’s paired matrix, 44 malformed variants reached approval and staging on the predecessor. The successor held all 1,620 malformed variants and retained 120 valid controls. These were related combinations.

RX12 independently reported **PASS_SCOPED** on the successor. Its 914 variants of one scenario comprised 157 valid and 757 incomplete cases. This was a separate challenge with no RX11 rate comparison. The completed automated journey used 21 owner and 2 contributor work actions, plus 12 sign-in and 6 navigation actions. Pasting a reformatted list and saving added two owner actions in the formatting exercise. Preparing the reformatted text was not timed. Those measurements belong to the earlier application review, not this adaptation.

The local roles share one trusted runtime. This exercise provides no real authentication, concurrent service, sending, native collaboration, live model or human acceptance. The list can omit real work and still balance. Scheduling, staffing and professional judgment remain outside the check.

## Source and verification

[Kernel](kernel.js) includes the original capacity inventory, field validation, comparison, review, correction, revision, assignment, Word and release code. The three reader declarations were adapted for classic scripts. The capacity module and its browser controls are copied in full. Marked adapter sections join the selected branches, narrow the host to personal Word jobs and provide storage, simulated roles, initialization and command routing. Some original validation messages are Indonesian.

[Source map](SOURCES.json) records the frozen commit and tree, original file SHA-256 values and inclusive line ranges with individual digests. Unmapped lines are new, including boundary comments. [Browser adapter](review.js), [layout](style.css), HTML, [Node replay](replay.cjs), fictional inputs and documentation are new. Unselected application code, private records, original tests, branding, infrastructure and history are excluded.

Check the [manifest](SHA256SUMS) with `shasum -a 256 -c SHA256SUMS` or `sha256sum -c SHA256SUMS`. The manifest excludes itself.
