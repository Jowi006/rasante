-- Que se saca de OpenStreetMap para dibujar el mapa. Lo usa tilemaker.
node_keys = { "place", "shop", "amenity", "tourism", "leisure", "office", "craft", "healthcare", "historic", "natural", "man_made", "industrial", "railway", "aeroway", "addr:housenumber" }
way_keys = { "highway", "waterway", "natural", "landuse", "leisure", "building", "shop", "amenity", "tourism", "office", "craft", "healthcare", "historic", "man_made", "industrial", "aeroway", "addr:housenumber", "route", "boundary", "railway" }

local function set(t) local s = {}; for _, v in ipairs(t) do s[v] = true end; return s end
local comida = set { "restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court", "biergarten" }
local salud = set { "hospital", "clinic", "doctors", "pharmacy", "dentist", "veterinary" }
local otros = set { "bank", "atm", "parking", "post_office", "school", "university", "college", "kindergarten", "library", "townhall", "police", "fire_station", "theatre", "cinema", "place_of_worship", "car_wash", "car_rental", "bus_station", "community_centre", "arts_centre", "nightclub", "marketplace", "courthouse", "driving_school", "recycling" }
local cultura = set { "museum", "gallery", "attraction", "viewpoint", "artwork", "theme_park", "zoo", "aquarium" }
local dormir = set { "hotel", "hostel", "guest_house", "apartment", "camp_site", "caravan_site", "motel", "alpine_hut" }

-- Devuelve el tipo de punto (k) y la importancia (r, menor es mas importante)
function tipo_de_punto()
  local am, sh, to = Find("amenity"), Find("shop"), Find("tourism")
  if am == "fuel" then return "gasolinera", 2 end
  if am == "charging_station" then return "carga", 4 end
  if salud[am] then return "salud", (am == "hospital") and 1 or 4 end
  if comida[am] then return "comida", 5 end
  if sh ~= "" and sh ~= "no" and sh ~= "vacant" then return "tienda", (sh == "supermarket" or sh == "mall") and 3 or 6 end
  if dormir[to] then return "dormir", 4 end
  if cultura[to] or am == "theatre" or am == "cinema" then return "cultura", 3 end
  if am == "parking" then return "aparcamiento", 5 end
  if Find("industrial") ~= "" or Find("man_made") == "works" or Find("landuse") == "industrial" or Find("building") == "industrial" then return "fabrica", 4 end
  if Find("office") ~= "" or Find("craft") ~= "" then return "empresa", 7 end
  if otros[am] then return "servicio", 6 end
  if Find("historic") ~= "" then return "cultura", 6 end
  if Find("leisure") == "sports_centre" or Find("leisure") == "stadium" or Find("leisure") == "swimming_pool" then return "deporte", 5 end
  return nil
end

