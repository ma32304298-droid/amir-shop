# Amir Shop database migration validation

The SQL migration chain is tested in an isolated local Supabase stack by GitHub Actions.

From the storefront workspace:

```bash
npx supabase@2 start -x studio,edge-runtime,logflare,vector,analytics
npx supabase@2 db reset --local
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f e2e/sql/verify-core-security.sql
npx supabase@2 db lint --local --level error
npx supabase@2 stop --no-backup
```

The fresh core migration intentionally seeds only approved game names and payment method names. It does not seed customer data, receiving account destinations, digital inventory secrets, package prices or admin bootstrap tokens.

**Do not apply the fresh-database baseline migration directly to the live Supabase project.** The live project was provisioned outside this migration chain; reconcile its schema/history, take a verified backup and plan a rollback before any production migration.
