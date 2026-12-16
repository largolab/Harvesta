// FICTIONAL DEMO DATA. Every person, farm, price and order below is made up
// for the Harvesta hackathon demo. Shown in the app with a "Demo data" label.

export const DEMO_PASSWORD = 'harvesta123'

const daysFromToday = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000).toISOString()

export const DEMO_ACCOUNTS = [
  { id: 'u-adaeze', label: 'Adaeze Okonkwo', role: 'household', phone: '2348012345678', note: 'Household · State Housing, Calabar' },
  { id: 'u-musa', label: 'Musa Okafor', role: 'farmer', phone: '2348031234567', note: 'Farmer · Musa Okafor Farms, Kaduna' },
  { id: 'u-ruth', label: 'Ruth Adeyemi', role: 'farmer', phone: '2348052223344', note: 'Farmer · Ruth Adeyemi Farm, Oyo' },
  { id: 'u-admin', label: 'Harvesta Admin', role: 'admin', phone: '2348000000000', note: 'Admin · platform team' },
]

export function buildSeed() {
  const profiles = [
    { id: 'u-adaeze', full_name: 'Adaeze Okonkwo', phone: '2348012345678', role: 'household', location: 'State Housing, Calabar', created_at: hoursAgo(24 * 30) },
    { id: 'u-bisi', full_name: 'Bisi Adeyemi', phone: '2348021110001', role: 'household', location: 'Ibadan, Oyo', created_at: hoursAgo(24 * 20) },
    { id: 'u-ngozi', full_name: 'Ngozi Eze', phone: '2348021110002', role: 'household', location: 'Marian, Calabar', created_at: hoursAgo(24 * 18) },
    { id: 'u-tunde', full_name: 'Tunde Bakare', phone: '2348021110003', role: 'household', location: 'Surulere, Lagos', created_at: hoursAgo(24 * 12) },
    { id: 'u-chinedu', full_name: 'Chinedu Obi', phone: '2348021110004', role: 'household', location: 'Ikeja, Lagos', created_at: hoursAgo(24 * 9) },
    { id: 'u-ada', full_name: 'Ada Nwankwo', phone: '2348021110005', role: 'household', location: 'Wuse, Abuja', created_at: hoursAgo(24 * 4) },
    { id: 'u-musa', full_name: 'Musa Okafor', phone: '2348031234567', role: 'farmer', location: 'Zaria, Kaduna', created_at: hoursAgo(24 * 60) },
    { id: 'u-ruth', full_name: 'Ruth Adeyemi', phone: '2348052223344', role: 'farmer', location: 'Ogbomoso, Oyo', created_at: hoursAgo(24 * 55) },
    { id: 'u-ibe', full_name: 'Emeka Ibe', phone: '2348063334455', role: 'farmer', location: 'Benin City, Edo', created_at: hoursAgo(24 * 50) },
    { id: 'u-gambo', full_name: 'Terver Gambo', phone: '2348074445566', role: 'farmer', location: 'Zaki Biam, Benue', created_at: hoursAgo(24 * 45) },
    { id: 'u-adamu', full_name: 'Adamu Bello', phone: '2348085556677', role: 'farmer', location: 'Gombe, Gombe', created_at: hoursAgo(24 * 40) },
    { id: 'u-kano', full_name: 'Hauwa Sani', phone: '2348096667788', role: 'farmer', location: 'Kano, Kano', created_at: hoursAgo(14 / 60) },
    { id: 'u-ifeoma', full_name: 'Ifeoma Nnaji', phone: '2348107778899', role: 'farmer', location: 'Nsukka, Enugu', created_at: hoursAgo(5) },
    { id: 'u-ekpo', full_name: 'Bassey Ekpo', phone: '2348118889900', role: 'farmer', location: 'Ogoja, Cross River', created_at: hoursAgo(24 * 35) },
    { id: 'u-admin', full_name: 'Harvesta Admin', phone: '2348000000000', role: 'admin', location: 'Lagos', created_at: hoursAgo(24 * 90) },
  ]

  const farmers = [
    { id: 'f-musa', profile_id: 'u-musa', farm_name: 'Musa Okafor Farms', location: 'Zaria, Kaduna State', bio: 'Family rice and maize farm on 40 hectares of irrigated land near Zaria.', verification_status: 'verified', created_at: hoursAgo(24 * 60) },
    { id: 'f-ruth', profile_id: 'u-ruth', farm_name: 'Ruth Adeyemi Farm', location: 'Ogbomoso, Oyo State', bio: 'Tomatoes, peppers and leafy vegetables grown with drip irrigation.', verification_status: 'verified', created_at: hoursAgo(24 * 55) },
    { id: 'f-ibe', profile_id: 'u-ibe', farm_name: 'Ibe Gardens', location: 'Benin City, Edo State', bio: 'Plantain, ugu and cassava from a cooperative of 12 smallholders.', verification_status: 'verified', created_at: hoursAgo(24 * 50) },
    { id: 'f-gambo', profile_id: 'u-gambo', farm_name: 'Gambo Yam Collective', location: 'Zaki Biam, Benue State', bio: 'Benue white yam, harvested and sorted by tuber size.', verification_status: 'verified', created_at: hoursAgo(24 * 45) },
    { id: 'f-adamu', profile_id: 'u-adamu', farm_name: 'Adamu Bello Farms', location: 'Gombe, Gombe State', bio: 'Honey beans and red onions from the Gombe savannah.', verification_status: 'verified', created_at: hoursAgo(24 * 40) },
    { id: 'f-ekpo', profile_id: 'u-ekpo', farm_name: 'Ekpo Family Farms', location: 'Ogoja, Cross River State', bio: 'Rice and cassava farm near Ogoja, processing our own garri. Ships to Calabar weekly.', verification_status: 'verified', created_at: hoursAgo(24 * 35) },
    { id: 'f-kano', profile_id: 'u-kano', farm_name: 'Kano Greens Co-op', location: 'Kano, Kano State', bio: 'Women-led vegetable cooperative supplying northern markets.', verification_status: 'pending', created_at: hoursAgo(14 / 60) },
    { id: 'f-ifeoma', profile_id: 'u-ifeoma', farm_name: 'Ifeoma Farms', location: 'Nsukka, Enugu State', bio: 'Cassava and garri processing.', verification_status: 'pending', created_at: hoursAgo(5) },
  ]

  const h = (o) => ({ quantity_reserved: 0, status: 'approved', description: '', image_url: '', created_at: hoursAgo(24 * 10), ...o })
  const harvests = [
    h({ id: 'h-rice', farmer_id: 'f-musa', crop_name: 'Premium parboiled rice', category: 'grains', unit: 'bag', unit_size: '50kg', quantity_total: 60, price_per_unit: 48000, harvest_date: daysFromToday(-4), image_url: '/images/rice.jpg', description: 'Long-grain parboiled rice, destoned and milled locally. Bagged in 50kg sacks.' }),
    h({ id: 'h-tomato', farmer_id: 'f-ruth', crop_name: 'Fresh tomato crate', category: 'vegetables', unit: 'basket', unit_size: '20kg', quantity_total: 46, price_per_unit: 22500, harvest_date: daysFromToday(4), image_url: '/images/tomatoes.jpg', description: 'Firm Roma tomatoes picked at first blush so they ripen on the way to you.' }),
    h({ id: 'h-ugu', farmer_id: 'f-ibe', crop_name: 'Fresh ugu bundles', category: 'vegetables', unit: 'bundle', unit_size: '1kg', quantity_total: 200, price_per_unit: 1500, harvest_date: daysFromToday(-1), image_url: '/images/greens.jpg', description: 'Fluted pumpkin leaves, cut the morning of collection.' }),
    h({ id: 'h-maize', farmer_id: 'f-musa', crop_name: 'Dry yellow maize', category: 'grains', unit: 'bag', unit_size: '100kg', quantity_total: 30, price_per_unit: 62000, harvest_date: daysFromToday(25), description: 'Sun-dried yellow maize, good for pap (ogi), tuwo and animal feed.' }),
    h({ id: 'h-yam', farmer_id: 'f-gambo', crop_name: 'Benue white yam', category: 'tubers', unit: 'tuber set', unit_size: '10 large', quantity_total: 80, price_per_unit: 38000, harvest_date: daysFromToday(20), description: 'Large, sorted white yam tubers from Zaki Biam. Sold in sets of 10.' }),
    h({ id: 'h-beans', farmer_id: 'f-adamu', crop_name: 'Honey beans (oloyin)', category: 'legumes', unit: 'bag', unit_size: '50kg', quantity_total: 25, price_per_unit: 85000, harvest_date: daysFromToday(12), description: 'Sweet brown honey beans, cleaned and weevil-free at bagging.' }),
    h({ id: 'h-onion', farmer_id: 'f-adamu', crop_name: 'Red onions', category: 'vegetables', unit: 'bag', unit_size: '25kg', quantity_total: 50, price_per_unit: 28000, harvest_date: daysFromToday(33), description: 'Dry-season red onions with long shelf life.' }),
    h({ id: 'h-plantain', farmer_id: 'f-ibe', crop_name: 'Green plantain bunches', category: 'fruits', unit: 'bunch', unit_size: 'large', quantity_total: 40, price_per_unit: 18000, harvest_date: daysFromToday(6), description: 'Mature green plantain bunches, about 25 to 30 fingers each.' }),
    h({ id: 'h-pepper-mix', farmer_id: 'f-ruth', crop_name: 'Tomato and pepper mix basket', category: 'vegetables', unit: 'basket', unit_size: '18kg', quantity_total: 30, price_per_unit: 25000, harvest_date: daysFromToday(9), image_url: '/images/hero-basket.jpg', description: 'Roma tomatoes with green and red bell peppers: a ready stew base for the month.' }),
    h({ id: 'h-atarodo', farmer_id: 'f-ruth', crop_name: 'Scotch bonnet (ata rodo)', category: 'vegetables', unit: 'bag', unit_size: '10kg', quantity_total: 20, price_per_unit: 32000, harvest_date: daysFromToday(16), description: 'Hot, fragrant scotch bonnet peppers. Dries well for storage.' }),
    h({ id: 'h-ogoja-rice', farmer_id: 'f-ekpo', crop_name: 'Ogoja local rice', category: 'grains', unit: 'bag', unit_size: '50kg', quantity_total: 40, price_per_unit: 52000, harvest_date: daysFromToday(8), description: 'Locally grown and parboiled rice from Ogoja, destoned before bagging.' }),
    h({ id: 'h-garri', farmer_id: 'f-ekpo', crop_name: 'White garri', category: 'tubers', unit: 'bag', unit_size: '50kg', quantity_total: 35, price_per_unit: 42000, harvest_date: daysFromToday(-2), description: 'Fine, dry white garri processed on the farm from fresh cassava.' }),
    h({ id: 'h-spinach', farmer_id: 'f-kano', crop_name: 'Ugu and spinach bundles', category: 'vegetables', unit: 'bundle', unit_size: '1kg', quantity_total: 200, price_per_unit: 1500, harvest_date: daysFromToday(9), status: 'pending_review', created_at: hoursAgo(2), description: 'Mixed ugu and green spinach (efo tete).' }),
  ]

  let seq = 2030
  const orders = []
  const order_items = []
  const order_events = []
  const payments = []
  const addOrder = ({ household, harvestId, qty, status, fulfilment, place, ageH }) => {
    const harvest = harvests.find((x) => x.id === harvestId)
    const farmer = farmers.find((f) => f.id === harvest.farmer_id)
    const hh = profiles.find((p) => p.id === household)
    const id = `o-${++seq}`
    const created = hoursAgo(ageH)
    orders.push({
      id, code: `HV-${seq}`, household_id: household, household_name: hh.full_name, household_location: hh.location,
      farmer_id: farmer.id, total_amount: qty * harvest.price_per_unit, status, fulfilment, fulfilment_detail: place,
      note: '', created_at: created, updated_at: created,
    })
    order_items.push({ id: `oi-${seq}`, order_id: id, harvest_id: harvestId, quantity: qty, unit_price: harvest.price_per_unit })
    payments.push({ id: `p-${seq}`, order_id: id, amount: qty * harvest.price_per_unit, status: 'not_collected_demo', provider_reference: null })
    const path = ['reserved', 'confirmed', 'harvesting', 'packed', 'delivered']
    const steps = status === 'declined' ? ['reserved', 'declined'] : path.slice(0, path.indexOf(status) + 1)
    steps.forEach((s, i) => order_events.push({ id: `e-${seq}-${i}`, order_id: id, status: s, created_at: hoursAgo(ageH - i * Math.min(6, ageH / 6)) }))
    if (!['declined', 'cancelled'].includes(status)) harvest.quantity_reserved += qty
  }

  addOrder({ household: 'u-adaeze', harvestId: 'h-rice', qty: 1, status: 'delivered', fulfilment: 'delivery', place: 'State Housing, Calabar', ageH: 24 * 6 })
  addOrder({ household: 'u-chinedu', harvestId: 'h-rice', qty: 2, status: 'confirmed', fulfilment: 'collection', place: 'Ikeja hub, Allen Avenue', ageH: 30 })
  addOrder({ household: 'u-bisi', harvestId: 'h-rice', qty: 3, status: 'harvesting', fulfilment: 'delivery', place: 'Bodija, Ibadan', ageH: 50 })
  addOrder({ household: 'u-ada', harvestId: 'h-maize', qty: 1, status: 'reserved', fulfilment: 'delivery', place: 'Wuse, Abuja', ageH: 3 })
  addOrder({ household: 'u-tunde', harvestId: 'h-rice', qty: 2, status: 'reserved', fulfilment: 'collection', place: 'Surulere hub, Adeniran Ogunsanya', ageH: 1 })
  addOrder({ household: 'u-ngozi', harvestId: 'h-plantain', qty: 3, status: 'confirmed', fulfilment: 'delivery', place: 'Marian, Calabar', ageH: 20 })
  addOrder({ household: 'u-bisi', harvestId: 'h-tomato', qty: 2, status: 'reserved', fulfilment: 'collection', place: 'Ibadan hub, Ring Road', ageH: 2 })
  addOrder({ household: 'u-tunde', harvestId: 'h-ugu', qty: 20, status: 'packed', fulfilment: 'collection', place: 'Surulere hub, Adeniran Ogunsanya', ageH: 26 })
  addOrder({ household: 'u-chinedu', harvestId: 'h-tomato', qty: 4, status: 'declined', fulfilment: 'delivery', place: 'Ikeja, Lagos', ageH: 40 })
  addOrder({ household: 'u-ngozi', harvestId: 'h-pepper-mix', qty: 2, status: 'confirmed', fulfilment: 'delivery', place: 'Marian, Calabar', ageH: 28 })
  addOrder({ household: 'u-tunde', harvestId: 'h-pepper-mix', qty: 4, status: 'reserved', fulfilment: 'collection', place: 'Surulere hub, Adeniran Ogunsanya', ageH: 5 })
  addOrder({ household: 'u-ngozi', harvestId: 'h-ogoja-rice', qty: 2, status: 'confirmed', fulfilment: 'collection', place: 'Calabar hub, Marian Market', ageH: 18 })
  addOrder({ household: 'u-ada', harvestId: 'h-atarodo', qty: 1, status: 'confirmed', fulfilment: 'delivery', place: 'Wuse, Abuja', ageH: 70 })

  const baskets = [
    { id: 'b-adaeze', household_id: 'u-adaeze', name: 'January family food plan', target_amount: 250000, funded_amount: 90000, status: 'active', created_at: hoursAgo(24 * 7) },
  ]
  const basket_items = [
    { id: 'bi-1', basket_id: 'b-adaeze', harvest_id: 'h-yam', name: 'Benue white yam', quantity: 1, unit_price: 38000 },
    { id: 'bi-2', basket_id: 'b-adaeze', harvest_id: 'h-beans', name: 'Honey beans (oloyin)', quantity: 1, unit_price: 85000 },
    { id: 'bi-3', basket_id: 'b-adaeze', harvest_id: null, name: 'Palm oil (25 litres)', quantity: 1, unit_price: 52000 },
  ]
  const basket_contributions = [
    { id: 'bc-1', basket_id: 'b-adaeze', amount: 50000, note: 'December salary', created_at: hoursAgo(24 * 7) },
    { id: 'bc-2', basket_id: 'b-adaeze', amount: 40000, note: 'Side business', created_at: hoursAgo(24 * 2) },
  ]

  const credentials = Object.fromEntries(profiles.map((p) => [p.phone, { user_id: p.id, password: DEMO_PASSWORD }]))

  return { version: 1, seq, profiles, farmers, harvests, orders, order_items, order_events, payments, baskets, basket_items, basket_contributions, credentials }
}
