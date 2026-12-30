-- 0035: wording only, so every page says the same true thing (12/30 sweep). No prices, codes or ids change. Safe to run twice.
-- 1. Taupe is a Supermatte Lacquer, not acrylic or PET (STRUCTURE|3's own sheets). The Laundry card is the Taupe one.
update public.curated_collections set card = replace(card::text, 'Slab Acrylic Door/Drawer Fronts', 'Slab Supermatte Lacquer Door/Drawer Fronts')::jsonb where slug = 'laundry-is-done';
update public.door_styles set customer_description = 'Soft, warm neutral flat doors in a supermatte lacquer.' where name = 'Umbra' and line_id = 3;
-- 2. The American color is Vert Green, and the brand is always STRUCTURE|3.
update public.curated_collections set card = replace(card::text, 'Verte Green', 'Vert Green')::jsonb where slug = 'american-hutch';
update public.curated_collections set card = replace(card::text, 'Structure|3 Curated', 'STRUCTURE|3 Curated')::jsonb where card::text like '%Structure|3 Curated%';
-- 3. Glencove shows 1/4" of cabinet frame, so its doors don't cover the entire face.
update public.door_styles set customer_description = replace(customer_description, 'cover the entire cabinet face', 'cover nearly all of the cabinet face') where name = 'Glencove';
-- 4. One name for the American line everywhere.
update public.product_lines set name = 'STRUCTURE|3 American Series' where code = 'S3A';
-- 5. Sample chips keep a copy of the names. Rebuild them from the catalog (some still said Mira, Solis and Kitchen & Bath).
update public.sample_chips c set name = 'Sample chip: ' || l.name || ' · ' || d.name || ' · ' || f.name
from public.finishes f join public.door_styles d on d.id = f.door_style_id join public.product_lines l on l.id = d.line_id
where f.id = c.finish_id and l.code in ('S3K', 'S3A') and c.name is distinct from 'Sample chip: ' || l.name || ' · ' || d.name || ' · ' || f.name;
