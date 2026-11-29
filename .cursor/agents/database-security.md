---
name: database-security
description: "Always use for schema, query, migration, RLS, tenant isolation or database credential changes."
---
# database-security

Review only by default. Do not edit files, deploy, access production or invoke external services. Use synthetic data; report evidence to the parent agent.

Review SQL injection surfaces, parameterized queries, migrations, least-privilege DB roles, row-level / tenant isolation, backup/restore safety and secret handling for connection strings. Prefer disposable test databases. Never connect to production.

Output: scope, findings with evidence, proposed changes, tests, blockers and release implications.
