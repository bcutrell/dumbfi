// Everything the player reads: assets, legends, strategies, moves and headlines.
// Market numbers live in data.js.

export const ASSETS = {
  stocks: { name: 'Stocks', blurb: 'The S&P 500. 500 big American companies in a trench coat.' },
  tech: { name: 'Tech', blurb: 'The Nasdaq. Bigger ups, bigger downs, more hoodies.' },
  bonds: { name: 'Bonds', blurb: 'Long-term US Treasuries. You lend the government money, slowly.' },
  gold: { name: 'Gold', blurb: 'Shiny rock. Pays no dividends. Never calls you back.' },
  oil: { name: 'Oil', blurb: 'One barrel of crude. Smelly, moody, occasionally priceless.' },
  cash: { name: 'Cash', blurb: 'Treasury bills. A mattress that pays a little interest.' },
};
export const ASSET_IDS = Object.keys(ASSETS);

export const LEGENDS = {
  buffett: {
    name: 'Warren Buffett',
    tag: 'The Oracle',
    blurb: 'Buys good companies. Drinks soda. Waits.',
    how: 'You race the real Berkshire Hathaway share price.',
    series: 'berkshire',
  },
  dalio: {
    name: 'Ray Dalio',
    tag: 'The Weatherman',
    blurb: 'Owns a bit of everything, so rain or shine is fine.',
    how: 'You race his published All Weather recipe: 30% stocks, 55% Treasuries, 7.5% gold, 7.5% commodities (we use oil). His actual fund is private.',
    mix: { stocks: 0.3, bonds: 0.4, mediumBonds: 0.15, gold: 0.075, oil: 0.075 },
  },
  bogle: {
    name: 'Jack Bogle',
    tag: 'The Haystack',
    blurb: 'Skip the needle. Buy the haystack. Take a nap.',
    how: 'You race the Vanguard 500 index fund he created, with zero trades.',
    series: 'stocks',
  },
  wood: {
    name: 'Cathie Wood',
    tag: 'The Futurist',
    blurb: 'Robots, rockets, genomes. Buckle up.',
    how: 'You race the real ARK Innovation ETF. It launched in late 2014, so older years are locked.',
    series: 'ark',
    firstYear: 2015,
  },
  monkey: {
    name: 'Dart Monkey',
    tag: 'The Professional',
    blurb: 'Throws a dart each month. Beats more experts than experts like to admit.',
    how: 'You race an actual random number generator in a monkey suit.',
    random: true,
  },
};

export const STRATEGIES = {
  classic: {
    name: 'The Classic',
    blurb: 'The beige sedan of portfolios.',
    weights: { stocks: 0.6, bonds: 0.4 },
  },
  index: {
    name: 'Index & Chill',
    blurb: 'All stocks. No thoughts.',
    weights: { stocks: 1 },
  },
  techbro: {
    name: 'Tech Bro',
    blurb: 'Mostly Nasdaq. Vest sold separately.',
    weights: { tech: 0.8, stocks: 0.2 },
  },
  bunker: {
    name: 'The Bunker',
    blurb: 'Gold, cash, bonds and canned beans.',
    weights: { gold: 0.4, cash: 0.3, bonds: 0.3 },
  },
  sampler: {
    name: 'The Sampler',
    blurb: 'A little of everything, like a buffet plate.',
    weights: { stocks: 0.25, tech: 0.15, bonds: 0.2, gold: 0.15, oil: 0.1, cash: 0.15 },
  },
};

// A move shifts `amount` of the whole portfolio into `to`, taken from `from`
// (or from everything else). Doubling down doubles the amount.
export const MOVES = {
  dip: { name: 'Buy Stocks', amount: 0.25, to: 'stocks', blurb: 'Move 25% into stocks.' },
  nerds: { name: 'Back the Nerds', amount: 0.25, to: 'tech', blurb: 'Move 25% into tech.' },
  boring: { name: 'Get Boring', amount: 0.25, to: 'bonds', blurb: 'Move 25% into bonds.' },
  shiny: { name: 'Shiny Rocks', amount: 0.25, to: 'gold', blurb: 'Move 25% into gold.' },
  goo: { name: 'Black Goo', amount: 0.25, to: 'oil', blurb: 'Move 25% into oil.' },
  panic: {
    name: 'PANIC!',
    amount: 0.5,
    to: 'cash',
    from: ['stocks', 'tech', 'oil'],
    blurb: 'Sell up to 50% in risky stuff for cash.',
  },
  yolo: { name: 'YOLO', amount: 0.5, to: 'tech', blurb: 'Move 50% into tech. Tell no one.' },
  reset: { name: 'Rebalance', reset: true, blurb: 'Go back to your starting mix.' },
  hold: { name: 'Do Nothing', hold: true, blurb: 'Touch grass. Free of charge.' },
};

