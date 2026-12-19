// Section 13: Market sizing. 30 original questions: L1 simple, L2 multi-step, L3 ends in a business recommendation.
// Solution trees: [label, value, op, children] or a leaf [label, value]. op is "×", "+" or "÷" (exactly 2 children).
// Tests check every parent against its children (within 1%). Inputs other than FACTS are assumptions, stated as such.

// "Know your numbers": figures worth memorising, with sources (checked December 2026).
export const FACTS = [
  { key: "canada", label: "Canada population", value: 41_500_000, show: "≈ 41.5 million",
    note: "41,472,081 on January 1, 2026 (preliminary estimate)", src: "Statistics Canada, The Daily, March 18, 2026" },
  { key: "kingston", label: "Kingston (city) population", value: 132_500, show: "≈ 132,500",
    note: "132,485 in the 2021 Census; about 172,500 in the wider Kingston CMA", src: "City of Kingston, 2021 Census summary" },
  { key: "queens", label: "Queen's University full-time students", value: 28_500, show: "≈ 28,500",
    note: "28,561 full-time students in 2025-26, about 21,200 of them undergraduates", src: "Queen's University 2025-26 enrolment report" },
  { key: "queensUg", label: "Queen's undergraduates", value: 21_200, show: "≈ 21,200",
    note: "Full-time undergraduate (first-degree) students, 2025-26", src: "Queen's University 2025-26 enrolment report" },
];

export const SIZING_CHECK = [
  "Clarified the question (scope, geography, time period, units)",
  "Chose top-down or bottom-up, and said why",
  "Stated assumptions out loud, with round numbers",
  "Clean math, shown step by step",
  "Sanity check (does the number make sense?)",
  "Gave a clear final number",
];

const S = (id, q, approach, clarify, tree, answer, sanity, rec) => ({ id, q, approach, clarify, tree, answer, sanity, rec });
const L = (label, value) => [label, value];
const N = (label, value, op, children) => [label, value, op, children];

