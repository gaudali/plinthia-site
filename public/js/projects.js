// Every project in the portfolio. Files: sheets/<id>-<n>.webp (full), sheets/<id>-h.webp (main view), -h-t (small).
export const SHEET_DIR = new URL('../sheets/', import.meta.url).href;

export const PROJECTS = [
  {"id": "fluted-kitchen", "name": "Fluted kitchen", "type": "Kitchens", "text": "Fluted fronts, a rounded island and an arched cooking wall. The elevation says what goes in every drawer.", "sheets": 4, "ratio": 1.571},
  {"id": "library", "name": "Paneled library", "type": "Built-ins", "text": "A paneled library with beams, crown moulding and a powder room, drawn wall by wall and followed by full-height sections.", "sheets": 5, "ratio": 2.753},
  {"id": "under-stair", "name": "Under-stair bookcase", "type": "Built-ins", "text": "A painted bookcase and storage wall that follows the slope of the stairs.", "sheets": 1, "ratio": 1.414},
  {"id": "stone-table", "name": "Stone table and banquette", "type": "Furniture", "text": "A stone top on steel pipe legs, with the plates drawn for the metal shop, and the eat-in banquette that goes with it.", "sheets": 2, "ratio": 1.247},
  {"id": "closets", "name": "His and hers closets", "type": "Closets", "text": "Two walk-in closets with glass doors, shoe pull-outs and crown details.", "sheets": 4, "ratio": 1.888},
  {"id": "bench", "name": "Curved upholstered bench", "type": "Furniture", "text": "A veneered bench with a continuous curve from seat to arm. The section shows the framing that holds the bend.", "sheets": 1, "ratio": 0.948},
  {"id": "kitchen-bar", "name": "Kitchen and bar", "type": "Kitchens", "text": "An angled kitchen, an island and a bar, with full-height sections, the hood and the door detail.", "sheets": 2, "ratio": 1.735},
  {"id": "tv-bar", "name": "TV and bar unit", "type": "Built-ins", "text": "The 175-inch wall at the start of this page: floating shelves, base cabinets and a wet bar in white oak and stone.", "sheets": 1, "ratio": 1.622},
  {"id": "curved-kitchen", "name": "Kitchen with a curved corner", "type": "Kitchens", "text": "Cabinets that turn a curved corner, cut at two heights, with the joints enlarged where they occur.", "sheets": 4, "ratio": 1.575},
  {"id": "banquette-kitchen", "name": "Kitchen with banquette", "type": "Kitchens", "text": "Kitchen walls, island and banquette on one sheet, then a full sheet of sections.", "sheets": 2, "ratio": 1.446},
  {"id": "outdoor", "name": "Outdoor kitchen", "type": "Kitchens", "text": "A grill wall with a concrete top and garapa slat fronts, drawn with the deck framing below.", "sheets": 2, "ratio": 1.613},
  {"id": "drawer-kitchen", "name": "Kitchen with island", "type": "Kitchens", "text": "Three walls and an island, with large-scale sections of the drawers and the tall cabinets.", "sheets": 7, "ratio": 1.896},
  {"id": "fireplace", "name": "Fireplace built-ins", "type": "Built-ins", "text": "Shelving and cabinets on both sides of a fireplace, with LED strips set into the shelves.", "sheets": 1, "ratio": 1.846},
  {"id": "vanity-wall", "name": "Vanity and wood-clad wall", "type": "Bathrooms", "text": "A vanity set into a wood-clad wall, with integrated lighting and a stone top resolved in section.", "sheets": 1, "ratio": 0.987},
  {"id": "murphy-bed", "name": "Murphy bed and cabinets", "type": "Furniture", "text": "A queen wall bed between storage towers, with the lift hardware located on the cabinet side.", "sheets": 1, "ratio": 1.078},
  {"id": "pantry-kitchen", "name": "White oak and painted kitchen", "type": "Kitchens", "text": "Elevations, plans at the upper and lower cabinets, and sections through the kitchen and its tall storage.", "sheets": 3, "ratio": 2.079},
  {"id": "trestle", "name": "Oval trestle table", "type": "Furniture", "text": "An oval dining table in white oak, with a stretcher that passes through the trestles.", "sheets": 1, "ratio": 2.653},
  {"id": "foyer-closets", "name": "Foyer closets", "type": "Closets", "text": "White oak closets for two floors, shown closed, open and in section.", "sheets": 1, "ratio": 0.994},
  {"id": "vanity", "name": "Floating vanity", "type": "Bathrooms", "text": "A 27-inch painted vanity hung on a tiled wall, with two sections at large scale.", "sheets": 1, "ratio": 1.175},
  {"id": "island-hood", "name": "Island and hood", "type": "Kitchens", "text": "A new island and hood canopy, drawn to match the cabinets already in the kitchen.", "sheets": 2, "ratio": 2.265},
  {"id": "his-hers-vanities", "name": "His and hers vanities", "type": "Bathrooms", "text": "A pair of wall-hung vanities on angle brackets, with drawers cut around the plumbing.", "sheets": 1, "ratio": 2.606},
  {"id": "shaped-table", "name": "Table with shaped legs", "type": "Furniture", "text": "A 38-inch square table whose legs flow into the apron, with sections cut along the leg to give the shape.", "sheets": 1, "ratio": 1.335},
];

// The ones the camera flies through
export const TOUR = ['fluted-kitchen', 'under-stair', 'stone-table', 'closets', 'bench', 'library'];
