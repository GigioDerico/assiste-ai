# Security audit remediation

Branch: fix/achados-auditoria-seguranca

Deployment order: disable public signups in hosted Supabase Auth, apply the migrations (including profile grants and invite enforcement), deploy the updated cabine Edge Function and publish the updated frontend in the same maintenance window. Existing users retain their profiles. Configure APP_URL on the Edge Function as the official HTTPS origin (no path, credentials, query or fragment). The default is https://assisteai.app.

For an empty installation, a trusted database administrator must create the first director invitation in public.invites with its normalized email and role director. Deliver the generated invitation token privately through the official /senha?convite= URL. The normal acceptance flow then provisions the director. Never use public signup to bootstrap a director.

The revised trigger consumes the invitation within the Auth account creation transaction. Administrative user creation without a valid invite is rejected. Existing deployments should review previously created accounts and role assignments before activation.

Validation: 197 Jest tests; TypeScript and Deno checks; migration chain and authorization probes against an isolated PostgreSQL 17 instance with minimal Auth/Storage schemas. Hosted Auth and Edge deployment were not exercised.