const L1 = [
  S("qcoffee", "How many cups of coffee do Queen's full-time students buy on a typical weekday?", "Bottom-up",
    [["Only coffee bought, not made at home?", "Yes, bought cups."], ["Which students?", "Full-time students: about 28,500."]],
    N("Cups per weekday", 14250, "×", [L("Full-time students", 28500), L("Share who buy coffee daily", 0.5), L("Cups per buyer", 1)]),
    "About 14,000 cups a day.", "About one cup for every two students: plausible for a campus with many cafés."),
  S("qpizza", "How many pizzas do Queen's full-time students order in a week?", "Bottom-up",
    [["Ordered delivery or pickup only?", "Yes, from restaurants."], ["One pizza shared?", "Assume one pizza feeds about 4 students per week on average."]],
    N("Pizzas per week", 7125, "×", [L("Full-time students", 28500), L("Pizzas per student per week", 0.25)]),
    "About 7,000 pizzas a week.", "That's about 1,000 a day across Kingston's pizza places, which sounds reasonable."),
  S("kgnhouseholds", "How many households are there in Kingston?", "Top-down",
    [["City or wider area?", "The city: about 132,500 people."], ["Average household size?", "Use about 2.3 people per household."]],
    N("Households", 57600, "÷", [L("Kingston population", 132500), L("People per household", 2.3)]),
    "About 58,000 households.", "A student-heavy city has smaller households, so dividing by ~2.3 makes sense."),
  S("canphones", "How many people in Canada own a smartphone?", "Top-down",
    [["All ages?", "Yes, total population."], ["Ownership rate?", "Assume about 85%, since young children don't have phones."]],
    N("Smartphone owners", 35275000, "×", [L("Canada population", 41500000), L("Share who own one", 0.85)]),
    "About 35 million.", "Most adults and teens own one; young children and some seniors don't."),
  S("qstream", "How many hours of streaming video do Queen's full-time students watch in a week?", "Bottom-up",
    [["All streaming services?", "Yes."], ["Assumptions?", "Assume 80% stream, about 7 hours a week each."]],
    N("Hours per week", 159600, "×", [L("Full-time students", 28500), L("Share who stream", 0.8), L("Hours per streamer per week", 7)]),
    "About 160,000 hours a week.", "One hour a day per streamer is conservative, which is fine for a rough estimate."),
  S("qbooks", "How many textbooks do Queen's undergraduates buy in one term?", "Bottom-up",
    [["New and used?", "Both count."], ["Courses per term?", "About 5."]],
    N("Textbooks per term", 42400, "×", [L("Undergraduates", 21200), L("Courses per term", 5), L("Share of courses where a book is bought", 0.4)]),
    "About 42,000 textbooks a term.", "About 2 books per student per term, since many courses use free or online materials."),
  S("kgndogs", "How many dogs live in Kingston?", "Bottom-up",
    [["Pets only, not shelters?", "Yes, household dogs."], ["Households?", "About 57,600 (132,500 ÷ 2.3)."]],
    N("Dogs", 17280, "×", [L("Households", 57600), L("Share with a dog", 0.25), L("Dogs per dog-owning household", 1.2)]),
    "About 17,000 dogs.", "Roughly one dog for every 8 people, plausible for a mid-sized city."),
  S("kgncafes", "How many cafés are there in Kingston?", "Top-down (supply side)",
    [["Chains and independents?", "Both."], ["Assumption?", "About one café per 2,500 residents."]],
    N("Cafés", 53, "÷", [L("Kingston population", 132500), L("Residents per café", 2500)]),
    "About 50 cafés.", "Check: 50 cafés × 300 cups a day = 15,000 cups, close to the student estimate alone, so maybe a bit low."),
  S("kgnbus", "How many bus rides are taken in Kingston on a weekday?", "Bottom-up",
    [["City buses only?", "Yes."], ["Assumptions?", "About 10% of residents ride on a weekday, 2 trips each."]],
    N("Rides per weekday", 26500, "×", [L("Kingston population", 132500), L("Share who ride on a weekday", 0.1), L("Trips per rider", 2)]),
    "About 26,500 rides.", "Students make up a big share of riders, so 10% could be conservative."),
  S("qfirstyear", "How many first-year Queen's students live in residence?", "Top-down",
    [["Undergraduates only?", "Yes: about 21,200."], ["Assumptions?", "Assume equal-sized years over 4 years, and 90% of first-years live in residence."]],
    N("First-years in residence", 4770, "×", [N("First-year students", 5300, "÷", [L("Undergraduates", 21200), L("Years of study", 4)]), L("Share in residence", 0.9)]),
    "About 4,800 students.", "First-year classes are often bigger than later years, so this may be slightly low."),
];

