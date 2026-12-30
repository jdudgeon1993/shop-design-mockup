-- 0033: Bone is a supermatte lacquer, not acrylic (STRUCTURE|3's own sheets: "Inert Supermatte Lacquer Flat Panel").
-- Only the name and wording change, so quotes, samples, Concierge and PRO match the DIY page. The price code stays the same.
-- Safe to run twice. To undo: set name back to 'Aspen Matte Acrylic'.
update public.door_styles set name = 'Aspen Supermatte Lacquer' where code = 'S3-ASPEN-MA' and name = 'Aspen Matte Acrylic';
