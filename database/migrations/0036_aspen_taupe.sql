-- 0036: Taupe joins Bone under Aspen Supermatte Lacquer (Corbin, 12/30: add Taupe to the first launch). Run before the page goes live.
-- Same price code, so no price changes. Umbra has no colors left, so it's switched off, not deleted. Safe to run twice.
-- To undo: set finish 31 back to the S3-UMBRA style and '#cfc2ae', switch S3-UMBRA back on, and set the tagline and description back to
-- 'Flat slab · Matte white' and 'A smooth, flat slab door in a soft matte white.'
begin;
do $$
begin
  if (select count(distinct price_code) from public.door_styles where code in ('S3-UMBRA', 'S3-ASPEN-MA')) <> 1 then
    raise exception 'Umbra and Aspen Supermatte Lacquer are priced differently. Nothing was changed.';
  end if;
end $$;
-- naming "name" in the update makes the sample chip pick up the new style name
update public.finishes set door_style_id = (select id from public.door_styles where code = 'S3-ASPEN-MA'), swatch_hex = '#dbd1c2', name = name
 where id = 31 and name = 'Taupe';
update public.door_styles set tagline = 'Flat slab · Matte neutrals', customer_description = 'A smooth, flat slab door in a soft supermatte lacquer.' where code = 'S3-ASPEN-MA';
update public.door_styles set is_active = false where code = 'S3-UMBRA';
do $$
begin
  if (select count(*) from public.finishes f join public.door_styles d on d.id = f.door_style_id where d.code = 'S3-ASPEN-MA' and f.is_active) <> 2
     or exists (select 1 from public.finishes f join public.door_styles d on d.id = f.door_style_id where d.code = 'S3-UMBRA') then
    raise exception 'Taupe did not move as expected. Nothing was changed.';
  end if;
end $$;
commit;
