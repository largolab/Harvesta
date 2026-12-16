// Business-rule tests for the data layer (no extra packages needed).
// Run: npm test
// Uses the local data engine with an in-memory browser storage stand-in.
// The Supabase functions in supabase/schema.sql enforce the same rules.

const store = {}
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } }
const { localAdapter: api } = await import('../src/data/localAdapter.js')

let failed = 0
const pass = (label) => console.log(`  ✓ ${label}`)
const fail = (label, why) => { failed++; console.log(`  ✗ ${label}${why ? ` (${why})` : ''}`) }
const check = (cond, label) => (cond ? pass(label) : fail(label))
const blocked = async (promise, label) => {
  try { await promise; fail(label, 'was allowed') } catch (e) { pass(`${label} → "${e.message}"`) }
}
const signIn = (phone) => api.signIn({ phone, password: 'harvesta123' })
const left = (h) => h.quantity_total - h.quantity_reserved

console.log('Household reservations')
await signIn('08012345678') // Adaeze, household
let beans = await api.getHarvest('h-beans')
const before = left(beans)
await blocked(api.createReservation({ harvest_id: 'h-beans', quantity: before + 1, fulfilment: 'collection', fulfilment_detail: 'Lekki hub' }), 'cannot reserve more than what is left')
await blocked(api.createReservation({ harvest_id: 'h-beans', quantity: 0, fulfilment: 'collection', fulfilment_detail: 'Lekki hub' }), 'cannot reserve zero')
await blocked(api.createReservation({ harvest_id: 'h-spinach', quantity: 1, fulfilment: 'collection', fulfilment_detail: 'Lekki hub' }), 'cannot reserve a listing that is not approved')
const order = await api.createReservation({ harvest_id: 'h-beans', quantity: 2, fulfilment: 'delivery', fulfilment_detail: '12 Admiralty Way' })
check(order.total_amount === 2 * beans.price_per_unit, `total is quantity × price (₦${order.total_amount.toLocaleString()})`)
check(order.status === 'reserved', 'new reservation starts as "reserved"')
beans = await api.getHarvest('h-beans')
check(left(beans) === before - 2, 'reserving reduces the quantity left')
await blocked(api.updateOrderStatus(order.id, 'confirmed'), 'household cannot confirm its own order')
await api.cancelOrder(order.id)
beans = await api.getHarvest('h-beans')
check(left(beans) === before, 'cancelling gives the quantity back')

console.log('Farmer actions')
await signIn('08052223344') // Ruth, farmer
const ruthOrders = await api.listFarmerOrders()
check(ruthOrders.every((o) => o.farmer_id === 'f-ruth'), 'farmer only sees orders for her own listings')
const musaOrder = JSON.parse(store['harvesta:db:v1']).orders.find((o) => o.farmer_id === 'f-musa')
await blocked(api.updateOrderStatus(musaOrder.id, 'confirmed'), "farmer cannot change another farm's order")
const pending = ruthOrders.find((o) => o.status === 'reserved')
await blocked(api.updateOrderStatus(pending.id, 'delivered'), 'status cannot skip steps')
const pendingHarvestId = pending.item.harvest.id
let h = await api.getHarvest(pendingHarvestId)
const leftBefore = left(h)
await api.updateOrderStatus(pending.id, 'declined')
h = await api.getHarvest(pendingHarvestId)
check(left(h) === leftBefore + pending.item.quantity, 'declining returns the quantity to the listing')
const busy = (await api.listMyHarvests()).find((x) => x.quantity_reserved > 1)
await blocked(api.saveHarvest({ ...busy, quantity_total: busy.quantity_reserved - 1 }, busy.id), 'total quantity cannot drop below what is reserved')
const listing = await api.saveHarvest({ crop_name: 'Sorghum', category: 'grains', unit: 'bag', quantity_total: 20, price_per_unit: 41000, harvest_date: '2027-01-10' })
check(listing.status === 'pending_review', 'new listings wait for admin review')
await blocked(api.getAdminOverview(), 'farmer cannot open admin data')

console.log('Admin')
await signIn('08000000000')
await api.setHarvestStatus(listing.id, 'approved')
const market = await api.listHarvests()
check(market.some((h) => h.id === listing.id), 'approved listing appears in the marketplace')

console.log(failed ? `\n${failed} test(s) failed` : '\nAll business-rule tests passed')
process.exit(failed ? 1 : 0)
