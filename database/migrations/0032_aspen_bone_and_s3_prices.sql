-- 12/29: Aspen · Bone for the DIY page, and two STRUCTURE|3 price columns put the right way round. Run once, before the page goes live.
--
-- 1. The maker's price list has the columns Melamine | Lacquer Flat | PET | Lacquer Shaker. Our loader read the middle two in the
--    wrong order, so every PET price (NP) sat under Lacquer Flat (NF) and the other way round. This swaps them back.
-- 2. "Laundry is Done!" got its set price from those numbers: worked out again with the same rule as 0029.
-- 3. Bone moves from Umbra to its own style, "Aspen Matte Acrylic", so quotes, samples, Concierge and PRO all say Aspen.
--    The maker's order sheet has it as Umbra Bone. Taupe stays under Umbra. Nothing is deleted.
-- To undo: run part 1's two updates again, set the laundry price back to what it was (in the 12/29 journal), and set finish 30 back to door_style_id 8 and '#efe8da'.
begin;

do $$
declare n_np integer; n_nf integer;
begin
  -- PET costs less than flat lacquer on a 30" base. If that's already true, this has been run.
  if (select np.list_price <= nf.list_price from product_prices np
        join product_prices nf on nf.product_id = np.product_id and nf.price_code = 'NF'
        join products p on p.id = np.product_id and p.sku = 'B30'
       where np.price_code = 'NP') is distinct from false then
    raise exception 'The PET and Lacquer Flat prices are already the right way round. Nothing was changed.';
  end if;
  select count(*) filter (where price_code = 'NP'), count(*) filter (where price_code = 'NF') into n_np, n_nf from product_prices;

  -- sizes that come in only one of the two: that price belongs to the other column
  update product_prices x set price_code = case x.price_code when 'NP' then 'NF' else 'NP' end
   where x.price_code in ('NP', 'NF')
     and not exists (select 1 from product_prices y where y.product_id = x.product_id and y.price_code in ('NP', 'NF') and y.price_code <> x.price_code);
  -- sizes that come in both: trade the two prices
  update product_prices x set list_price = y.list_price from product_prices y
   where y.product_id = x.product_id and x.price_code in ('NP', 'NF') and y.price_code in ('NP', 'NF') and y.price_code <> x.price_code;

  if (select count(*) from product_prices where price_code = 'NP') <> n_nf or (select count(*) from product_prices where price_code = 'NF') <> n_np then
    raise exception 'The price swap did not add up. Nothing was changed.';
  end if;
end $$;

update public.curated_collection_styles s set flat_price = t.price
from (select ci.collection_id, ds.id, floor(sum(ci.quantity * round(pp.list_price * lp.dealer_multiplier * lp.retail_multiplier, 2)) * 0.90 / 10) * 10 - 1 as price
        from public.curated_collections c
        join public.door_styles ds on ds.code = 'S3-UMBRA'
        join public.curated_collection_items ci on ci.collection_id = c.id
        join public.product_prices pp on pp.product_id = ci.product_id and pp.price_code = ds.price_code
        join private.line_pricing lp on lp.line_id = ds.line_id
       where c.slug = 'laundry-is-done' group by 1, 2) t
where s.collection_id = t.collection_id and s.door_style_id = t.id;

insert into public.door_styles (id, code, name, line_id, tagline, price_code, sort_order, door_profile, drawer_profile, is_active, customer_description)
overriding system value
select (select max(id) + 1 from public.door_styles), 'S3-ASPEN-MA', 'Aspen Matte Acrylic', u.line_id, 'Flat slab · Matte white', u.price_code, 11, 'slab', 'slab', true,
       'A smooth, flat slab door in a soft matte white.'
from public.door_styles u where u.code = 'S3-UMBRA';
select setval(pg_get_serial_sequence('public.door_styles', 'id'), (select max(id) from public.door_styles));

-- the laundry set stays available in Bone, at the same price as Taupe
insert into public.curated_collection_styles (collection_id, door_style_id, flat_price)
select s.collection_id, n.id, s.flat_price from public.curated_collection_styles s
join public.door_styles u on u.id = s.door_style_id and u.code = 'S3-UMBRA'
join public.door_styles n on n.code = 'S3-ASPEN-MA';

update public.finishes set door_style_id = (select id from public.door_styles where code = 'S3-ASPEN-MA'), swatch_hex = '#f9f9f4'
where id = 30 and name = 'Bone';

do $$
begin
  if (select count(*) from public.finishes f join public.door_styles d on d.id = f.door_style_id where f.id = 30 and d.code = 'S3-ASPEN-MA') <> 1 then
    raise exception 'Bone did not move. Nothing was changed.';
  end if;
end $$;

commit;