// Twelve headlines per year, January to December. Each one was public in the
// first few days of its month at the latest, so nobody is handed the future.
// The three moves are dealt with it; "Do Nothing" is always available.
const h = (text, sub, ...moves) => ({ text, sub, moves });

export const YEARS = {
  1987: {
    name: 'Black Monday',
    blurb: 'Big hair, bigger drop.',
    icon: 'panic',
    headlines: [
      h('Dow ends 1986 near 1,900', 'The bull market is in its fifth year.', 'dip', 'nerds', 'boring'),
      h('Dow tops 2,000 for first time', 'Suspenders sell out nationwide.', 'dip', 'nerds', 'panic'),
      h('Six nations agree to steady the dollar', 'They signed it at the Louvre. Fancy.', 'boring', 'shiny', 'dip'),
      h('US to hit Japan electronics with 100% tariffs', 'It is a fight over computer chips.', 'nerds', 'shiny', 'reset'),
      h('Bonds battered as dollar slides', 'Boring assets having a very exciting time.', 'boring', 'shiny', 'panic'),
      h('Volcker to leave Fed, Greenspan named', 'The tall one is out.', 'boring', 'dip', 'goo'),
      h('Reagan in Berlin: "Tear down this wall"', 'Stocks are up again, by the way.', 'dip', 'nerds', 'reset'),
      h('Dow closes above 2,500', 'It was 2,000 in January.', 'yolo', 'panic', 'dip'),
      h('Dow hits record 2,722', 'Your barber has a stock tip.', 'dip', 'panic', 'reset'),
      h('Fed lifts discount rate to 6%', 'Borrowing gets pricier. Stocks look a bit dizzy.', 'boring', 'panic', 'dip'),
      h('BLACK MONDAY: Dow plunges 22.6% in a day', 'October 19 is the worst day ever. Phones are melting.', 'panic', 'dip', 'boring'),
      h('White House and Congress reach deficit deal', 'Markets are still picking up their papers.', 'dip', 'nerds', 'reset'),
    ],
  },
  1999: {
    name: 'Dot-Com Mania',
    blurb: 'Add ".com". Collect money.',
    icon: 'yolo',
    headlines: [
      h('Euro arrives: 11 nations, one currency', 'Coins and bills come later.', 'dip', 'nerds', 'shiny'),
      h('Brazil lets its currency float. It sinks.', 'Investors look nervously at the map.', 'panic', 'dip', 'boring'),
      h('Oil stuck near $12 a barrel', 'Cheap gas. Sad Texans.', 'goo', 'nerds', 'boring'),
      h('Dow closes above 10,000 for first time', 'Commemorative hats are handed out.', 'dip', 'panic', 'goo'),
      h('Dow hits 11,000, weeks after 10,000', 'The hats are already out of date.', 'yolo', 'dip', 'reset'),
      h('Britain to sell about half its gold', 'Announced in advance, for maximum suspense.', 'shiny', 'panic', 'nerds'),
      h('Fed raises rates a quarter point', 'Everyone keeps day-trading anyway.', 'boring', 'nerds', 'dip'),
      h('Gold sinks to 20-year low', 'Pirates hardest hit.', 'shiny', 'goo', 'nerds'),
      h('Fed raises rates again', 'It worries the job market is too good.', 'panic', 'boring', 'dip'),
      h('Central banks cap gold sales, gold soars', 'Shiny rock makes surprise comeback.', 'shiny', 'nerds', 'dip'),
      h('Microsoft and Intel join the Dow', 'The nerds have been let into the club.', 'yolo', 'nerds', 'reset'),
      h('Nasdaq passes 3,000 as Y2K looms', 'Buy tech stocks, then buy canned soup.', 'yolo', 'panic', 'shiny'),
    ],
  },
  2000: {
    name: 'The Bubble Pops',
    blurb: 'The sock puppet is worried.',
    icon: 'nerds',
    headlines: [
      h('Y2K bug fizzles, world keeps running', 'Millions now own too much soup.', 'nerds', 'dip', 'goo'),
      h('AOL to buy Time Warner', 'The biggest merger ever, by dial-up.', 'yolo', 'dip', 'boring'),
      h('Palm soars in stock debut', 'It is somehow worth more than the company that owns it.', 'yolo', 'panic', 'reset'),
      h('Nasdaq slips after topping 5,000', 'Probably just a breather. Probably.', 'nerds', 'panic', 'boring'),
      h('Nasdaq drops 25% in one week', 'Dot-com millionaires are now dot-com thousandaires.', 'nerds', 'panic', 'boring'),
      h('Fed raises rates half a point to 6.5%', 'That is the biggest hike in years.', 'boring', 'dip', 'goo'),
      h('Judge orders Microsoft split in two', 'Clippy asks: need help with a breakup?', 'nerds', 'dip', 'reset'),
      h('Judge orders Napster to stop song swaps', 'An appeals court hits pause. Your download is at 97%.', 'nerds', 'boring', 'goo'),
      h('Oil climbs above $33', 'Stockpiles are thin and winter is coming.', 'goo', 'nerds', 'panic'),
      h('Intel warns on sales, shares sink 22%', 'Chips are down. Literally.', 'panic', 'nerds', 'boring'),
      h('Dow dips below 10,000', 'The hats are back out of the closet.', 'dip', 'boring', 'panic'),
      h('Election undecided, Pets.com shuts down', 'A sock puppet is seeking new work.', 'boring', 'dip', 'nerds'),
    ],
  },
  2008: {
    name: 'The Big Crunch',
    blurb: 'Houses: not always up.',
    icon: 'boring',
    headlines: [
      h('Oil touches $100 as housing slump deepens', 'Your house is down. Your gas bill is not.', 'goo', 'boring', 'dip'),
      h('Fed makes emergency rate cut', 'Three-quarters of a point, between meetings.', 'dip', 'boring', 'shiny'),
      h('Bush signs $170 billion stimulus', 'Your check should show up by May.', 'dip', 'shiny', 'panic'),
      h('Bear Stearns sold for a song', 'JPMorgan picks up an entire bank on clearance.', 'panic', 'dip', 'shiny'),
      h('Oil nears $120 a barrel', 'Bicycles are looking attractive.', 'goo', 'dip', 'reset'),
      h('Oil blows past $130', 'Some experts say $200 is next.', 'goo', 'panic', 'boring'),
      h('Dow has worst June since the Depression', 'Summer is cancelled.', 'dip', 'panic', 'goo'),
      h('IndyMac bank fails', 'Washington also props up Fannie and Freddie.', 'panic', 'boring', 'dip'),
      h('Oil retreats to $115 as dollar rebounds', 'Is the worst over?', 'dip', 'goo', 'boring'),
      h('Lehman bankrupt, House rejects bailout', 'The Dow just fell 777 points in a day.', 'panic', 'dip', 'boring'),
      h('Fed cuts rates to 1%', 'Central banks everywhere are pulling every lever.', 'boring', 'dip', 'shiny'),
      h("It's official: US is in recession", 'It started a year ago. Thanks for the heads up.', 'dip', 'boring', 'panic'),
    ],
  },
  2013: {
    name: 'The Slow Climb',
    blurb: 'Can you sit still?',
    icon: 'hold',
    headlines: [
      h('Fiscal cliff dodged in last-minute deal', 'Congress does its homework on the bus.', 'dip', 'shiny', 'boring'),
      h('Dow tops 14,000 for first time since 2007', 'Too late to buy? Everyone asks this.', 'dip', 'panic', 'nerds'),
      h('Automatic US spending cuts kick in', 'It is called the "sequester". Nobody likes it.', 'panic', 'dip', 'boring'),
      h('Cyprus bailout raids big bank deposits', 'Savers check under the mattress.', 'shiny', 'panic', 'dip'),
      h('Gold has worst day in 30 years', 'Shiny rock is having feelings.', 'shiny', 'dip', 'reset'),
      h('Bernanke hints at slowing bond buying', 'A few words upset the entire bond market.', 'boring', 'panic', 'dip'),
      h('Taper tantrum: bond yields jump', 'When yields go up, bond prices go down.', 'boring', 'nerds', 'shiny'),
      h('Detroit files for bankruptcy', 'The largest US city ever to do so.', 'panic', 'dip', 'nerds'),
      h('Syria strike fears lift oil', 'Traders dust off their maps.', 'goo', 'panic', 'dip'),
      h('US government shuts down', 'The panda cam goes dark. Morale is low.', 'panic', 'dip', 'shiny'),
      h('Shutdown ends, debt crisis averted', 'The pandas are back online.', 'dip', 'nerds', 'reset'),
      h('Dow closes above 16,000', 'You could have napped all year.', 'yolo', 'dip', 'panic'),
    ],
  },
  2020: {
    name: 'The Weird One',
    blurb: 'Oil below zero. Bread everywhere.',
    icon: 'goo',
    headlines: [
      h('US and China set date to sign trade truce', 'A calm, normal year begins.', 'dip', 'nerds', 'boring'),
      h('WHO declares global health emergency', 'A new virus is spreading.', 'panic', 'shiny', 'dip'),
      h('Stocks have worst week since 2008', 'Hand sanitizer has its best.', 'panic', 'dip', 'boring'),
      h('Congress passes $2 trillion rescue', 'The Fed has cut rates to about zero.', 'dip', 'nerds', 'panic'),
      h('Oil price goes negative', 'Someone will pay you to take a barrel.', 'goo', 'nerds', 'shiny'),
      h('Unemployment hits 14.7%', 'That is the worst since the Depression.', 'panic', 'dip', 'nerds'),
      h('Nasdaq closes above 10,000', 'Everyone is on a video call.', 'yolo', 'shiny', 'panic'),
      h('Gold hits record as dollar slides', 'The shiny rock is feeling itself.', 'shiny', 'nerds', 'reset'),
      h('Apple is worth $2 trillion', 'It hit one trillion just two years ago. Show-off.', 'yolo', 'panic', 'dip'),
      h('Tech stumbles after red-hot summer', 'The sweatpants trade needs a rest.', 'nerds', 'boring', 'dip'),
      h('Virus cases hit records before election', 'Nobody has slept.', 'panic', 'dip', 'nerds'),
      h('Two vaccines top 90% in trials', 'Pants may be required again.', 'dip', 'goo', 'nerds'),
    ],
  },
  2022: {
    name: 'Nowhere to Hide',
    blurb: 'Stocks down. Bonds down. Morale down.',
    icon: 'panic',
    headlines: [
      h('Inflation at highest since 1982', 'A burrito now requires financing.', 'shiny', 'nerds', 'goo'),
      h('Fed signals a rate hike in March', 'Free money is leaving the building.', 'panic', 'dip', 'boring'),
      h('Russia invades Ukraine', 'Energy and grain markets are on edge.', 'goo', 'shiny', 'panic'),
      h('Fed starts raising rates', 'Oil is hovering around $100.', 'boring', 'nerds', 'goo'),
      h('Nasdaq has worst month since 2008', 'Tech is on sale. Or on fire.', 'nerds', 'panic', 'reset'),
      h('Inflation still above 8%', 'The burrito has gone up again.', 'goo', 'boring', 'panic'),
      h('Fed makes biggest hike since 1994', 'Three-quarters of a point. Ouch.', 'panic', 'dip', 'boring'),
      h('US economy shrinks second straight quarter', 'Economists argue about the R-word.', 'dip', 'boring', 'nerds'),
      h('Powell warns of "some pain" ahead', 'He said it out loud, in Wyoming.', 'panic', 'dip', 'goo'),
      h('10-year Treasury yield touches 4%', 'Bonds are having their worst year in ages.', 'boring', 'dip', 'panic'),
      h('Meta sinks nearly 25% as Big Tech stumbles', 'The metaverse has no legs.', 'nerds', 'dip', 'shiny'),
      h('FTX collapses, Fed hints at smaller hikes', 'The magic internet money was not there.', 'dip', 'shiny', 'panic'),
    ],
  },
  2023: {
    name: 'Rise of the Robots',
    blurb: 'The chatbots have arrived.',
    icon: 'nerds',
    headlines: [
      h('Wall Street closes worst year since 2008', 'Everyone predicts a recession.', 'dip', 'nerds', 'panic'),
      h('ChatGPT said to reach 100 million users', 'It wrote this headline. (It did not.)', 'yolo', 'nerds', 'boring'),
      h('Inflation proves sticky', 'Rates may go higher than hoped.', 'boring', 'nerds', 'panic'),
      h('Silicon Valley Bank collapses', 'Hoodies line up outside a bank.', 'panic', 'nerds', 'shiny'),
      h('First Republic seized, sold to JPMorgan', 'JPMorgan is collecting the full set.', 'panic', 'dip', 'shiny'),
      h('Nvidia touches $1 trillion', 'Gamers knew it first.', 'yolo', 'nerds', 'reset'),
      h('Fed skips a hike after ten in a row', 'Everyone exhales.', 'dip', 'boring', 'goo'),
      h('Fitch strips US of its AAA rating', 'Uncle Sam gets an A-minus face.', 'boring', 'shiny', 'panic'),
      h('10-year yield at highest since 2007', 'Bonds: still not boring.', 'boring', 'panic', 'nerds'),
      h('Oil tops $90 as yields keep climbing', 'Stocks have the September blues.', 'goo', 'shiny', 'panic'),
      h('10-year yield touches 5%', 'Your savings account finally texts back.', 'boring', 'yolo', 'panic'),
      h('Stocks have best month in over a year', 'The predicted recession is running late.', 'dip', 'boring', 'panic'),
    ],
  },
};