const L2 = [
  S("qcafe-rev", "What's the annual revenue of all coffee sold to Queen's full-time students?", "Bottom-up",
    [["Academic year only?", "Yes: about 30 weeks of classes, 5 days a week."], ["Average price?", "About $4 a cup."]],
    N("Annual revenue ($)", 8550000, "×", [
      N("Cups per year", 2137500, "×", [N("Daily coffee buyers", 14250, "×", [L("Full-time students", 28500), L("Share who buy daily", 0.5)]), L("Cups per buyer per day", 1), L("Days (5 × 30 weeks)", 150)]),
      L("Price per cup ($)", 4)]),
    "About $8.5 million a year.", "About $300 per student per year: one coffee every other day. Plausible."),
  S("canjackets", "What's the annual market for winter jackets in Canada?", "Bottom-up (replacement cycle)",
    [["Value or units?", "Value, in dollars."], ["Assumptions?", "90% of people own one, replaced every 4 years, $150 on average."]],
    N("Market ($)", 1400625000, "×", [
      N("Jackets bought per year", 9337500, "×", [L("Canada population", 41500000), L("Share who own one", 0.9), L("Replaced per year (1 ÷ 4 years)", 0.25)]),
      L("Average price ($)", 150)]),
    "About $1.4 billion a year.", "About $34 per Canadian per year, which seems reasonable for a cold country."),
  S("kgnbarbers", "How many barbers and hairstylists work in Kingston?", "Demand ÷ capacity",
    [["Full-time equivalents?", "Yes."], ["Assumptions?", "8 haircuts per person a year; 8 cuts a day, 250 working days."]],
    N("Hairstylists", 530, "÷", [
      N("Haircuts per year", 1060000, "×", [L("Kingston population", 132500), L("Haircuts per person per year", 8)]),
      N("Haircuts per stylist per year", 2000, "×", [L("Cuts per day", 8), L("Working days", 250)])]),
    "About 500 hairstylists.", "About one per 250 people. Some residents get haircuts outside Kingston, so it could be a little lower."),
  S("kgngas", "How many gas stations are in Kingston?", "Demand ÷ capacity",
    [["Cars only?", "Yes, household cars."], ["Assumptions?", "1.5 cars per household; one fill-up a week; a station handles 150 fill-ups a day."]],
    N("Gas stations", 82, "÷", [
      N("Fill-ups per week", 86400, "×", [L("Households", 57600), L("Cars per household", 1.5), L("Fill-ups per car per week", 1)]),
      N("Fill-ups per station per week", 1050, "×", [L("Fill-ups per day", 150), L("Days", 7)])]),
    "About 80 gas stations.", "Electric cars and commuters filling up elsewhere would lower this a bit."),
  S("kgnbubbletea", "What's the annual bubble tea market in Kingston?", "Bottom-up",
    [["Revenue?", "Yes, dollars per year."], ["Assumptions?", "30% of residents drink it, twice a month, $6 a drink."]],
    N("Market ($)", 5724000, "×", [
      N("Drinks per year", 954000, "×", [N("Bubble tea drinkers", 39750, "×", [L("Kingston population", 132500), L("Share who drink it", 0.3)]), L("Drinks per drinker per year", 24)]),
      L("Price ($)", 6)]),
    "About $5.7 million a year.", "If a shop sells ~$800K a year, that supports about 7 shops: plausible."),
  S("kgnpiano", "How many piano tuners are there in Kingston?", "Demand ÷ capacity",
    [["Assumptions?", "5% of households own a piano, tuned once a year; a tuner does 4 a day, 250 days a year."]],
    N("Piano tuners", 2.88, "÷", [
      N("Tunings per year", 2880, "×", [L("Households", 57600), L("Share with a piano", 0.05), L("Tunings per piano per year", 1)]),
      N("Tunings per tuner per year", 1000, "×", [L("Per day", 4), L("Days", 250)])]),
    "About 3 piano tuners.", "Many pianos are rarely tuned, so a few part-time tuners also makes sense."),
  S("qslices", "How many pizza slices do Queen's full-time students eat in a school year?", "Bottom-up",
    [["All sources (delivery, campus, parties)?", "Yes."], ["Assumptions?", "2 slices a week per student, 30 weeks."]],
    N("Slices per year", 1710000, "×", [L("Full-time students", 28500), L("Slices per student per week", 2), L("Weeks", 30)]),
    "About 1.7 million slices.", "That's ~213,750 pizzas at 8 slices each, about 7,000 a week, consistent with the pizza estimate."),
  S("kgnsnow", "What's the market for residential snow removal services in Kingston?", "Bottom-up",
    [["Driveway clearing services only?", "Yes, seasonal contracts."], ["Assumptions?", "60% of households live in houses; 20% of those hire a service; $400 a season."]],
    N("Market ($)", 2764800, "×", [
      N("Households hiring", 6912, "×", [N("Houses", 34560, "×", [L("Households", 57600), L("Share in houses", 0.6)]), L("Share who hire", 0.2)]),
      L("Price per season ($)", 400)]),
    "About $2.8 million a season.", "About 6,900 contracts; at ~100 driveways per operator that's ~70 operators, plausible."),
  S("kgngym", "What's the annual revenue of gyms in Kingston?", "Bottom-up",
    [["Paid memberships only?", "Yes."], ["Assumptions?", "80% of residents are adults; 15% of adults have a membership at $50 a month."]],
    N("Revenue ($)", 9540000, "×", [
      N("Members", 15900, "×", [N("Adults", 106000, "×", [L("Kingston population", 132500), L("Share adults", 0.8)]), L("Share with membership", 0.15)]),
      L("Monthly fee ($)", 50), L("Months", 12)]),
    "About $9.5 million a year.", "Students using the campus gym aren't counted, which is right for paid memberships."),
  S("canweddings", "How many weddings happen in Canada each year?", "Top-down (population cohort)",
    [["Assumptions?", "People live about 80 years; about half of people marry once."]],
    N("Weddings per year", 129688, "÷", [
      N("People marrying per year", 259375, "×", [N("People per age cohort", 518750, "÷", [L("Canada population", 41500000), L("Life expectancy (years)", 80)]), L("Share who marry", 0.5)]),
      L("People per wedding", 2)]),
    "About 130,000 weddings a year.", "Many couples don't marry, so the real number may be lower. Saying so is a good sanity check."),
];

