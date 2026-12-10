-- 啟用 10 張 RLS 未啟用的表 + 補上對應 policies
-- 安全注意：這些表原本無 RLS，任何人持 anon key 可直接讀寫

-- 1. categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='categories' AND policyname='categories_authenticated_select') THEN
    CREATE POLICY categories_authenticated_select ON public.categories FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='categories' AND policyname='categories_admin_all') THEN
    CREATE POLICY categories_admin_all ON public.categories FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 2. specification_definitions
ALTER TABLE public.specification_definitions ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='specification_definitions' AND policyname='specification_definitions_authenticated_select') THEN
    CREATE POLICY specification_definitions_authenticated_select ON public.specification_definitions FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='specification_definitions' AND policyname='specification_definitions_admin_all') THEN
    CREATE POLICY specification_definitions_admin_all ON public.specification_definitions FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 3. category_spec_links
ALTER TABLE public.category_spec_links ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='category_spec_links' AND policyname='category_spec_links_authenticated_select') THEN
    CREATE POLICY category_spec_links_authenticated_select ON public.category_spec_links FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='category_spec_links' AND policyname='category_spec_links_admin_all') THEN
    CREATE POLICY category_spec_links_admin_all ON public.category_spec_links FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 4. category_hierarchy
ALTER TABLE public.category_hierarchy ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='category_hierarchy' AND policyname='category_hierarchy_authenticated_select') THEN
    CREATE POLICY category_hierarchy_authenticated_select ON public.category_hierarchy FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='category_hierarchy' AND policyname='category_hierarchy_admin_all') THEN
    CREATE POLICY category_hierarchy_admin_all ON public.category_hierarchy FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 5. product_category_links
ALTER TABLE public.product_category_links ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='product_category_links' AND policyname='product_category_links_authenticated_select') THEN
    CREATE POLICY product_category_links_authenticated_select ON public.product_category_links FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='product_category_links' AND policyname='product_category_links_admin_all') THEN
    CREATE POLICY product_category_links_admin_all ON public.product_category_links FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 6. data_change_logs
ALTER TABLE public.data_change_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='data_change_logs' AND policyname='data_change_logs_authenticated_select') THEN
    CREATE POLICY data_change_logs_authenticated_select ON public.data_change_logs FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='data_change_logs' AND policyname='data_change_logs_admin_all') THEN
    CREATE POLICY data_change_logs_admin_all ON public.data_change_logs FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 7. data_snapshots
ALTER TABLE public.data_snapshots ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='data_snapshots' AND policyname='data_snapshots_authenticated_select') THEN
    CREATE POLICY data_snapshots_authenticated_select ON public.data_snapshots FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='data_snapshots' AND policyname='data_snapshots_admin_all') THEN
    CREATE POLICY data_snapshots_admin_all ON public.data_snapshots FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 8. storefront_items
ALTER TABLE public.storefront_items ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='storefront_items' AND policyname='storefront_items_authenticated_select') THEN
    CREATE POLICY storefront_items_authenticated_select ON public.storefront_items FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='storefront_items' AND policyname='storefront_items_admin_all') THEN
    CREATE POLICY storefront_items_admin_all ON public.storefront_items FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 9. table_templates
ALTER TABLE public.table_templates ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='table_templates' AND policyname='table_templates_authenticated_select') THEN
    CREATE POLICY table_templates_authenticated_select ON public.table_templates FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='table_templates' AND policyname='table_templates_admin_all') THEN
    CREATE POLICY table_templates_admin_all ON public.table_templates FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;

-- 10. table_template_variants
ALTER TABLE public.table_template_variants ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='table_template_variants' AND policyname='table_template_variants_authenticated_select') THEN
    CREATE POLICY table_template_variants_authenticated_select ON public.table_template_variants FOR SELECT TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='table_template_variants' AND policyname='table_template_variants_admin_all') THEN
    CREATE POLICY table_template_variants_admin_all ON public.table_template_variants FOR ALL TO authenticated USING (has_role(auth.uid(),'admin'::public.system_role));
  END IF;
END $$;