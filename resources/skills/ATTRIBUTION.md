# Third-party document skills attribution

The following skill folders are copied from **Anthropic's `anthropics/skills`** repository:

- Source: https://github.com/anthropics/skills
- Paths: `skills/docx`, `skills/pptx`, `skills/xlsx`
- Fetched: 2027-01-01 (`main` branch tarball)
- License: **Apache License 2.0** — the full license text is included verbatim in each
  skill folder as `docx/LICENSE.txt`, `pptx/LICENSE.txt`, and `xlsx/LICENSE.txt`.

| Local path | Upstream path | Notes |
| --- | --- | --- |
| `resources/skills/docx/` | `skills/docx/` | `SKILL.md`, `LICENSE.txt`, `scripts/` (unchanged) |
| `resources/skills/pptx/` | `skills/pptx/` | `SKILL.md`, `LICENSE.txt`, `scripts/` (unchanged) |
| `resources/skills/xlsx/` | `skills/xlsx/` | `SKILL.md`, `LICENSE.txt`, `scripts/` (unchanged) |

The skill files are bundled unmodified. Hwpcolab-agent's registry
(`src/services/documentSkills.ts`) lists each `SKILL.md` path in the
format-agnostic attachment notice (`$HWP_SKILLS_NOTICE_PATH`); the external
agent CLI reads only the `SKILL.md` it needs. The scripts are reference assets
that the skill text may mention.
