# Security Policy

## Supported Versions

Security fixes are provided for the latest published release of
`interactive-video-studio` and the current `main` branch. Older releases may
receive fixes when maintainers determine that an issue is severe or otherwise
appropriate for backporting.

| Version                      | Supported                           |
| :--------------------------- | :---------------------------------- |
| Latest published release     | Yes                                 |
| `main` branch                | Yes                                 |
| Older releases               | No, except by maintainer discretion |

## Reporting a Vulnerability

Please report suspected vulnerabilities privately through GitHub:

1. Open the [security advisory form](https://github.com/interactive-video-labs/interactive-video-studio/security/advisories/new).
2. Describe the affected component and version, reproduction steps, potential
   impact, and any proof of concept or suggested remediation.
3. Do not include credentials, personal data, signed media URLs, or live
   service data in a public issue or report.

If the vulnerability is in `@interactive-video-labs/core` rather than the
studio application, report it through the
[core security advisory form](https://github.com/interactive-video-labs/interactive-video-core/security/advisories/new).
If private vulnerability reporting is unavailable, open a minimal GitHub issue
without sensitive details and note that you need a private channel. Do not
publish a full proof of concept or exploit before maintainers coordinate a
disclosure.

Reports are reviewed as time permits. We will acknowledge credible reports,
confirm whether the issue is accepted, and work with the reporter on an
appropriate fix and disclosure timeline. Timelines may vary based on severity,
reproducer quality, and maintainer availability.

Please allow maintainers to investigate and release a fix before public
disclosure. We will credit reporters who want to be acknowledged, unless they
prefer to remain anonymous.

## Security Considerations

Interactive Video Studio is a browser-based authoring and preview application
built on `@interactive-video-labs/core` concepts and optional backend sync
integrations. Deployments and operators remain responsible for securing their
media sources, APIs, authentication, WebSocket services, and storage.

- Validate and authorize every remote API or WebSocket request on the server,
  including project load/save and preview session endpoints.
- Use HTTPS and short-lived, scoped credentials or signed URLs for media and
  API access.
- Never expose privileged API keys, bearer tokens, or secrets in browser code,
  URLs, or committed configuration.
- Treat imported JSON bundles, project configs, cues, subtitles, analytics, and
  live-sync payloads as untrusted input and validate them before use.
- Be aware that browser storage (such as `localStorage` or session state) is
  readable or modifiable by scripts running in the same origin.
- Use server-side enforcement for protected media and premium content. Optional
  player or preview protections are deterrents only; they do not prevent screen
  recording or media extraction.

## Out of Scope

The following reports are not considered vulnerabilities by themselves unless
they demonstrate a security impact in this project:

- Attacks that require physical access to an unlocked end-user device.
- Information exposed through browser developer tools or browser storage.
- Screenshots, screen recording, or content extraction that bypasses
  client-side deterrents only.
- Vulnerabilities only in third-party dependencies, without a demonstrated
  impact in this repository.
- Denial-of-service findings that require access to local development tooling
  or rely on unrealistic resource assumptions.

## Safe Testing

Do not test vulnerabilities against systems or accounts you do not own or have
explicit permission to test. Minimize test data, avoid modifying production
content, and stop testing if it could affect availability or privacy.