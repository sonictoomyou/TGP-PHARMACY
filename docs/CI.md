# Academic validation

The workflow is manually dispatched. It uses Node 24 and lockfile installs, builds the frontend before the backend HTTP checks, and runs frontend tests plus the focused academic authorization, preflight, renewal, and scheduler tests. Database URLs are empty and integration flags are off. The workflow has read-only repository permissions and performs no deployment.
