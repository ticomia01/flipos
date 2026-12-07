/** Postgres em memória (PGlite) com um "auth" falso no formato do Supabase, para testar migrações e RLS sem Docker. */
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";

const AUTH_STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`;

export type TestDb = {
  db: PGlite;
  /** Passa a agir como o usuário (null = anônimo). */
  as(userId: string | null): Promise<void>;
  /** Volta a ser superusuário (ignora RLS). */
  admin(): Promise<void>;
  seedUser(email: string): Promise<string>;
};

export async function makeDb(): Promise<TestDb> {
  const db = new PGlite();
  await db.exec(AUTH_STUB);
  const dir = "supabase/migrations";
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) await db.exec(readFileSync(`${dir}/${f}`, "utf8"));
  const admin = async () => {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  };
  return {
    db,
    admin,
    async as(userId) {
      await admin();
      if (userId == null) await db.exec(`set role anon;`);
      else await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]).then(() => db.exec(`set role authenticated;`));
    },
    async seedUser(email) {
      await admin();
      const r = await db.query<{ id: string }>(`insert into auth.users (email) values ($1) returning id`, [email]);
      return r.rows[0].id;
    },
  };
}