const L3 = [
  S("hala-library", "Should Hala Coffee open a café inside a Queen's library? Size the opportunity, then recommend.", "Bottom-up",
    [["Costs?", "Rent $120,000 a year; staff $150,000 a year; coffee costs 37.5% of revenue."], ["Competition?", "An existing café is nearby; Hala would expect about 30% of library coffee sales."], ["Days open?", "About 150 days a year."]],
    N("Hala revenue ($)", 410400, "×", [
      N("Library coffee market ($)", 1368000, "×", [
        N("Cups per day", 2280, "×", [N("Library visitors per day", 11400, "×", [L("Full-time students", 28500), L("Share visiting the library daily", 0.4)]), L("Share buying coffee", 0.2)]),
        L("Price ($)", 4), L("Days open", 150)]),
      L("Hala share", 0.3)]),
    "About $410,000 of revenue for Hala.", "2,280 cups a day across two cafés is busy but realistic for a large library.",
    { check: ["Profit: $410K − $120K − $150K − $154K ≈ −$13.5K", "Break-even share ≈ 31.6% (fixed $270K ÷ 62.5% margin = $432K)", "Answer: no at 30%; yes if rent falls or share rises (e.g. exclusivity)", "Next step: negotiate rent / exclusivity"],
      sample: "At a 30% share, Hala earns about $410K of revenue: after rent, staff and coffee costs ($154K) it loses about $13.5K a year. It needs about $432K of revenue, a 31.6% share, to break even. I'd only open if the university offers exclusivity or lower rent; ask for both before committing.",
      calc: [["Profit", "410400 - 120000 - 150000 - 410400*0.375", -13500], ["Break-even revenue", "270000/0.625", 432000], ["Break-even share %", "432000/1368000*100", 31.58]] }),
  S("wonder-bikeshare", "Should Wonderland Bikes launch a bike subscription for Queen's students? Size it, then recommend.", "Bottom-up",
    [["Price?", "$40 a month, for the 8-month school year."], ["Costs?", "Each bike costs $400 and lasts 2 years; operations cost $100,000 a year."], ["Adoption?", "20% of students are interested; 30% of them would sign up."]],
    N("Annual revenue ($)", 547200, "×", [
      N("Subscribers", 1710, "×", [L("Full-time students", 28500), L("Share interested", 0.2), L("Share who sign up", 0.3)]),
      L("Monthly price ($)", 40), L("Months", 8)]),
    "About $550,000 a year.", "1,710 subscribers is ~6% of students, realistic for a campus service.",
    { check: ["Bike cost per year: 1,710 × $200 = $342K", "Profit ≈ $547K − $342K − $100K ≈ $105K", "Answer: yes, start with a pilot", "Risks: theft, winter demand"],
      sample: "Yes, as a pilot: about $547K of revenue against $342K of bike costs (1,710 × $400 ÷ 2 years) and $100K of operations leaves about $105K a year. Risks are theft and low winter demand, so start with a few hundred bikes and track sign-ups.",
      calc: [["Bike cost per year", "1710*400/2", 342000], ["Profit", "547200 - 342000 - 100000", 105200]] }),
  S("bouncy-campus", "Should Bouncy Snacks sell protein bars through Canadian university gyms? Size it, then recommend.", "Bottom-up",
    [["Number of students?", "Assume about 1 million full-time university students in Canada."], ["Economics?", "$3 a bar; Bouncy could reach a 10% share with 30% margins; vending setup costs $500,000."], ["Usage?", "25% use a campus gym and buy one bar a week over 30 weeks."]],
    N("Market ($)", 22500000, "×", [
      N("Bars per year", 7500000, "×", [L("University students (given)", 1000000), L("Share using a campus gym", 0.25), L("Bars per week", 1), L("Weeks", 30)]),
      L("Price ($)", 3)]),
    "About $22.5 million market.", "About $22 per student per year: a few bars a month. Reasonable.",
    { check: ["Bouncy revenue: 10% = $2.25M", "Profit: 30% = $675K a year", "Payback on $500K < 1 year", "Answer: yes; pilot with a few universities"],
      sample: "Yes: a 10% share of the $22.5M market is $2.25M of revenue and about $675K of profit, so the $500K setup pays back in under a year. Start with 3–5 universities to prove sales per machine before a national rollout.",
      calc: [["Bouncy revenue", "22500000*0.1", 2250000], ["Profit", "2250000*0.3", 675000], ["Payback (years)", "500000/675000", 0.74]] }),
  S("kgn-rideshare", "Should a ride-hailing company launch in Kingston? Size it, then recommend.", "Bottom-up",
    [["Assumptions?", "15% of residents would use it, 4 rides a month, $15 average fare."], ["Company economics?", "It keeps 25% of fares; local operating costs are $2 million a year."]],
    N("Annual fares ($)", 14310000, "×", [
      N("Rides per year", 954000, "×", [N("Users", 19875, "×", [L("Kingston population", 132500), L("Share who'd use it", 0.15)]), L("Rides per user per year", 48)]),
      L("Average fare ($)", 15)]),
    "About $14.3 million of fares a year.", "About 2,600 rides a day for a city of 132,500, plausible with students.",
    { check: ["Company revenue = 25% × $14.3M ≈ $3.58M", "Profit ≈ $1.58M after $2M costs", "Answer: yes, if competition and regulation allow", "Risk: driver supply in winter / summer when students leave"],
      sample: "Yes: fares of about $14.3M a year give the company about $3.6M, or $1.6M of profit after $2M of local costs. Check local regulations and driver supply first, and plan for lower demand in summer when students leave.",
      calc: [["Company revenue", "14310000*0.25", 3577500], ["Profit", "3577500 - 2000000", 1577500]] }),
  S("guerrilla-queens", "Should Guerrilla Gym open a small gym near Queen's? Size it, then recommend.", "Bottom-up",
    [["Who would join?", "30% of students use gyms; 25% of them don't want the campus gym; Guerrilla could win 40% of those."], ["Price?", "$35 a month for 10 months."], ["Costs?", "$250,000 a year to run; $400,000 to open; the owner wants payback within 5 years."]],
    N("Annual revenue ($)", 299250, "×", [
      N("Members", 855, "×", [L("Full-time students", 28500), L("Share using gyms", 0.3), L("Share avoiding campus gym", 0.25), L("Guerrilla share", 0.4)]),
      L("Monthly fee ($)", 35), L("Months", 10)]),
    "About $300,000 of revenue.", "855 members is a typical small gym, so the size seems right.",
    { check: ["Profit ≈ $299K − $250K ≈ $49K", "Payback ≈ 8 years vs. 5-year target", "Answer: no, unless it can add non-student members or cut costs", "Next: test demand from residents too"],
      sample: "No, as planned: about $300K of revenue leaves only ~$49K of profit, an 8-year payback vs. the 5-year target. It could work if it also attracts non-student members in summer or opens for less; I'd survey nearby residents before deciding.",
      calc: [["Profit", "299250 - 250000", 49250], ["Payback (years)", "400000/49250", 8.12]] }),
  S("textbook-app", "A student team wants to build a textbook resale app for Queen's. Size the revenue, then recommend.", "Bottom-up",
    [["How does it make money?", "A 10% fee on each sale."], ["Assumptions?", "10 courses a year; 40% need a book; 30% of those books get resold through the app at $60 on average."], ["Costs?", "$50,000 to build, $30,000 a year of marketing."]],
    N("App revenue ($)", 152640, "×", [
      N("Resale value ($)", 1526400, "×", [
        N("Books resold", 25440, "×", [N("Books needed", 84800, "×", [L("Undergraduates", 21200), L("Courses per year", 10), L("Share needing a book", 0.4)]), L("Share resold via app", 0.3)]),
        L("Average price ($)", 60)]),
      L("Fee", 0.1)]),
    "About $150,000 a year.", "About $7 per undergraduate per year in fees: small but realistic.",
    { check: ["Profit ≈ $153K − $30K ≈ $123K a year", "Build cost pays back in < 1 year", "Answer: worth building as a small venture; expand to other universities to grow", "Risks: competition from free groups, digital textbooks"],
      sample: "Worth building: about $153K a year in fees against $30K of marketing means the $50K build pays back in about 5 months. The bigger risks are free online resale groups and the shift to digital textbooks, so prove adoption at Queen's, then expand to other universities.",
      calc: [["Profit", "152640 - 30000", 122640], ["Payback (months)", "50000/122640*12", 4.89]] }),
  S("mart-ev", "Should Treasure Mart install EV chargers in its parking lot? Size it, then recommend.", "Bottom-up",
    [["Assumptions?", "Kingston has ~86,400 household cars; 5% are EVs; 20% of EVs charge publicly once a week."], ["Share and margin?", "Treasure Mart would get 10% of public sessions at $12 of margin each."], ["Cost?", "$200,000 for the chargers."]],
    N("Annual charging margin ($)", 53914, "×", [
      N("Treasure Mart sessions", 4493, "×", [N("Public sessions per year", 44928, "×", [N("EVs", 4320, "×", [L("Household cars", 86400), L("Share EV", 0.05)]), L("Share charging publicly weekly", 0.2), L("Weeks", 52)]), L("Treasure Mart share", 0.1)]),
      L("Margin per session ($)", 12)]),
    "About $54,000 a year of charging margin.", "About 12 sessions a day: modest, but EV numbers are growing.",
    { check: ["Payback ≈ $200K ÷ $54K ≈ 3.7 years", "Extra benefit: drivers shop while charging", "Answer: yes, start with a few chargers", "Risk: EV adoption pace"],
      sample: "Yes, modestly: about $54K a year of charging margin pays back the $200K in about 3.7 years, before counting the groceries drivers buy while they charge. Start with a few chargers and add more as EV adoption grows.",
      calc: [["Payback (years)", "200000/53914", 3.71]] }),
  S("garage-bay", "A Kingston garage is turning customers away in tire-change season. Should it add a second bay? Size demand, then recommend.", "Bottom-up",
    [["Assumptions?", "~86,400 household cars; 50% switch between winter and summer tires (2 changes a year); the garage could win 5% of changes."], ["Capacity?", "Each bay does 2,000 changes a year; the current bay is full."], ["Economics?", "$50 of margin per change; a new bay costs $150,000."]],
    N("Garage demand (changes)", 4320, "×", [L("Household cars", 86400), L("Share switching tires", 0.5), L("Changes per year", 2), L("Garage share", 0.05)]),
    "About 4,300 tire changes of demand.", "That's more than double the current bay's 2,000, matching the fact that it turns customers away.",
    { check: ["Demand 4,320 vs. current capacity 2,000", "Second bay adds 2,000 changes → +$100K margin", "Payback ≈ 1.5 years", "Answer: yes, add the bay"],
      sample: "Yes, add the bay: demand is about 4,300 changes a year, so a second bay's 2,000 changes would fill and add about $100K of margin, paying back the $150K in about 1.5 years. Demand is seasonal, so use the bay for other services off-season.",
      calc: [["Extra margin", "2000*50", 100000], ["Payback (years)", "150000/100000", 1.5]] }),
  S("solar-kingston", "Should Eternal Sunshine Solar target Kingston homeowners? Size the market, then recommend.", "Bottom-up",
    [["Assumptions?", "~34,560 houses; 40% have suitable roofs; 2% of those install solar each year at $20,000."], ["Share?", "Eternal Sunshine could win 25% of installs."], ["Capacity?", "One crew handles about 80 installs a year."]],
    N("Eternal Sunshine revenue ($)", 1382400, "×", [
      N("Market ($)", 5529600, "×", [N("Installs per year", 276.48, "×", [N("Suitable houses", 13824, "×", [L("Houses", 34560), L("Share with suitable roofs", 0.4)]), L("Annual adoption", 0.02)]), L("Price ($)", 20000)]),
      L("Share", 0.25)]),
    "About $1.4 million a year for Eternal Sunshine.", "About 69 installs a year: fits within one crew's capacity.",
    { check: ["Installs for the company ≈ 69 a year", "Fits one crew (80 a year)", "Answer: yes, enter with one crew", "Risks: incentives / rebates changing, winter season"],
      sample: "Yes: about 69 installs a year (≈ $1.4M) fits a single crew of 80 installs. Start with one crew and partner with local roofers for leads. The main risk is changes in government incentives, which drive adoption.",
      calc: [["Company installs", "276.48*0.25", 69.12]] }),
  S("campus-pantry", "Harbour Food Bank is considering a campus food pantry for Queen's students. Size the need, then recommend.", "Bottom-up",
    [["Assumptions to use?", "Assume 20% of full-time students face food insecurity and 30% of them would use a pantry, twice a month for 8 months."], ["Cost?", "About $15 of food per visit."], ["Budget?", "$150,000 a year."]],
    N("Annual food cost ($)", 410400, "×", [
      N("Visits per year", 27360, "×", [N("Users", 1710, "×", [L("Full-time students", 28500), L("Share food-insecure (assumption)", 0.2), L("Share who'd use it", 0.3)]), L("Visits per month", 2), L("Months", 8)]),
      L("Food cost per visit ($)", 15)]),
    "About $410,000 a year of food.", "About $240 per user per year: two modest grocery top-ups a month.",
    { check: ["Budget covers ≈ 37% of need ($150K ÷ $410K)", "Answer: launch, but partner to close the gap", "Partners: student government, university, grocery donations", "Prioritise / measure use in the first term"],
      sample: "Launch it, but with partners: the full need is about $410K a year and the budget covers only about 37%. Partner with the student government and the university, and seek grocery donations; in the first term, track actual use to refine the estimate.",
      calc: [["Share of need covered %", "150000/410400*100", 36.55]] }),
];

