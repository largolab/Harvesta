export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'grains', label: 'Grains' },
  { id: 'tubers', label: 'Tubers' },
  { id: 'legumes', label: 'Beans & legumes' },
  { id: 'vegetables', label: 'Vegetables' },
  { id: 'fruits', label: 'Fruits' },
]

export const UNITS = ['bag', 'basket', 'bundle', 'bunch', 'tuber set', 'crate', 'kg', 'tonne']

// The order journey shown to households and farmers.
export const ORDER_STEPS = [
  { id: 'reserved', label: 'Reserved' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'harvesting', label: 'Harvesting' },
  { id: 'packed', label: 'Packed' },
  { id: 'delivered', label: 'Delivered' },
]

export const ORDER_STATUS = {
  reserved: { label: 'New', householdLabel: 'Awaiting farmer', tone: 'gold' },
  confirmed: { label: 'Confirmed', householdLabel: 'Confirmed', tone: 'green' },
  harvesting: { label: 'Harvesting', householdLabel: 'Harvesting', tone: 'green' },
  packed: { label: 'Packed', householdLabel: 'Packed & ready', tone: 'green' },
  delivered: { label: 'Delivered', householdLabel: 'Delivered', tone: 'dark' },
  declined: { label: 'Declined', householdLabel: 'Declined by farmer', tone: 'red' },
  cancelled: { label: 'Cancelled', householdLabel: 'Cancelled', tone: 'grey' },
}

export const ACTIVE_STATUSES = ['reserved', 'confirmed', 'harvesting', 'packed']
export const CLOSED_STATUSES = ['delivered', 'declined', 'cancelled']

// What a farmer can move an order to next.
export const NEXT_STATUS = {
  confirmed: 'harvesting',
  harvesting: 'packed',
  packed: 'delivered',
}

export const NEXT_ACTION_LABEL = {
  confirmed: 'Start harvesting',
  harvesting: 'Mark packed',
  packed: 'Mark delivered',
}

export const COLLECTION_HUBS = [
  'Calabar hub, Watt Market',
  'Calabar hub, Marian Market',
  'Calabar South hub, Atekong',
  'Lekki hub, Shop 4, Admiralty Way',
  'Ikeja hub, Allen Avenue',
  'Surulere hub, Adeniran Ogunsanya',
  'Ibadan hub, Ring Road',
  'Abuja hub, Wuse Market',
]
