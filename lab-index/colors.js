/* Lab Index: every color the page shows, one row for each color on each door style.
 *
 * To add a color when it's released: put its pictures in lab-index/img (door-<pic>.webp is the whole door, straight on;
 * chip-<pic>.webp is a 4:3 close-up; room-<name>.webp is optional), then add a row to COLORS. This file is public, so a
 * color goes in when it's offered, not before.
 *
 *   family    where it sits on the Colors tab (FAMILIES in lab-index.js)
 *   door      a key of DOORS        material   a key of MATERIALS in lab-index.js; detail is the word or two after it
 *   diy: 1    sold in the DIY Shop. Without it the color is listed under "Only in Curated Collections".
 *   sample    "<door style code>/<finish code>" from the catalog: opens Order Samples on that color
 *   cards     the Design Cards that use it (keys of CARDS)
 *   room      a room picture, shown when no Design Card uses the color
 */
const DOORS = {
  aspen: {"name": "Aspen", "maker": "STRUCTURE|3", "line": "Euro Series", "style": "Slab"},
  vail: {"name": "Vail", "maker": "STRUCTURE|3", "line": "Euro Series", "style": "Slim shaker"},
  loveland: {"name": "Loveland", "maker": "STRUCTURE|3", "line": "American Series", "style": "3″ shaker"},
  luxor: {"name": "Luxor", "maker": "CNC Cabinetry", "line": "Luxor Series", "style": "2-1/2″ shaker", "note": "Available with slab or 5-piece drawer fronts."},
  glencove: {"name": "Glencove", "maker": "CNC Cabinetry", "line": "Glencove Series", "style": "2-1/2″ shaker", "note": "5-piece drawer fronts that match the doors."},
  fashion: {"name": "Fashion", "maker": "CNC Cabinetry", "line": "Concord Series", "style": "3″ step shaker"},
  woodbourne: {"name": "Woodbourne", "maker": "CNC Cabinetry", "line": "Classic Series", "style": "3″ shaker", "note": "This style has a longer lead time."},
};
const CARDS = {
  "study-time": {"name": "Study Time", "kind": "Built-in desk"},
  "modern-simplicity": {"name": "Modern Simplicity", "kind": "Floating vanity", "pic": "modern-simplicity"},
  "five-oclock-somewhere": {"name": "5 O’Clock Somewhere", "kind": "Wet bar", "pic": "five-oclock"},
  "laundry-man": {"name": "Laundry Man & the Cat", "kind": "Laundry room", "pic": "laundry-man"},
  "american-hutch": {"name": "The American Hutch", "kind": "Hutch", "pic": "american-hutch"},
  "laundry-is-done": {"name": "Laundry is Done!", "kind": "Laundry room", "pic": "laundry-is-done"},
  "welcome-home": {"name": "Welcome Home", "kind": "Drop zone", "pic": "welcome-home"},
};
const COLORS = [
  {"color": "Smoky Grey", "family": "grey", "door": "luxor", "pic": "luxor-smoky-grey", "material": "stain", "diy": 1, "sample": "L5P/L02", "room": "luxor-smoky-grey"},
  {"color": "Misty Grey", "family": "grey", "door": "luxor", "pic": "luxor-misty-grey", "material": "paint", "diy": 1, "sample": "L5P/L03", "room": "luxor-misty-grey"},
  {"color": "Harvest", "family": "lightwood", "door": "luxor", "pic": "luxor-harvest", "material": "stain", "diy": 1, "sample": "L5P/L05", "room": "luxor-white-harvest"},
  {"color": "White", "family": "white", "door": "luxor", "pic": "luxor-white", "material": "paint", "diy": 1, "sample": "L5P/L10", "room": "luxor-white"},
  {"color": "White", "family": "white", "door": "woodbourne", "pic": "woodbourne-white", "material": "paint", "cards": ["study-time"]},
  {"color": "Espresso", "family": "darkwood", "door": "luxor", "pic": "luxor-espresso", "material": "stain", "diy": 1, "sample": "L5P/L11", "room": "luxor-espresso"},
  {"color": "Saddle", "family": "darkwood", "door": "glencove", "pic": "glencove-saddle", "material": "stain", "diy": 1, "sample": "G5P/G07", "room": "glencove-sleek-white-saddle"},
  {"color": "Sleek White", "family": "white", "door": "glencove", "pic": "glencove-sleek-white", "material": "paint", "diy": 1, "sample": "G5P/G01", "room": "glencove-sleek-white-saddle"},
  {"color": "Modern White", "family": "white", "door": "loveland", "pic": "loveland-modern-white", "material": "paint", "diy": 1, "sample": "S3A-LOVELAND/WP", "room": "loveland-modern-white"},
  {"color": "Vert Green", "family": "blue", "door": "loveland", "pic": "loveland-vert-green", "material": "paint", "diy": 1, "sample": "S3A-LOVELAND/GP", "cards": ["american-hutch"]},
  {"color": "Ocean Blue", "family": "blue", "door": "loveland", "pic": "loveland-ocean-blue", "material": "paint", "diy": 1, "sample": "S3A-LOVELAND/BP", "room": "loveland-ocean-blue"},
  {"color": "Misty Grey", "family": "grey", "door": "loveland", "pic": "loveland-misty-grey", "material": "paint", "diy": 1, "sample": "S3A-LOVELAND/MG", "room": "loveland-misty-grey"},
  {"color": "Light Oak", "family": "lightwood", "door": "aspen", "pic": "aspen-light-oak", "material": "tfl", "detail": "textured", "diy": 1, "sample": "S3-MIRA/LO", "room": "aspen-light-oak"},
  {"color": "Walnut", "family": "darkwood", "door": "aspen", "pic": "aspen-walnut", "material": "tfl", "detail": "textured", "diy": 1, "sample": "S3-MIRA/WN", "cards": ["laundry-man", "five-oclock-somewhere"]},
  {"color": "Horizon", "family": "lightwood", "door": "aspen", "pic": "aspen-horizon", "material": "tfl", "detail": "textured", "diy": 1, "sample": "S3-MIRA/HO", "room": "aspen-horizon"},
  {"color": "Bone", "family": "white", "door": "aspen", "pic": "aspen-bone", "material": "lacquer", "diy": 1, "sample": "S3-ASPEN-MA/BN", "room": "aspen-bone"},
  {"color": "Taupe", "family": "neutral", "door": "aspen", "pic": "aspen-taupe", "material": "lacquer", "diy": 1, "sample": "S3-ASPEN-MA/TP", "cards": ["laundry-is-done"]},
  {"color": "Strata", "family": "lightwood", "door": "vail", "pic": "vail-strata", "material": "tfl", "detail": "woodgrain", "diy": 1, "sample": "S3-SOLIS/STS", "room": "vail-strata"},
  {"color": "Ocean", "family": "blue", "door": "fashion", "pic": "fashion-ocean", "material": "paint", "cards": ["welcome-home"]},
  {"color": "Pure White", "family": "white", "door": "aspen", "pic": "aspen-pure-white", "material": "pet", "cards": ["modern-simplicity"]},
];
