-- Bind the only ABS admin role to the existing founder account email.
CREATE TABLE IF NOT EXISTS private.admin_allowlist (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton = true),
  email text NOT NULL UNIQUE,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.admin_allowlist FROM PUBLIC, anon, authenticated;

INSERT INTO private.admin_allowlist(singleton,email)
SELECT true, lower(u.email)
FROM auth.users u JOIN public.profiles p ON p.id=u.id
WHERE p.role='admin' AND u.email IS NOT NULL
ORDER BY p.created_at LIMIT 1
ON CONFLICT (singleton) DO NOTHING;

CREATE OR REPLACE FUNCTION private.is_abs_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    JOIN auth.users u ON u.id=p.id
    JOIN private.admin_allowlist a ON lower(a.email)=lower(u.email)
    WHERE p.id=(SELECT auth.uid()) AND p.role='admin'
  );
$function$;
