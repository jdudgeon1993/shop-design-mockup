-- 0034: the Bone sample chip keeps its own copy of the door style name, so it follows 0033. Run on live 12/30 together with 0033.
update public.sample_chips set name = replace(name, 'Aspen Matte Acrylic', 'Aspen Supermatte Lacquer') where sku = 'SC-S3K-BN' and name like '%Aspen Matte Acrylic%';