function nombre()
  local es, n = Find("name:es"), Find("name")
  if es == "" or string.sub(n, 1, #es + 1) == es .. "-" then return n end   -- Vitoria-Gasteiz, no Vitoria
  return es
end

function punto()
  local n = nombre(); if n == "" then n = Find("brand") end; if n == "" then n = Find("operator") end
  local k, r = tipo_de_punto()
  if k and (n ~= "" or k == "gasolinera" or k == "aparcamiento" or k == "carga") then
    if k == "aparcamiento" and n == "" then MinZoom(14); return end
    LayerAsCentroid("puntos"); Attribute("k", k); AttributeNumeric("r", r)
    if n ~= "" then Attribute("n", n) end
    MinZoom(r <= 3 and 13 or 14)
  end
end

function portal()
  local h = Find("addr:housenumber")
  if h ~= "" then LayerAsCentroid("portales"); Attribute("n", h) end
end

function node_function()
  local pl = Find("place")
  if pl ~= "" then
    local z = ({ city = 5, town = 8, village = 10, hamlet = 12, suburb = 11, quarter = 13, neighbourhood = 13, isolated_dwelling = 14, locality = 14, square = 14 })[pl]
    local n = nombre()
    if z and n ~= "" then
      Layer("lugares", false); Attribute("n", n); Attribute("k", pl); MinZoom(z)
      local p = tonumber(Find("population")) or 0
      if pl == "city" and p < 80000 then MinZoom(7) end
      if Find("capital") ~= "" and pl == "city" then AttributeNumeric("cap", 1) end
      AttributeNumeric("p", p)
    end
    return
  end
  if Find("natural") == "peak" or Find("natural") == "saddle" then
    if nombre() ~= "" then Layer("lugares", false); Attribute("n", nombre()); Attribute("k", Find("natural")); MinZoom(13) end
    return
  end
  portal(); punto()
end

local via = {
  motorway = { 1, 5 }, motorway_link = { 1, 11 }, trunk = { 2, 5 }, trunk_link = { 2, 11 }, primary = { 3, 7 }, primary_link = { 3, 12 },
  secondary = { 4, 9 }, secondary_link = { 4, 12 }, tertiary = { 5, 10 }, tertiary_link = { 5, 13 },
  unclassified = { 6, 12 }, residential = { 6, 12 }, living_street = { 6, 13 }, road = { 6, 13 },
  service = { 7, 14 }, pedestrian = { 8, 13 }, track = { 9, 13 }, path = { 10, 14 }, footway = { 10, 14 }, cycleway = { 10, 14 }, steps = { 10, 14 }, bridleway = { 10, 14 }
}

function relation_scan_function()
  if Find("boundary") == "administrative" then
    local a = Find("admin_level"); if a == "2" or a == "4" or a == "6" then Accept() end
  end
end

function way_function()
  local hw = Find("highway")
  local v = via[hw]
  if v and Find("area") ~= "yes" and not (hw == "footway" and Find("footway") ~= "") then
    Layer("vias", false); AttributeNumeric("c", v[1]); MinZoom(v[2]); ZOrder(20 - v[1])
    local n = nombre()
    if n ~= "" then Attribute("n", n, 12) end
    if Find("ref") ~= "" then Attribute("ref", Find("ref")) end
    if Find("tunnel") ~= "" and Find("tunnel") ~= "no" then AttributeNumeric("t", 1) end
    if string.find(hw, "_link") then AttributeNumeric("e", 1) end
    local o = Find("oneway"); if (o == "yes" or o == "1") and v[1] <= 7 then AttributeNumeric("u", 1, 14) end
    return
  end
  if Find("route") == "ferry" then Layer("vias", false); AttributeNumeric("c", 11); MinZoom(7); if nombre() ~= "" then Attribute("n", nombre(), 12) end; return end
  if Find("railway") == "rail" and Find("service") == "" then Layer("vias", false); AttributeNumeric("c", 12); MinZoom(11); if Find("tunnel") == "yes" then AttributeNumeric("t", 1) end; return end
  while true do
    local r = NextRelation(); if not r then break end
    local a = tonumber(FindInRelation("admin_level"))
    Layer("limites", false); AttributeNumeric("a", a); MinZoom(a == 6 and 8 or 5); break
  end
  local ww = Find("waterway")
  if ww == "river" or ww == "canal" then Layer("rios", false); MinZoom(9); if nombre() ~= "" then Attribute("n", nombre(), 12) end
  elseif ww == "stream" then Layer("rios", false); MinZoom(13) end
  if not IsClosed() then return end
  local na, lu, le = Find("natural"), Find("landuse"), Find("leisure")
  if na == "water" or lu == "reservoir" or lu == "basin" or ww == "riverbank" then
    Layer("agua", true); if nombre() ~= "" then Attribute("n", nombre(), 12) end
  end
  local g
  if na == "wood" or lu == "forest" then g = "bosque"
  elseif le == "park" or le == "garden" or le == "pitch" or le == "golf_course" or lu == "grass" or lu == "cemetery" or lu == "recreation_ground" then g = "parque"
  elseif lu == "farmland" or lu == "vineyard" or lu == "orchard" or lu == "farmyard" then g = "campo"
  elseif na == "scrub" or na == "heath" or na == "grassland" or lu == "meadow" then g = "monte"
  elseif na == "beach" or na == "sand" then g = "arena"
  elseif lu == "industrial" then g = "poligono"
  elseif lu == "residential" or lu == "retail" or lu == "commercial" then g = "casco" end
  if g then Layer("verde", true); Attribute("k", g); if g == "campo" or g == "monte" then MinZoom(11) end end
  if Find("building") ~= "" and Find("building") ~= "no" then Layer("edificios", true) end
  portal(); punto()
end