export const SIZING = {
  id: "sizing", n: 13, group: "cons", title: "Market sizing", short: "SIZING", kind: "set",
  src: "Original estimation questions; Canada, Kingston and Queen's figures from Statistics Canada, the City of Kingston and Queen's University",
  blurb: "5-minute estimates with a scratchpad, a checklist, and a sample solution as a tree. Level 3 ends in a recommendation.",
  treasure: { name: "Sea chart", sprite: "seachart" },
  levelNames: ["One step", "Multi-step", "Size, then recommend"],
  levels: [{ items: L1 }, { items: L2 }, { items: L3 }],
};

export function sizingStages(it, T) {
  const stages = [{
    label: "Estimate", area: "Market sizing", prompt: it.q,
    task: "Clarify, pick an approach, state assumptions and work it out on the scratchpad. Talk out loud.",
    clarify: it.clarify, secs: T.sizing, scratch: true, check: SIZING_CHECK,
    sample: `${it.approach}. ${it.answer} Sanity check: ${it.sanity}`, tree: it.tree,
  }];
  if (it.rec) stages.push({
    label: "Recommendation", area: "Recommendation", prompt: "Now, what do you recommend to the client?",
    task: "Answer first, then the numbers behind it, then risks and next steps.",
    secs: T.caseRec, check: it.rec.check, sample: it.rec.sample,
  });
  return stages;
}
