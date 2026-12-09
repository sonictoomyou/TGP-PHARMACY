# Academic project documentation

- [Phase 1 scope](phase1/PROJECT_SCOPE.md)
- Phase 2 analysis diagrams are in [phase2](phase2/).
- Phase 3 architecture and design diagrams are in [phase3](phase3/), alongside the [database schema guide](phase3/DATABASE_SCHEMA.md).
- Phase 4 requirements, implementation evidence, and acceptance checklists are in [phase4](phase4/).
- [API integration](api-integration.md), [QA and testing](qa-testing-documentation.md), and [user guide](user-guide.md)

The browser uses the React frontend and same-origin Express API. The academic entry point verifies the signed grant, PostgreSQL target and restricted role, and database attestation before serving requests. The service rejects expired authorization. Academic demonstrations use synthetic records and a separately approved database. Secret configuration and operator artifacts remain in the authorized operator environment.

The optional GitHub workflow runs only when manually dispatched. It runs the frontend build and tests and the focused backend authorization suite using synthetic fixtures.
