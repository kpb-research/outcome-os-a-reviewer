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

## Try the browser

Open [index.html](index.html) directly from the extracted folder in a browser with local storage and Web Crypto. Use one tab and fictional information. The browser and Node replay have separate stores.

1. Choose **Uncertain count** and **Check the list**. Lagoon is open. The known subtotal of 95 cannot be released. Enter 53 beside Lagoon and choose **Save count**. Check 148 of 140, then **Review updated comparison**.
2. Save an owner note. Under **Share one count**, choose Marigold and allow the simulated Press lead to correct it. Approve download and leave the file undownloaded.
3. Enter 49 in the contributor panel. The pending change pauses download. Confirm the correction. Look for 133 of 140, seven spare, your note and the end of the earlier permission. **Check retired approval** should reject it.
4. Revoke access, review again and approve the new revision. Reopen the same local file in the same profile. If storage persists, download the editable Word file. The filename includes a short job identifier and revision. The approval covers download only.

### Correct or explore

Type beside the item to see its actions. **Try scenario** previews one change without saving. Changing or discarding the entry clears the preview. **Correct count** saves that item and requires a fresh comparison review. If you enter several owner counts, save each separately. The other entries stay as drafts in this tab. Discard an individual edit to exit without applying it. Unsaved edits pause release and do not survive a reload.

For a source issue such as “approx 53”, edit **Update the source**. Replacing the list uses the source text, which can still contain earlier values. Check any highlighted differences against saved corrections before confirming. A note that cites a changed result may need revision before the next review.

**New job** asks before removing the saved case and its permissions. A one-day limit ends use of the job. Stored data can remain until cleared. If a saved record cannot be verified, the page offers a confirmed reset. Keep any source you need before clearing it. File storage behavior varies by browser, profile and file location.

### Reliable input format

```text
Capacity: 140 prints
Item | Status | Count
Marigold | booked | 64
Lagoon | required | 53
Orchid | confirmed | 31
Iris | delivered | 28
```

Use one current capacity and 1–24 distinct rows. The browser accepts up to 3,000 characters for the list, 1,200 for a note and 140 for a count entry. Longer entries must be shortened before saving. Use one nonnegative whole count of up to nine digits per cell, without leading zeros, arithmetic or conversion. Omit the row unit or match the capacity unit exactly. Use one status per row. Confirmed, committed, required and booked count toward the total. Delivered is excluded.

The reader recognizes three columns in different orders with consistent pipes, tabs, commas or aligned spaces. Single-space rows are more restrictive. Put status between a multiword name and its count or use explicit cells. A blank or unresolved value needs clarification. Other malformed rows may require a source amendment. Replacing the list supersedes earlier field corrections and permissions. An incompatible historical record may remain inaccessible. No migration is provided.

## Evidence and limits

The public browser revision addresses a case where a long paste could drop the final digit of a count. To check the boundary, paste a list just over 3,000 characters with the last row ending in 90. Both initial entry and source replacement should preserve the input for repair and refuse to save it. Repeat with a shorter equivalent list. Compare the resulting count and total with the original.

Local browser checks used automated, sandboxed desktop Chrome, including small viewports and a persistent test profile. They cover corrections, approval retirement, restart and the actual DOCX download. These checks do not establish support in other browsers, on physical mobile devices, in desktop Word or with human reviewers.


Earlier failures RX03, RX05, RX06, RX07 and RX08 remain outside this browser check. RX10 failed on ambiguous evidence. RX11 failed when unsupported loose quantities reached release. Both findings stand. In the writer’s paired matrix, 44 malformed variants reached approval and staging on the predecessor. The successor held all 1,620 malformed variants and retained 120 valid controls. These were related combinations.

RX12 independently reported **PASS_SCOPED** on the successor. Its 914 variants of one scenario comprised 157 valid and 757 incomplete cases. This was a separate challenge with no RX11 rate comparison. The completed automated journey used 21 owner and 2 contributor work actions, plus 12 sign-in and 6 navigation actions. Pasting a reformatted list and saving added two owner actions in the formatting exercise. Preparing the reformatted text was not timed. Those measurements belong to the earlier application review, not this adaptation.

The local roles share one trusted runtime. This exercise provides no real authentication, concurrent service, sending, native collaboration, live model or human acceptance. The list can omit real work and still balance. Scheduling, staffing and professional judgment remain outside the check.

## Source and verification

[Kernel](kernel.js) includes the original capacity inventory, field validation, comparison, review, correction, revision, assignment, Word and release code. The three reader declarations were adapted for classic scripts. The capacity module and its original browser controls remain intact in the kernel. The public adapter places those controls beside the saved items, manages local drafts, warns about superseded corrections and checks input lengths before submitting the existing commands. Marked adapter sections join the selected branches, narrow the host to personal Word jobs and provide storage, simulated roles, initialization and command routing. Some original validation messages are Indonesian.

[Source map](SOURCES.json) records the frozen commit and tree, original file SHA-256 values and inclusive line ranges with individual digests. Unmapped lines are new, including boundary comments. [Browser adapter](review.js), [layout](style.css), HTML, [Node replay](replay.cjs), fictional inputs and documentation are new. Unselected application code, private records, original tests, branding, infrastructure and history are excluded.

Check the [manifest](SHA256SUMS) with `shasum -a 256 -c SHA256SUMS` or `sha256sum -c SHA256SUMS`. The manifest excludes itself.

The [reproducibility workflow](.github/workflows/reproducibility.yml) is defined for clean checkouts. With Node.js 24 and Python 3, run `python3 tests/reproducibility.py` locally for the same dependency-free receiver check: mapped kernel bytes, default/exact-fit/over-capacity arithmetic, denial controls, approved DOCX integrity and fresh-process reopen, and refusal of a tampered approval. These checks exercise the synthetic Node replay, not a live service or browser. A workflow definition does not itself prove a successful hosted run.
