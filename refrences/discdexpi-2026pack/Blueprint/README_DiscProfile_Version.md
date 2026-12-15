# Blueprint files and DiscProfile version

This folder holds two blueprint test sets, each produced against a different
DiscProfile release:

| Test set | Folder | DiscProfile version | Profile files |
|---|---|---|---|
| TestSet 14 | `DISC_EXAMPLE-14/` | **0.6.3** | `Profile/0.6.3xml.zip` |
| TestSet 17 | `DISC_EXAMPLE-17/` | **0.6.7** | `Profile/xml/DiscProfile.xml` (also `Profile/DISC Profile 0.6.7.xml.zip`) |

Validate each test set against the profile version it was made with.

## TestSet 14 (`DISC_EXAMPLE-14`) – DiscProfile 0.6.3

The files in `DISC_EXAMPLE-14/*.xml` and the matching `*.svg` / PDF renderings
were produced against **DiscProfile 0.6.3** (`Profile/xml0.6.3/DiscProfile.xml`).

### Known incompatibility with DiscProfile 0.6.4 and later

In DiscProfile 0.6.4 the mapping of symbol **ND0035** was changed to
**ProcessInstrumentationFunction**. TestSet 14 still carries the 0.6.3 mapping
for ND0035 (in `DISC_EXAMPLE-14-12.xml` and `DISC_EXAMPLE-14-13.xml`), so
validating it against 0.6.4 or later will fail with a validation error on the
ND0035 element.

This is expected. The files are not wrong for the profile they were made with;
they simply predate the 0.6.4 mapping change (see
`DiscProfile_Changes_0.6.3_to_0.6.4.md` in the repo root).

### Use as a test case

This mismatch is a useful test of how the profile extension mechanism works:

- Validate against 0.6.3 → the files pass.
- Validate against 0.6.4 or later → ND0035 is reported as invalid.

Use it to confirm that a validator picks up the profile version actually in use and
that a mapping change in the profile is reflected as a validation error in existing
files, rather than being silently accepted.

## TestSet 17 (`DISC_EXAMPLE-17`) – DiscProfile 0.6.7

TestSet 17 is the updated blueprint set, brought in line with **DiscProfile 0.6.7**
(`Profile/xml/DiscProfile.xml`). The XML files reference the 0.6.7 models
directly:

- DiscProfile import: `http://www.to.define/DiscProfile/0.6.7`
- Profile import: `http://www.dexpi.org/specification/Temp/Profile/0.6.7`

Contents:

- `DISC_EXAMPLE-17-01` … `DISC_EXAMPLE-17-14` (`.xml` + `.svg`), plus
  `DISC_EXAMPLE-17_NOA2` and `DISC_EXAMPLE-17_NOA3`. Sheet 14 is new compared with
  TestSet 14 (which ends at sheet 13).
- `*.IDs.txt` – one per sheet (from sheet 02 onwards), listing the
  PersistentIdentifiers that are **new**, **removed** or **changed** on that sheet
  compared with the previous revision, and, for NOA2/NOA3, the identifiers that are
  **identical** to or **different** from those in C01_NOA1. Use these as the
  expected results when testing persistent-ID tracking across revisions.

Relative to TestSet 14:

- ND0035 is now mapped to **ProcessInstrumentationFunction** (sheets 12–14), so the
  0.6.3 → 0.6.4 incompatibility above no longer applies.
- The files use the 0.6.7 model and Profile URIs. Tooling that matches on the exact
  model or Profile import URI must accept 0.6.7.

For the full list of profile changes up to 0.6.7, see in the repo root:
`DiscProfile_Changes_0.6.3_to_0.6.4.md`, `DiscProfile_Changes_0.6.4_to_0.6.6.md`
and `DiscProfile_Changes_0.6.6_to_0.6.7.md`.

### Expected validation results

- TestSet 17 against 0.6.7 → the files should pass.
- TestSet 17 against 0.6.3 → expected to fail (different model URIs and the newer
  ND0035 mapping).
