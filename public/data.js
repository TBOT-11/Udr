/* Dwaar content. Fallback copy that ships with the page; the Worker can override it from Neon later.
   Place: [id, name, category, lat, lng, tag, price, blurb, verified]
   verified = 1 only when the pin has been checked against OpenStreetMap. Everything else is shown on the
   map but marked "approximate" in the sheet until checked. */
const CONFIG = {
  WA_NUMBER: '',            // WhatsApp business number, digits only with country code, e.g. 919876543210
  CITY: { lat: 24.5800, lng: 73.6800 },
  BOUNDS: [[73.55, 24.50], [73.78, 24.69]]
};

const CATS = {
  see:   { label: 'Sights',      color: '#F2B55A' },
  eat:   { label: 'Eat & café',  color: '#E8703F' },
  stay:  { label: 'Stay',        color: '#E7C468' },
  event: { label: 'Events',      color: '#EE5D8D' },
  quest: { label: 'Side quests', color: '#4FD1C5' },
  gem:   { label: 'Hidden',      color: '#B9A2FF' }
};

const PLACES = [
  ['cp', 'City Palace', 'see', 24.5761, 73.6836, 'Sunset on the lake', '₹300 entry', 'The royal complex above Pichola. Go before 10am.', 1],
  ['jm', 'Jag Mandir', 'see', 24.5675, 73.6781, 'Island palace', '₹400 boat + entry', 'Island palace on Pichola, reached by boat.', 1],
  ['jt', 'Jagdish Temple', 'see', 24.5807, 73.6846, 'Free', 'Free', 'Indo-Aryan temple in the old city lanes.', 1],
  ['bh', 'Bagore Ki Haveli', 'see', 24.5797, 73.6824, 'Evening dance show', '₹100', 'Museum haveli with a folk dance show at 7pm.', 1],
  ['sb', 'Saheliyon Ki Bari', 'see', 24.6031, 73.6855, 'Fountain garden', '₹50', 'Quiet fountain garden. Good for slow mornings.', 1],
  ['fs', 'Fateh Sagar Lake', 'see', 24.6002, 73.6805, 'Main character sunset', 'Free', 'Lakeside walk, snacks and boats to Nehru Island.', 1],
  ['mp', 'Sajjangarh (Monsoon Palace)', 'see', 24.5932, 73.6394, 'Valley view', '₹250', 'Hilltop palace with the best sunset view of the city.', 1],
  ['sg', 'Shilpgram', 'see', 24.6131, 73.6634, 'Crafts & folk', '₹50', 'Open-air crafts village that hosts the winter arts fair.', 1],
  ['am', 'Ambrai Ghat Restaurant', 'eat', 24.5782, 73.68, 'City Palace view', '₹₹₹', 'Dinner facing the lit City Palace across the water.', 1],
  ['up', 'Upre by 1559 AD', 'eat', 24.5791, 73.6804, 'Rooftop', '₹₹₹', 'Rooftop dining over Lake Pichola.', 1],
  ['jg', "Jheel's Ginger Coffee Bar", 'eat', 24.5822, 73.6819, 'Aesthetic iced latte', '₹₹', 'Lakeside coffee, a café regulars return to.', 1],
  ['nt', 'Natraj Dining Hall', 'eat', 24.572, 73.6996, 'Rajasthani thali', '₹', 'Unlimited veg thali, simple and local.', 1],
  ['ed', 'Café Edelweiss', 'eat', 24.5802, 73.6824, 'Bakery & brunch', '₹₹', 'Bakery café near Gangaur Ghat.', 1],
  ['ll', 'The Lake Palace', 'stay', 24.5754, 73.6801, 'Palace on water', '₹₹₹₹', 'Floating white marble palace hotel.', 1],
  ['lp', 'The Leela Palace', 'stay', 24.5782, 73.6772, 'Lake view suites', '₹₹₹₹', 'Luxury stay on the Pichola shore.', 1],
  ['uv', 'Oberoi Udaivilas', 'stay', 24.5772, 73.6725, 'Domes & pools', '₹₹₹₹', 'Resort palace with peacocks and private pools.', 1],
  ['zo', 'Zostel Udaipur', 'stay', 24.5838, 73.683, 'Backpacker hostel', '₹', 'Social hostel in the old city for solo travellers.', 1],
  ['bv', 'Badi Lake villas', 'stay', 24.6202, 73.6435, 'Group villa', '₹₹₹', 'Private pool villas near Badi Lake. Ideal for friend groups.', 1],
  ['pb', 'Pichola Boat Ride', 'quest', 24.5790, 73.6830, 'Sunset ride', '₹400', 'Boat from Lal Ghat past Jag Mandir.', 0],
  ['fb', 'Fateh Sagar Boating', 'quest', 24.6005, 73.6790, 'Nehru Island', '₹150', 'Speedboats and rowboats from the Moti Magri side.', 0],
  ['rp', 'Karni Mata Ropeway', 'quest', 24.5800, 73.6720, 'City from above', '₹130', 'Short ropeway up Machla Magra for a full lake view.', 0],
  ['bl', 'Hot air balloon zone', 'quest', 24.6140, 73.6650, 'Dawn flight', '₹₹₹', 'Morning balloon flights, season dependent. Confirm launch site.', 0],
  ['bb', 'Badi Lake quiet shore', 'gem', 24.6215, 73.6410, 'Zero crowd', 'Free', 'Calm shore 12 km out. Go at golden hour.', 0],
  ['bu', 'Bahubali Hills trek', 'gem', 24.6277, 73.618, 'Sunrise trek', 'Free', 'Easy hill trail, empty before 8am.', 1],
  ['dt', 'Doodh Talai & Karni garden', 'gem', 24.5667, 73.6803, 'Sunset spot', 'Free', 'Sunset point most tour buses miss.', 0],
  ['ev1', 'Christmas rooftop night', 'event', 24.5809, 73.6809, 'Dec 24 · DJ', '₹1,200', 'Rooftop party over the old city.', 0],
  ['ev2', "New Year's Eve on the ghat", 'event', 24.5815, 73.6826, 'Dec 31 · Live band', '₹2,500', 'Countdown with the palace lit behind you.', 0],
  ['ev3', 'Acoustic night', 'event', 24.5985, 73.6740, 'Fridays · Free', 'Free', 'Open mic by Fateh Sagar.', 0]
];

const NEWS = ['ev2', 'bl', 'jg', 'pb', 'sb'];

const OFFERS = [
  ['20%', 'Sunset boat ride', 'Pichola operators · Mon–Thu'],
  ['Free', 'Dessert with any thali', 'Natraj Dining Hall · show this screen'],
  ['₹500', 'Off group villa, 3 nights+', 'Badi Lake villas · ask on WhatsApp'],
  ['2 for 1', 'Lattes before 11am', "Jheel's Ginger Coffee Bar"]
];

/* Typical dates, repeated every year. [name, [m,d] start, [m,d] end, blurb] */
const EVENTS = [
  ['Shilpgram Utsav (winter arts fair)', [12, 21], [12, 30], 'Folk stages, craft huts, street food'],
  ['Christmas Eve rooftop', [12, 24], [12, 24], 'DJ and dinner, old city'],
  ["New Year's Eve", [12, 31], [12, 31], 'Ghat countdown and rooftop parties'],
  ['Makar Sankranti kites', [1, 14], [1, 14], 'Rooftops fill with kites'],
  ['Mewar Festival', [3, 25], [4, 2], 'Spring festival and Gangaur procession']
];
