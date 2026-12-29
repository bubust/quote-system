-- 估價程式：資料表開啟 RLS，只有登入的使用者能讀寫（2026-12 Supabase 安全檢查 rls_disabled_in_public）
-- 在 Supabase Dashboard > SQL Editor 整段執行。可重跑。
-- 執行前先：1) Authentication > Users 建好自己的帳號  2) Authentication 設定裡關掉「Allow new users to sign up」
--          3) 新版網站（有登入畫面）已部署完成

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['construction_items','quotes','quote_items','transport_settings','company_settings'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Public access ' || t, t);   -- 舊的全開放規則
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Signed-in access ' || t, t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
                   'Signed-in access ' || t, t);
  END LOOP;
END $$;

-- 確認：五張表 rls_on 都是 true、每張只有一條 Signed-in access 規則
SELECT c.relname AS table_name, c.relrowsecurity AS rls_on,
       (SELECT string_agg(p.policyname || ' → ' || array_to_string(p.roles, ','), '; ')
          FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS policies
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY 1;
