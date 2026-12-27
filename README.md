# TESSERA

A 2.5D top-down, grid-based RPG with a heavy retro look: procedural pixel-art
sprites, an ASCII-character UI that dissolves and re-forms when windows open,
and a WebGL CRT screen with scanlines, curvature and a soft glow.

Every world is generated from a seed: stretched and morphed biome splotches,
rivers, lakes, mountains and forests; civilizations with their own cultures;
villages, towns and walled cities full of villagers who live out daily
schedules, and towns that actually run: kitchens, taxes, laws, trials,
funerals and trading trips, whether or not you're there to see them.

No dependencies and no build step: it's plain JavaScript modules and a canvas.
(The desktop app wraps the same files in Electron: see below.)

![Title screen](docs/title.jpg)

| | |
| --- | --- |
| ![A city plaza with market stalls](docs/city.jpg) | ![A village at night](docs/night.jpg) |
| ![Inside a house: the roof is cut away](docs/interior.jpg) | ![The world map](docs/map.jpg) |
| ![Sitting at the tavern bar](docs/tavern.jpg) | ![Talking to the village cook](docs/dialogue.jpg) |
| ![A hearing at the village jail](docs/hearing.jpg) | ![Falling asleep](docs/sleep.jpg) |

## Running

### The desktop app (Windows)

Download **Tessera.exe** (from the repository's Releases page, or the latest
run of the *Desktop app* workflow under Actions) and double-click it. It
installs Tessera for you alone (no administrator needed; you can pick the
folder), puts a **Tessera** shortcut on the desktop and in the Start menu,
and starts the game. No command prompt, nothing else to install. Uninstall
it from Windows' Settings, Apps.

The app keeps everything in its own folder, `%APPDATA%\Tessera`: your
worlds in `saves` (Settings, General, *Open their folder*), your account,
settings and mods beside them. Uninstalling leaves them be. The first time
it's opened it looks for your worlds from the browser version and offers to
bring them in (see Round 81).

Hosting for friends works as it does from `npm start` (the app runs the
game's server itself): the first time you open it, Windows may ask whether
Tessera may use your network; allow it on private networks.

To build the installer yourself: `npm install`, then `npm run dist:win`
(it's written to `dist/Tessera.exe`; `npm run app` runs the app from the
folder without building it, and `npm run icons` redraws its icon).

### In a browser

```sh
npm start          # serves the folder on http://localhost:8080
```

Any static web server works (the game uses ES modules, so it must be served
over HTTP rather than opened as a `file://`). Then open the page and press
**N** on the title screen for a random world, or **S** to type a seed; either
way you make your character first. **C** continues your latest save and **L**
lists all of them.

```sh
npm test           # the quick set: the essentials and this round's tests, in a minute or so
npm run test:full  # every test from every round (slow: ten minutes and more)
```

### Playing together on your network

`npm start` also lets up to four people on the same Wi-Fi play in one world.
There's nothing else to set up.

1. **Make an account.** On the title screen press **M** (Multiplayer), then
   **A**. Pick a username (it can't be changed later), a title (Wanderer,
   Sailor, Knight and more), a picture (24 shapes, 14 colours and 14
   backgrounds, a pattern and a frame) and up to 40 words about yourself.
   You can change everything but the name whenever you like. The account,
   and your saved and hosted worlds, are kept by the game's own server in
   the `saves/` folder as well as in the browser. They're the same whether
   you open the game at `localhost`, at the network address or at
   `tessera.local`. (A friend's account is kept on the host's server too,
   so it survives them switching addresses.) **X** in the account window
   copies a code that carries the account to another computer.
2. **Host a world.** The person running `npm start` presses **N** in the
   Multiplayer menu for a new world (or continues one of the three hosted
   worlds kept on that machine). They name it, choose **Host on your
   network** and make their character. Cloud hosting is shown but greyed
   out; it isn't available yet. The game then shows the address to share,
   like `http://192.168.1.20:8080`. It picks the computer's Wi-Fi or cable
   address, not the made-up ones of virtual machines, WSL, Docker or VPNs.
   The same machine also answers to **`http://tessera.local:8080`**, so
   friends don't need the number.
3. **Join.** Everyone else opens that address (or `tessera.local:8080`) in
   their browser. While a world is being hosted there, the Multiplayer menu
   opens by itself; they press **J** to join. If a friend runs the game
   themselves (`npm start` on their own computer), they don't need any
   address at all: worlds hosted on the same network show up in their
   Multiplayer menu (**J**, **K** and **L** join them). The first time they
   join a world they make a character for it.

In a shared world:

- Everyone gets a notice when someone joins or leaves.
- **P** (or the pause menu's **Multiplayer**) shows who's playing. The host
  can kick, ban and unban players, and invite friends who are on the title
  screen at the same address.
- Right-click another player to see their profile and send a friend
  request.
- Challenge another player to a bout from their profile (**D**, then pick a
  purse: none, ¤10, ¤25 or ¤50). It works like a bout with an adventurer,
  whether or not the host lets players fight.
- Players can't hurt each other unless the host allows it: **V** in the
  host's **P** window turns fighting between players on or off. Everyone is
  told when it changes, the setting is saved with the world, and hurting
  another player is never a crime in town. Blocks and parries work as
  they do against anyone else.
- If anyone goes down into a dungeon, the whole party goes with them, and
  comes back up together. Everyone down there sees a master's fight the
  same way: its waking scene, its health bar and phases, its attacks and
  the ground it fouls, and its fall. A master has 60% more health for each
  player down there beyond the first.
- Each player keeps their own character in the host's world between
  sessions. Their reputation with townsfolk, crimes, citizenship, jobs and
  favours are their own, not the party's.

If the others can't connect:

- Check that everyone is on the same network. Guest Wi-Fi often keeps
  devices from seeing each other.
- Check that the host's computer lets Node.js accept connections. Windows
  asks the first time `npm start` runs; allow it on private networks, and
  make sure the Wi-Fi is set to *Private*, not *Public*.
- `tessera.local` works on most computers and phones (Windows 10 and
  later, macOS, iOS, most Linux and newer Android). Where it doesn't, use
  the numbered address. The host's **P** window lists the computer's other
  addresses too, in case the first one isn't reachable.
- If the host's computer sleeps or its browser crashes, the world is
  released after about a minute, so it can be hosted again.
- To turn off the name and the finding of nearby worlds, start with
  `TESSERA_LAN=off npm start`. `TESSERA_NAME=myname npm start` answers to
  `myname.local` instead.
- Accounts and worlds are kept in `saves/` next to the game.
  `TESSERA_DATA=/some/folder npm start` keeps them somewhere else. Copy
  that folder to move them to another computer.

Useful URL parameters for testing: `?autostart&seed=123` skips the title
screen (and the character screen; add `&origin=crash` or `&origin=native` for
a random character with that origin), `&time=1320` starts at 22:00,
`&goto=city` (or a settlement name, a style like `sun`, or `abandoned`)
teleports you there, `&nocrt` starts with the CRT effect off and `&nomusic`
with the music off; `&nointro` skips a new character's opening scene.
`window.__game` exposes the running game.

## Controls

| Action | Keys |
| --- | --- |
| Move (tile by tile) | WASD / arrow keys, hold Shift to sprint |
| Select belt slot | 1–9 or mouse wheel |
| Interact (doors, chests, workbench, furnace, anvil, trade benches, torches, beds, signs, posters, wells…) | Click the block, or F / right-click |
| Mine | Hold left mouse on a block with a tool or an empty hand (beside you, the block over it comes too, so you can walk into the gap) |
| Cut a step up (to climb out of a hole, or up a wall) | Hold Shift and hold left mouse on the block beside your feet: it stays as the step, and the blocks over it and over your head come away |
| Place block | Select a block item and click (hold to keep placing) |
| Rotate the block you're about to place | R |
| Turn the camera a quarter turn | Q / E |
| Lock the mining/placing layer | Z / X, V returns to AUTO |
| Attack | Left-click a creature or person (a bow, crossbow or sling shoots at range; a javelin is thrown); hold the click for a heavy blow |
| Fight with two blades | Right-click a one-handed weapon in your pack to carry it in the off hand (where a shield goes) |
| Carry a light in the off hand | Right-click a torch, lantern or the Everlight in your pack (it goes where a shield would) |
| Use a Kavorent gadget, or fit an Alloy Edge or Plating | Right-click with it in hand |
| Set down a relic | Hold it and click the ground; click it again to take it up |
| Skip an opening scene | Enter |
| Block / parry | Hold right mouse with a shield (or a weapon) in a fight; raise it just before a blow lands to parry |
| Dodge roll | Space (in the way you're moving, or facing) |
| Talk | Right-click a villager, then pick topics with 1–9 (T trade, G gift) |
| Sit | Click a chair, bench or stool; move to stand up |
| Wait while seated | T, then pick 1–24 hours |
| Raft | Hold a raft and right-click water; A/D turn, W paddles, S back-paddles, F steps ashore |
| Sleep | Click a bed at night (your own, or your host family's guest bed); any key wakes you |
| Toss item | G (Ctrl+G throws the whole stack), or drag it out of a window |
| Eat or drink what you hold, read a newspaper, or put on held armour and clothes | F or right-click |
| Fish | Hold a fishing rod and right-click water |
| Horses | Right-click a wild horse holding an apple, carrot, wheat, berries or cabbage to win it over; right-click your horse holding a saddle to saddle it, then again to ride; F gets down |
| Leads | Make one from 3 string. Right-click an animal holding a lead to lead it; right-click a fence while leading to tie it up; right-click it again to let go (the lead comes back) |
| Wagons | Hold a wagon and right-click the ground to set it down; right-click your horse near it to hitch it, then the wagon to drive; right-click anyone's wagon to climb in the back (move to climb out) |
| Research (as a licensed researcher, at a writing desk in an academy or library) | A/D or ←/→ turn the selected ring, W/S or ↑/↓ pick a ring, Space records the insight once all three marks line up |
| Inventory / crafting / map / journal / help | Tab, C, M, J, H |
| Menu (save and load slots, settings, new game) | Esc |
| Toggle CRT / debug overlay | F2 / F3 |
| Command console (teleport, reveal the map, trigger events…) | ` or / |
| Multiplayer menu (in a world played together) | P |
| Another player's profile and a friend request | Right-click them |

## What's in the world

**Rendering.** The world is a grid of cubes: x/z across the map and 16
vertical layers. It's drawn in an oblique 3/4 view (each cube shows its top
and its south face) with the painter's algorithm, hidden-face culling, soft
edge shading, and entities sorted into the rows they stand in. Walking indoors
cuts the roof and upper walls away so you can see inside; anything that hides
you fades out and can be clicked through. Lighting is a flood-filled light map
(walls block it, windows and open doors let it spill) sampled per visible
surface in screen space, over a day/night sky colour. Torches and lanterns glow
at night, chimneys smoke, weather drifts between clear skies, rain, snow and
fog, and the whole frame goes through the CRT shader.

**World map.** Each map square is one region of 2×2 screens (64×36 tiles).
Biomes are splotches: jittered seed points with random stretch and rotation,
evaluated through a domain-warped distance field, so shapes are irregular and
can be sampled both per map square and per tile. The continent is ringed by
ocean with beaches; mountain splotches become ridged ranges; rivers flow
downhill from the highlands to the sea (or pool into lakes) and meander at tile
level. Press M for the map: it fills in as you explore, villagers' rumours
reveal distant places, and V shows civilization territories.

**Biomes.** Plains, forest, taiga, tundra, desert, savanna, jungle, swamp,
mountains, beach and ocean. Each has its own ground blocks with patchy floor
variants, trees (oak, birch, pine, snowy pine, palm, jungle, acacia, willow,
dead trees, cacti), plants (grass, ferns, flowers, bushes, berries, reeds,
mushrooms, herbs), rocks, ponds or swamp pools, and ores underground.

**Settlements.** Villages (1 map square), towns (2) and walled cities (2×2)
belong to civilizations whose culture (Valeborn, Nordvolk, Sunreach,
Verdani, Kharduum) sets the names and building style. Materials also depend on
the local biome (log cabins and snowy roofs in the north, adobe with flat,
cluttered rooftops in the desert, stone and slate in the highlands). The
settlement's condition matters too: prosperous places get glass windows,
cobbled roads, lamp posts and flower beds; poor ones get cracked and mossy
walls, holes in the roof and dirt roads; abandoned villages are cobwebbed ruins
with loot and monsters at night. Rivers get plank bridges, and water gets piers
and fishing spots. There are houses sized to each household, taverns,
temples with graveyards, smithies, shops, bakeries, libraries, town halls,
guardhouses with training dummies, manors, farms with fenced fields and
scarecrows, market stalls, wells and statues, all furnished inside.

**Villagers.** Population depends on the settlement's size, condition and
culture. Every villager gets a job (farmer, guard, blacksmith, innkeeper,
merchant, priest, scholar, fisher, miner, lumberjack, noble…), a personality
(bravery, sociability, diligence, temper, kindness and early-bird/night-owl
leanings, shown as traits, plus a quirk such as gossipy, generous, stingy,
superstitious or devout that colours how they talk, pay and haggle), a look of
their own (skin tones, hair colours and styles from afros to topknots, hats,
glasses, earrings, freckles, old scars, patterned shirts), one to three hobbies (fishing, reading, music,
dice, praying, gardening, sword practice, stargazing…), equipment from their
job and hobbies, a home and a workplace. Only families (partners, children and
grandparents) share a home. Schedules are built from all of this and offset
per person: sleep, breakfast, commute, work, lunch at home or the tavern,
hobbies, dinner, evening socializing and a weekly rest day. Villagers path
tile by tile, open and close doors, claim seats, beds and work spots, and show
what they're doing with little emotes.

When threatened, villagers decide based on personality and job: the brave
fight back (or step in when a friend or relative is hurt), others shout for the
guards, who come running, and the timid run home. Trappers never run from
animals: a beast that gets close meets their blade.

Villagers also talk among themselves. Two neighbours idling side by side
trade a few lines about the tavern's food, taxes, the weather, the latest
notice on the board, someone they're mourning, each other (partners, friends,
rivals, children playing tag) or you, if you're within earshot.

**Towns that run.** Every villager record carries coins, an inventory, skills,
hunger and mood; every business has a till and a store; every household has a
pantry; every settlement starts with a treasury that ranges from nearly empty
(poor villages) to overflowing (prosperous cities), kept as coin in the town
hall's chests (take some and the treasury really is poorer). Trappers head out
beyond the walls with bows and swords, set new snares on their hunting grounds
and make rounds to check them, and bring meat back to the tavern; farmers
harvest ripe crops by hand and sow the rows again, and the fields grow back
over the following days (wheat, carrots and cabbage each have their own pace
and stages); fishers and farmers sell their catch and harvest; the
cook turns it into meals whose quality depends on skill: *burnt gruel* makes
people (and you) sick, a *savory feast* is a treat. People need to eat every
day: they buy from the kitchen or eat from the family pantry, parents pay for
their children, and when a family can't afford food, the parents (or the older
children) go out foraging and hunting instead. The mayor (a village elder in
villages) reviews the books each morning: raising or lowering taxes, paying for
bread for the hungry, raising fines after thefts, banning drawn weapons after
violence, and throwing a feast day when the coffers are full. The notice board
on the square has two tabs (←/→ or Tab, or click them). **Town** shows the
treasury, taxes, laws and the realm. **News** shows recent events and news
from other towns. (Taxes and laws aren't on the HUD; check the board.) A town that
loses all its guards asks one of its able adults to take up the spear; if
nobody is left who can, its people pack up and move to another settlement
(their own civilization's if they can), and the place stands deserted. Traveling
merchants pack local goods, walk out of town, and turn up days later in other
settlements, where you can trade with them on the square.

**Towns that grow.** Builders make daily rounds and mend whatever gets broken
(a smashed wall, a missing window, a door), block by block from the original
plan. Every town keeps the trades its other trades depend on: a tavern needs a
cook, and a cook needs farmers, trappers or fishers; a smith needs a miner, a
baker a farmer, a carpenter a lumberjack, a tailor a trapper. When a link is
missing the town retrains someone who can be spared, and when a building is
missing (a tavern, a smithy, a bakery) the council pays for one and the
builders put it up on an open lot (see *Streets and lots* below) and someone
is hired to work it. If nobody can be spared, the
mayor writes for settlers, and newcomers take the job. A forge with no rock to
mine nearby gets its ore by cart from the town's merchants. Miners walk out to
the rock with pickaxes and dig stone, coal and ore out of the face (or down
into a quarry pit), sell the ore to the smithy, and in towns with more than
three guards one of them goes along to keep watch. Families short of room get
a new house from the council, couples with a spare bed have children now and
then, and comfortably-off households pay to have their homes enlarged.
Now and then a band of **nomads** pitches its tents (and lights a fire) on
open ground just outside town, by one of the roads in, and weighs the place up:
room for the whole family, full bellies, safety, fair taxes, and whether anyone
put in a good word (you can). They settle and take up the work the town lacks,
or move on; if all that stops them is a roof, the council may build them one.
A nomad family can even bring a deserted town back to life. Either way, the
tents come down when they've made up their minds. Visiting merchants camp the
same way for their stay: a striped tent, a crate and a barrel of stock. Where
you can see it, the tents go up a piece at a time with one of the party there.

Places grow. Building takes **timber and stone** as well as coin: lumberjacks,
miners and labourers fill the council's stores, and when they run low the
council buys some in from passing traders. As people arrive (babies, nomads,
settlers) the council keeps a bed or two to spare by putting up houses, and
adds the trades a bigger place should have. With enough people, buildings and
money, a **village becomes a town** (a general store, a carpentry, a
guardhouse) and a **town becomes a city** (a library, a tailor, a temple),
with a feast on the square to celebrate. A new city **walls itself in**: its
builders raise a crenellated stone wall round the old edge of town, leaving
the roads open as gates. A walled city that has run out of room pulls down a
stretch of its wall and builds beyond it, and houses and lots outside the old
bounds still belong to the town. The notice board shows the town's stores and
how close it is to growing; the mayor will gladly take timber, stone or coin
from you for the building fund (and remember you for it).

Life goes on: when a mayor dies the town chooses another after a couple of
days, single folk from different families marry and set up home together,
children come of age and take up the family trade (or what the town lacks),
and in the night beasts come to the edge of town, driven off by the watch,
or not, if there's no watch to speak of. People who've gone hungry two days
running forage, bake their own wheat into bread, or are fed by the council.

**Growing up and growing old.** Lives run much faster than in the real world.
A child grows up in about three and a half weeks of game days. A grown-up
works for three to four months before growing old: their hair greys and they
stoop and slow down. Elders give up the hard trades (guards, miners,
lumberjacks, builders, labourers, trappers, fishers and farmers), and the town
finds someone else for the work. Shopkeepers, priests and mayors keep at it.
Old age comes to everyone in the end. It usually takes a few weeks, and each
night the chance gets higher. The notice board notes who is getting on in
years, and the dead are buried and mourned as usual. All of this happens in
every town, including ones you've never visited, and the towns keep their
numbers up with weddings, babies and newcomers.

**Realms.** Each civilization is ruled from its capital, its largest city,
by a ruler who lives there like anyone else. What they're called depends on
the realm: a monarch (a jarl, a thane, a sultan, an emir, a caliph, a satrap,
a protector...), a council of three under its speaker, or a high elder.
Rulers grow old and die like everyone else. A monarch is succeeded by their
eldest grown child, or by a noble of the court. A council fills its empty
seat, and a high elder's place goes to the eldest in the capital. The news
goes up on every notice board in the realm. If another city clearly
outgrows the capital, the court moves there.

The ruler reviews the realm once a week and may issue a decree every town
must keep on top of its own laws:

- a least tax, when the realm is short;
- a weapons ban, when there's trouble across the realm (always, in a martial
  realm);
- a tariff on a hostile realm's merchants, who then pay a cut of their sales
  to the town.

Every town sends a share of its morning taxes to the capital (less under a
kind ruler, more under a hard one). Every other day the capital spends some
of it on a poorer town of the realm. It sends coin for a watch that can't be
paid, or a guard from its own watch where there's none. It can also pay for a
road to the capital, a wall for a town that beasts keep raiding, or coin for
an empty treasury. The notice board shows the realm, its ruler, the decrees,
the tribute and any help received. You can also ask people about the realm
and its ruler.

**Relations between realms.** Two realms are friendly, wary or hostile.
Several things move them:

- trade between their merchants warms them;
- towns of both reaching for the same land cools them (a border dispute goes
  up on both notice boards);
- merchants jeered and short-changed in the other realm's markets cool them;
- a merchant killed by one of the other realm's citizens cools them a lot;
- tariffs rankle;
- gifts between towns across the border warm them.

Relations drift back toward where they started (realms that value the same
things start on better terms).

Hostility has consequences. Merchants won't take their wares into a hostile
realm, towns refuse its letters, the ruler brings in a tariff, and a citizen
of a hostile realm pays more at the market.

**Adventurers** travel from realm to realm, a handful of them in the world at
any time. In each place they stop they pitch a tent and light a fire just
outside town for a day or two. They sell what the road gave them (hides,
bone, ore, a gem now and then) to the shops, subject to the same stock
limits, and buy meals, salves, arrows and better armour from the smithy.
Each day they leave their mark on the town:

- tales at the tavern;
- a bout with the watch;
- beasts hunted down (for a bounty, if the treasury can pay);
- bread for the hungry;
- driving off a night raid.

In a town you're in you'll see them at the market, walking the streets,
sparring with the guards or holding forth at the tavern. You can also meet
them on the road between towns.

Adventurers are far better armed than townsfolk. They carry decent iron, and
the renowned ones wear jewelled armour and carry a jewelled blade and bow.
They are hard to beat in a fight:

- they slip blows and roll clear;
- they turn arrows aside with a blade;
- they keep their distance with a bow;
- they drink a salve when it's going badly;
- they call up their stones in earnest: a ring of fire, a burst of frost, a
  second wind, a thunderclap or a shockwave.

Attack one and lose, and they'll let you live, but take a quarter of your
purse. Kill one and their gear is yours, though in town it's murder like any
other.

How they treat you depends on who you are:

- **You're a citizen somewhere:** you're a local to them. They ask about the
  place, and for ¤30 they'll stay an extra night and stand watch over your
  town.
- **You belong nowhere:** they treat you as one of their own. You can swap
  stories (a place they've been goes on your map), ask for somewhere worth a
  look (a town beasts are troubling), challenge them to a friendly bout for a
  wager, and get a traveller's discount when you trade. A bout is no crime:
  it ends when one of you is down to a quarter of your strength.

Mayors write to each other by the hands of traveling merchants (or a courier,
or you, for a fee): asking for money when the treasury runs low, for guards or
settlers, sending gifts to cool neighbours, proposing closer trade (more
merchants on the road), building a **road** between them (laid tile by tile over
the days that follow, bridged with planks over water, drawn on the map as ═,
and halving the journey), and warning the neighbours about criminals. A town
that was warned about you greets you coolly and thinks less of you. The mayor
may ask you to carry a sealed dispatch to another town's mayor: they tell you
which way it is and how many hours' walk, and mark it on your map (the letter
goes in your journal). Ask a mayor about the neighbouring towns and they'll
tell you where each one lies, who governs it and how the two towns get on.

Traveling merchants carry the news both ways: what's happened in their home
town goes with them, and they bring back word from where they've been. Ask
around ("Any news?") or read it on the notice board under *News from afar*,
where it fades as it goes stale and comes down after two days.
Out in the country you may meet a merchant on the road between two towns
(along the new road, if there is one), pack on their back, happy to trade
from it before walking on. Travellers keep to the land: down the road where
one's finished, otherwise the long way round lakes and rivers. Someone on foot
with no way round pushes a raft out and paddles across; a rider or a wagon
looks hard for a way round first and fords the river only if there isn't one.
Townsfolk visiting another town just look about: only merchants cry their
wares.

Furniture, barrels and other props are never placed where they'd block a
doorway, and whoever you're talking to (or trading with) stops to listen.
Voices inside a building stay inside: you only see what people say indoors
when you're in there with them, or near an open door. About a third of the
guards in a town of three or more keep the night watch. While you sleep and
time races, everyone else keeps pace, and so do the animals and monsters
within forty tiles or so of you (further off, they carry on as normal).

**Weather** is the same for everyone: rain, snow and fog come and go over each
part of the world in spells of a few hours, whether you're there or not.
People talk about it (farmers are glad of the rain, children want to build
snowmen), and in rain or snow the lazier and gloomier outdoor workers knock
off early and go home, while the hardworking carry on. Rain soaks the fields
(the soil darkens), and **moist farmland grows crops twice as fast**; it
dries out a day after the rain stops. On dry days farmers fill a bucket at the
well and water their rows, and so can you: craft a wooden bucket (or buy one),
fill it at a well or open water, and pour it over a patch of farmland.

When you're far away, a settlement isn't stepped frame by frame: its books are
caught up hour by hour (the same rules, fast) the next time it matters (up to
the last month and a half), towns you've been to keep ticking over in the
background, building work carries on through those days, and merchants and
visitors arrive as events. Leave a town for a few weeks and come back to find
new faces, new houses and perhaps a different mayor.

**Reputation.** Each villager you meet has an opinion of you, from *Hated* to
*Trusted*. Gifts (especially food for the hungry or something for their hobby),
kind conversation and fair trades raise it; insults, violence and stealing
lower it, and a bad name with most of a town sours everyone else there too.
Opinion changes prices, how people greet you (rarely, and only if they like you
or you're a neighbour), how warmly they answer and what they'll talk about.
Conversations have real topics. "Ask about..." covers who they are (ask again
and they tell you something new), what they're doing, their work, local news
(which also reveals other towns on your map), life in town, family (offer
condolences, or ask what happened to someone they lost), directions, the laws,
and anyone they know: their opinion of that person, where to find them right
now, and gossip. Small talk sometimes turns into a question for you ("Have you
tried the tavern's food?"), and your answer pleases or annoys them depending on
who they are. Then there are gifts, trading, favours, and job-specific topics
(citizenship and professions with the mayor, work with a shopkeeper, hiring or
surrendering to a guard, a blessing from the priest).

Killing a beast that was after someone earns their gratitude, and their
family's, and anyone who saw it thinks better of you too. Such deeds (and
favours, dispatches carried, bounties, a good word for newcomers) add up to
**renown** with a town: enough and you're its *Friend*, more and its *Hero*.
People greet you by your title, think better of you from the start, and the
mayor offers you the good-worker price; your best title shows in the journal
and on your profile.

**Favours.** Ask "Need a hand with anything?" and people may want something:
a cook needs meat, a blacksmith ore, a hungry neighbour a meal, a child some
flowers, a guard or farmer wants beasts put down near town, and someone wants
a letter carried to their partner or a friend. Requests are tracked in the
journal (J), pay what the person can afford (or the treasury, for official
ones), build goodwill, and lapse, with some disappointment, if you take too
long.

**Crime and punishment.** A crime only counts if someone sees it, and people
only see what's in front of them: walls and closed doors block their view
(windows and open doors don't), and someone with their back turned only
notices what happens right behind them. Crimes include stealing from
a chest or a snare, harvesting a town's fields, smashing things, trespassing in
a home at night, brandishing a weapon where it's banned, assault and murder.
Witnesses shout, think less of you, and call the guards. Even an unseen murder
or theft is found out eventually: the town asks who was seen near the scene
around that time, and if that was you, you become a suspect. Guards order you
to halt. Come quietly and a guard takes your weapons, ties your hands and leads
you to the cell on a rope; resist and you're beaten unconscious and disarmed
(the town never kills you, unless you've been banished). The mayor, a guard
and the witnesses (each at their own spot) come to the jail and talk it over,
and the hearing decides what can be proven, from what people saw directly and
who was seen nearby, and sets the fine or the hours you'll serve if you can't
pay (sleep on the cot to pass the time). You can plead for mercy. Released
prisoners walk out of the opened cell and get their weapons back, unless they
killed someone. Break out instead and an empty cell tells its own story: you're
wanted, guards who spot you try to arrest you, and one of them goes to patch the
jail up, bar by bar. Citizenship is revoked, and repeat serious offenders are
exiled (guards attack on sight) or executed. A citizen the town has come to
hate gets a visit from the mayor: mend your ways within a few days, or lose
your citizenship.

**Death and graveyards.** Every settlement has a fenced graveyard with room to
grow; when someone dies (old age, a wolf, you) a gravestone with their name,
trade, day and epitaph is added, and the yard is extended when it fills up.
Families and friends mourn: they visit the grave, go quiet, talk about who they
lost, and gather for a funeral the next afternoon with the priest.

**Citizenship.** Ask the mayor in the town hall to become a citizen. You're
taken in by a family with a spare bed while the town's builders put up a
cottage for you on an open lot with a street at its door (if none is free, it
waits for the next one) over the next day or two (you can watch it go
up, block by block, as soon as the builders are on site). While you stay with
them, their home is yours: sleep in any free bed, use their chests. Citizens pay a little tax each day, get better prices and
warmer greetings, and your profile reads "Citizen of ..." instead of
"Adventurer". Ask the mayor (or a builder) to enlarge your house, from a
cottage to a proper house to a family home with six beds: builders put it up
around the old one, keeping your door. The mayor takes a quarter off for
citizens who've done good work for the town; a builder pockets the fee, and
charges friends less. Every building has a hanging sign with its trade (or the
family's name) that you can read.

**Work.** The mayor licenses official professions. Citizens with a clean record
can join the **town watch**: you're sworn in with an iron sword, a bow and
arrows and a guard badge, wear the uniform (which softens blows), are paid from
the treasury for the hours you spend walking your beat between 6:00 and 20:00,
and earn a bounty for every beast killed near town. Guards may carry weapons
where arms are banned, but a guard held on trial, or one who insults the
mayor, is thrown off the watch and hands back the badge and kit. Licensed **trappers**,
**fishers** and **farmers** get starter tools, a premium from the town's traders
for their goods, and the right to empty the town's snares or harvest its
fields, and once or twice a day townsfolk seek you out to buy your goods.
Shopkeepers may take you on (if they like you and their till can afford it).
You're paid at closing for work actually done: each shift brings chores (take
stock of the shop's chests and barrels, bring in supplies and put them away),
and customers come in to buy from the shop's stock through you. On shift you
may use the shop's containers freely; you also get a staff discount.
Insulting or attacking your employer gets you fired on the spot, and skipping
too many days gets you let go. Discounts show in the trade window as the old
price struck through in red. You can **hire a guard** as an escort for a few
hours up to three days (if the town can spare one): they follow you anywhere,
fight off beasts, keep you company, won't stand against the law, and walk
home when the contract ends. Good friends (people who like you a lot) will
come along as **companions** for free until you send them home, or until you
lose their respect. The journal (J) shows your job and chores, escort,
requests and criminal record. People you've just done a favour for won't ask
again for a day or two.

**Player.** Walk tile by tile, mine with tools or bare hands (blocks drop
items you pick up by walking over them), place blocks and rotate asymmetric
ones, switch the working layer, fight with melee weapons or a bow, toss items,
craft at a workbench, furnace or anvil, trade with shopkeepers (their stock and
purse are real), eat, sit, sleep in beds to pass the night (the world dims and
time races to dawn) and set your spawn point, push through leafy canopies,
till farmland with a hoe and plant wheat seeds, carrots or cabbage seeds (a hoe
also brings in a bigger harvest), and save your game (Esc → Save; the game
also saves itself every morning at 7:00). **Fishing** takes patience: cast
into water with a rod, watch the bobber (nibbles make it twitch), press SPACE
when it goes under, then hold SPACE to keep the green catch zone over the fish
until the line is in. Fishers in town have their lines in the water too. The
first drink from each well you find, and the first night's sleep in each
village, make you a little hardier (+1 max HP each, up to a limit). The
Wanted banner fades once you're away from the town that wants you.

**Who you are.** A new game starts on the character screen: your name, skin,
hair, face, shirt, trousers and accent colour (with a turning preview), your
starting gear (wanderer, soldier, fisher, farmer, builder or merchant), four
stats to spread points across (Strength for harder blows and quicker digging,
Agility for speed, Endurance for health, Charm for prices and making
friends), two specialties (Angler, Haggler, Forager, Digger, Brawler, Green
Thumb, Light Step, Herbalist) and up to two traits (Honest Face, Tough,
Strong Swimmer, Lucky, Early Riser, or a flaw like Frail, Blunt or
Heavy-Footed that gives a stat point back). Then pick where you come from:
**Crash Landing** wakes you on a beach beside the wreck of your ship, with a
battered chest of what washed ashore and nobody on the island who knows you;
**Island Native** starts you at home in one of the island's towns, a
citizen living with your family, and everyone there knows you and likes you.

**Armour and clothes.** Fifteen pieces to wear on your head, body, legs and
feet: leather caps, tunics, trousers and boots, iron helmets, chainmail,
breastplates, greaves and boots, straw hats, wool hoods, linen shirts, a fine
coat and a gold circlet. They show on your character, take a share off every
blow (up to 60%), sit in the Worn column of the inventory (right-click one to
put it on, click a worn piece to take it off), can be sewn by hand or forged
at the anvil, and are sold (and bought) by smiths, tailors and trappers.

**Saves.** Five save slots and an autosave (written every morning at 7:00),
each showing who, where and when; save or load from the menu, or pick up
where you left off from the title screen. Games are compressed and kept in the
browser's database, which has far more room than its small local storage, so
saving doesn't fail on a big world. Older saves still load.

**Town life, continued.** Children out playing find each other and start a
game of **tag** (whoever's it chases the rest until they catch one) or
**hide-and-seek** (one counts at the base while the others tuck themselves in
behind walls, barrels and trees, then goes looking), on the streets, round
their houses or on the square. Meals, lessons (morning and afternoon classes)
and guard shifts are staggered, so a town is never all at lunch at once.
Every town has an **alarm bell** (two in a town, four in a city, spread out so
one is always near): a night guard who spots trouble while the rest of the
watch sleeps runs to the nearest bell and rings it, and every guard turns
out. You can ring one too, but the watch won't thank you for a false alarm.
Taxes are really collected: fractions of a coin carry over, so even small
earners pay and a higher rate brings in more (the notice board shows what was
collected), and citizens pay a small head tax plus the rate on what they
earned in town (the journal shows the last bill). Builders who like you knock
10-30% off enlarging your house, and knocking bits out of your own house
upsets nobody. Market stalls face the square, three counters wide with the
awning up on posts so you can see who's selling. New lots and extensions keep
clear of gates and the roads out of them. Weather covers wider areas, changes
in six-hour spells and drifts slowly across the island.

**Laws.** Every town has its own laws, from six: a weapons ban, a curfew
(nobody in the streets from ten at night to five; guards send you home, then
fine you), a tariff on outsiders, a game law (only licensed trappers hunt
near town), a tree law (no felling in town) and an open market (cheaper
prices). Each has townsfolk for and against it: trappers like the game law,
barkeeps hate a curfew. Every morning the mayor weighs public feeling and
what's been happening (violence, night-time trouble, poaching, felling, the
state of the coffers) and may pass or repeal one. You can take a hand: ask
the mayor to consider a petition, go round the town collecting signatures
(people sign or refuse depending on their own views and what they think of
you), and bring it back. Ask anyone about the laws and they'll tell you what
they make of them.

**Trades.** Licences depend on the size of the place: trapper, fisher,
farmer, woodcutter and miner anywhere; herbalist, baker, smith and tailor in
towns and cities; scribe and jeweller only in cities. Townsfolk come to buy
only what their own work needs (a cook wants your meat, a smith your ore),
or plain food for the table.

**Voices.** Everyone speaks in their own consistent way: mayors, nobles and
priests formally, miners and trappers roughly ("aye", "nothin'"), the
hot-headed gruffly, the shy tersely, children brightly, with a word they
call you by and habits they come back to. Townsfolk talk among themselves
about their work, the laws (and argue), funerals, weddings and babies, the
new mayor, the alarm bell, news from other towns, shared hobbies and old
times. When someone dies, a relative carries a gravestone out to the
graveyard a little later, and family and friends gather for the funeral the
next afternoon, whatever else they had planned. Children don't always play
games: they wander, stand about, sit on benches; in tag the tagger runs off
shouting "You're it!" while the new one counts to three.

**Settings.** Music and sound volume, the CRT effect with its curvature and
glow, screen shake, damage numbers and window animations, from the title
screen (O) or the menu, and remembered between games. The character screen
has tabs (basics, looks, stats, skills, traits) with hats, beards and face
details, clothes styles and patterns, shoes, stance, more colours and eleven
starting kits.

**Sound and music.** Footsteps that sound like what you walk on, chopping,
chipping and harvesting, armour clanks, bows, buckets, the fishing reel and
the bite, a bell, children squealing, chests, sleep and a fanfare for new
titles; birds, crickets, owls, frogs, gulls, waves, wind and wolves by place
and time of day. The music is made up as
it plays and follows you: a theme for each biome (a pentatonic stroll on the
plains, a Hijaz scale in the desert, a cold sparse tune on the tundra), one
for villages, towns and cities (quieter at night) and taverns, an eerie one
in ruins and abandoned places, a slow tolling one in graveyards, and battle
music when beasts or the town guard come for you. Set its volume in the
settings.

**Rafts.** Craft one at a workbench (planks, sticks and string) or buy one
from a fisher or a carpenter. Push it out onto open water and climb on: it
turns on the spot with A and D, picks up speed gradually as you paddle and
drifts to a stop. It moves smoothly, not tile by tile, and the logs are
turned pixel by pixel to face any heading, with you sitting on top. Merchants
travelling between two towns on the same river or coast go by raft too,
which is quicker than the road.

**Streets and lots.** Towns grow along their roads. When a town runs short of
open lots, or something is waiting for one, its builders lay a new street
(two tiles wide, a stretch at a time) out from the end of an existing one, and
the town's ground grows to take it in. Lots are marked out along both sides,
each a doorstep back from the street with a sign on it (read it to see the
lot's size and what's waiting to be built). Every new building, including
your workshop and your house, needs an open lot with a street at its door. If
none is free, it waits its turn and goes up as soon as one is.

**Towns building.** When a town puts up a new building, the builders lay a
road from the lot to the nearest street first. A sign on the site says what
is going up, when it was started, how far along it is and who is working on
it; it comes down once the frame is up. New lots keep a couple of blocks
clear of the houses already there, and their doors face the nearest street.

Nothing appears out of thin air. Streets, doorsteps, lot signs, paths to new
lots, city walls and the sets for weddings and feasts are all put in by the
builders, block by block. In a town you're in, a block only goes in within
reach of a builder, and the crew walks along the job as it goes. A wall goes
up a stretch at a time round the town, and each stretch is finished before
the next. A town's crew takes one job at a time: a wedding or feast set
first, then whatever was started first. Roads between towns are laid a tile
at a time from both ends during the working day, until they meet. A road
starts at the end of one of the town's main streets (in a city, at one of
its gates), runs straight out for a stretch, then heads across country. On
the world map a road is a thin, faint line along the way it really runs,
drawn over the land, and only the stretches built so far and in places
you've seen. While you
sleep or wait, the work carries on at the usual pace.

**Towns you've never seen.** Every town, including those in lands you haven't
found yet, draws up its plans a few seconds into the game. From then on it
grows, trades, lays streets, orders and builds buildings, and holds its
weddings and feasts, whether or not you're there to see it.

**Shops and shopping.** Shopkeepers, smiths, tailors, carpenters, herbalists,
scholars and stallholders earn only what they sell. Their takings come from
people who need what they stock, and those people walk to the shop or stall
and buy it over the counter (you'll hear them ask for it, and the shopkeeper
name the price). People shop for:
- worn-out tools of their trade: a miner's pickaxe, a trapper's arrows, a
  farmer's hoe, a fisher's line;
- new clothes now and then, and something fine if they can afford it;
- things for the house, bought by whoever keeps it;
- salves when they're ill or hurt;
- books and ink, for readers;
- armour, and now and then something jewelled, for guards.

Shops restock from outside suppliers and keep enough back for wages.

**Selling to traders.** A trader doesn't want a heap of one thing. Once
they have a couple of something, each one you sell them pays a little less,
and at eight they won't take any more. The trade window tells you when
they're getting full up. A little of the surplus goes to passing traders
each day, so in time they'll buy again. This doesn't apply to the goods
their trade runs on: a cook or innkeeper takes all the fish, meat and
vegetables you bring, a smith all the ore, coal and ingots, a carpenter all
the logs and planks, a tailor all the leather and cloth, and so on.

**Merchants** come in three standings: peddlers, traders and master merchants
(master merchants only from a realm with Guild Charters).
The better the merchant, the more they start with (a master merchant's stock
includes gems, gold, fine clothes and jewelled weapons), the bigger their
purse, and the more they make on a trading trip. Their standing shows as their
title when you talk to them.

**Blue hearts.** Drinking from a well (where the realm knows Clean Wells) or
sleeping in a town's bed (where it knows Hospitality) gives you blue hearts on
top of your red ones. They take damage first and break when the day ends.
Townsfolk who sleep in proper beds wake with them too.

**Alarm bells and healing.** Townsfolk run to ring the alarm bell when
something attacks. Guards deal with the threat themselves and only ring a
bell that is within ten tiles. A badly hurt guard rings the bell if one is
close, or falls back to the other guards. Wounded townsfolk heal by eating,
or by praying at the temple, where a priest may bless them.

**Morning hearings.** Arrested at night, you stay locked in the cell until
morning, when the mayor, the guard and the witnesses are up. You can sleep on
the cot while you wait. Witnesses are also harder to come by: it's harder to
see in the dark, people further away often miss things, and people busy with
work or a meal notice less.

**Couriers.** A mayor with a letter and no merchant heading that way pays
someone from town to take it. They walk it there and come back to collect
their pay.

**Weather and waiting.** Clear spells are longer. Deserts, savannas and
beaches rarely see rain and never see snow. Weather moves faster when time
is sped up, for example while sleeping or waiting. The notice board keeps a
longer history, which you can scroll with the mouse wheel or the arrow keys.
The title screen has music once you click or press a key; browsers don't
allow sound before that.

**Turning the camera.** Q and E turn the view a quarter turn either way, so
you can see behind buildings. The world visibly swings round to the new view.
Market stall canopies keep their stripes and colour whichever way you look.
While the view turns, time and you stand still. The HUD, falling rain and snow
and people's speech bubbles stay upright while the world swings round under
them; fog and the grey of a wet day turn with it, dimmed by the night as ever.
Movement keys always move you across the screen,
the minimap turns with the view (N marks north), and the placement arrow shows
which way a block will face. A new world always starts with north up; a saved
game keeps the view you left it in.

**Pointing and building.** Whatever is drawn under the mouse is what you point
at, down to the pixel: a lamp post, a person in front of a wall, or the top or
front of a block. Blocks go onto the face you point at, and the tooltip says
what your tool will do and why a block can't go somewhere. An icon in it shows
the tool that mines the block best, and its outline turns red when the block is
out of reach.

**Belonging to a town.** As a citizen you count in the town's population (the
notice board says "you among them"), and on the watch you count as one of its
guards. Losing your citizenship costs the town a citizen. Joining the watch
gives you a uniform in the civilization's colours (a tabard, a helmet and
boots) to wear from your pack; the uniform is what protects you, and it goes
back when you leave the watch. Night duty pays a quarter more than day duty.

**Licences and workshops.** Every licence has a fee. The more a town needs a
trade, the less it charges; citizens pay a quarter less, and joining the watch
is free. Trades that need a building (tailor, herbalist, scribe, jeweller,
baker, smith) cost more, and the builders put up a workshop for you on an open
lot, with your bench inside. If no lot is free, the workshop is ordered and
waits for the next one. Ask the mayor, or any builder or carpenter, "How's my
workshop coming along?" (or your house): they'll tell you whether it's still
waiting (and how far the new street has got), how far along it is and how many
builders are on it.

**Trade benches.** Each trade has its own bench, which only a licensed holder
can use:
- Tailor's loom: clothes dyed in seven colours, which add charisma so people
  warm to you.
- Herbalist's still: potions. Vigor gives blue hearts; Might, Swiftness,
  Fortitude and Charm raise an ability for a few hours.
- Scribe's desk: pick up to four stories from the town's record and news from
  afar, and print copies of a newspaper on paper and ink. Hand them out when
  you talk to people: they read it, talk about it, and may pay a coin.
- Jeweller's bench: set a cut gem into a weapon or armour through a timing
  game under a loupe: the stone sits in a gold collet with four claws round
  it, and a gleam of light runs round the rim. Press as the gleam crosses a
  claw and the pusher bends it down over the stone; each slip puts a crack
  through the stone, and a third shatters it. Each gem raises an ability, and what else it does depends on what
  it's set in (see *Gems* below). Jewelled gear looks like the plain piece,
  wrapped in a pulsing glow the colour of its stone (a thinner one out in the
  world than in your pack). Worn jewelled armour has a faint glow round its
  outline, on you or a guard.

**Gems.** A stone works differently in a blade, a bow or armour, and the same
effects work for guards who carry jewelled gear:

| Stone | In a blade | In a bow | In armour |
| --- | --- | --- | --- |
| Ruby | each swing throws an arc of flame toward the mouse pointer (at their foe, for a guard); it spreads a few paces and sets alight whoever it catches, so mind where you swing it in town | arrows burst into flame where they land, scorching all around | whoever strikes you catches fire |
| Sapphire | swings faster, and chills (slows) what it cuts | arrows fly faster and frost what they hit | whoever strikes you is chilled |
| Emerald | each hit mends you a little | each arrow that strikes mends you | your wounds slowly close by themselves |
| Topaz | hits sometimes leap as lightning to another foe | arrows call down a dazzling flash | attackers may be dazzled |
| Amethyst | blows stagger and throw foes back | arrows knock their target back | part of every blow is turned back on the attacker |

Each ability shows: flame arcs, frost rings, green crosses for mending, lightning
between foes, violet shock rings. Anything on fire burns with animated flames,
embers and smoke; a stunned foe has stars circling its head, and a chilled one
sparkles with frost.

Guards with coin to spare buy jewelled pieces from master merchants, or from
you if you're a jeweller. Miners who turn up a rough gem or some gold bring it
to a jeweller to sell.

Wooden recipes take any kind of plank or log.

**Born here.** Starting as a native gives you your family's surname, parents
and brothers and sisters who treat you as family, and their house as your
home. People think of you as one of their own, not a newcomer. The mayor can
have a place of your own built, cheaper than for incomers.

**Guards** don't walk through people: they push through crowds ("Make way!"),
and a prisoner on their rope is pulled through after them.

**In the cell overnight.** Locked up at night with the hearing in the morning,
you can sleep on the cot until seven.

**Names.** People, families (including trade surnames like Cooper and
Fletcher), civilizations (a Sultanate, a Jarldom, the Free Cities...), taverns
and shops (The Red Anvil, The Golden Crust...) are drawn from much bigger
pools of names.

**Children** spend less time playing. They wander the streets or tag along with
a parent at work, helping out.

**Towns on the map** grow their icons as they grow: one cell for a village,
two for a town, a block of four for a city, with a double outline once walled.
A town that has grown only spreads into a neighbouring square of the map once
one of its streets actually runs into it.

**Weddings and feast days.** A wedding, a feast day or the celebration of a
town growing is announced two days ahead on the notice board. The day before,
someone goes round town putting up posters (a heart for a wedding, a sun for a
feast) that you can read. On the day, the builders put up the set:
- for a wedding, a flower arch, lights, a rug aisle and rows of benches;
- for a feast, laden tables, bunting strung between posts, and something to
  dance round. What that is depends on the people:

| People | Dance round | Lights | Colours and banners |
| --- | --- | --- | --- |
| Valeborn | a ribboned maypole | lanterns | red, gold, blue and green; a gold star on red |
| Nordvolk | a bonfire | torches | blue, white and red; a white cross on blue |
| Sunreach | a lantern post in a ring of rugs | lanterns | gold, crimson, teal and indigo; a crescent on crimson |
| Verdani | a fire pit, with flowers where people stand | torches | orange, green, pink and yellow; zigzags on green |
| Kharduum | an anvil | lanterns | dark red, gold and iron grey; a hammer on red |

The builders also go all round town: bunting strung across the streets from
house to house, banners by the doors of the hall, the tavern and the temple and
at the roads in (more for a town's own celebration), all in the town's
colours. A wedding's are white and pink, with flowers at the couple's door.
The more a town has grown, the more of it they dress.

In the hour or so before it starts, guests drift in a few at a time: the
couple and whoever leads it first, then the keen and the early risers, with
the lazy and the scatterbrained just in time or a little late. Not everyone
goes. Family and friends of the couple nearly always do, as do the outgoing
and the cheerful. The shy, the gloomy, the grieving, the unwell, anyone in a
low mood and most of the watch stay away, and they'll tell you why if you ask.

At a wedding, family and friends take the benches, the priest (or the mayor)
marries the couple under the arch, and everyone cheers. Guests standing keep
a little room around them, and it's a quiet affair: a remark now and then,
one at a time. At a feast, people eat
at the tables, the cooks serve, and dancers go round and round the maypole.
Everyone who went is in better spirits afterwards, and turning up yourself
earns you some goodwill. The next morning the builders take it all down and
the posters come down.

**Outings.** Now and then someone in town decides to go and see another town of
the realm, more often when there's a wedding, a feast or a celebration on
there. They ask a friend or two along (their partner, family and friends first),
and the watch usually sends a guard with them. The mayor and the people the town
can't do without (the guards, the cook, the herbalist, the priest, the smith, the
builders) rarely go, and never more than about a fifth of a town is away at once.
They take the town's wagon and horses if they're free, and otherwise walk.
Where you're a citizen and the one planning it likes you, they come and ask you
along: say yes and they'll wait for you by the road out of town when it's time to
go. At the other end they stay for the do (or a day), look round the town, go to
the tavern of an evening and tie their horses at the hitching post. Back home
they talk about it to the ones who went with them and to the ones who didn't, and
they'll tell you about it if you ask. Once in a while someone liked the place so
much that they pack up and move there.

**Horses and wagons.** A town keeps a few horses and, once it has a carpenter
with timber and coin, a wagon or two (a village one or two horses, a city up to
six and three wagons). An animal handler (taken on from the labourers, farmers
or anyone else the town has plenty of) breaks in wild horses; wild horses graze
the plains and savanna. They stand tied to a hitching post by the road into
town, with the wagons beside them. The town's merchants take a wagon (more goods,
quicker) or a horse (quicker still) when one is free, as do townsfolk on an
outing. Riders and drivers get down when they reach their camp or their
destination, and tie their horses to a post with a lead. Townsfolk on an outing
ride in the back of the wagon. Once a town has two horses and money to spare it
builds stables, with a stall for each horse; the handler works there, and the
wagons stand out front. Until then the horses are tied to the hitching post.

**Your own horse.** Wild horses on the plains and savanna can be won over with
food: offer two to four apples, carrots, wheat, berries or cabbages and it's
yours. Put a saddle on it (made at a workbench) and you can ride it, a good deal
quicker than on foot. F gets you down, and it waits where you leave it.

**Town horses.** The animal handler saddles the town's horses one by one
(with leather from the stores, or bought in). As a citizen you can right-click
one of the town's horses to untie it and take it out. If it's saddled, ride
it; if not, you can put your own saddle on. Get down near its stables or
hitching post and it goes back in (your own saddle comes back to you). Anyone
else is told to keep their hands off. If you break the post a horse or any
other animal is tied to, it pulls free and wanders off. A town's or a
trader's horse turns up back at its post about half a day later.

**Leads.** A lead (3 string, by hand) goes on any animal or beast: hold it
and right-click the creature. It follows you about. Right-click a fence post
to tie it there, and right-click it again to take it back on the lead or let
it go. Calm animals never break free. A beast that wants a fight (a wolf, a
slime, a skeleton, a boar you've angered) strains against it. A bar over its
head fills up, and after about 14 seconds (20 for an angry boar) it snaps the
lead and comes for you. While it's tied up it bites anyone who stands too
close. If you get too far ahead, the lead slips out of your hand. Animals
aren't kept in a save, so any leads on them come back to your pack when you
load.

**Cooking with fire.** Meat from a beast that dies while it's on fire (from
a ruby blade, a ruby arrow or a ruby-set armour's flames) drops already roasted.

**Your own wagon.** A wagon is made at a workbench. Set it down, bring a horse of
yours close and right-click the horse to back it into the shafts (or ride up to
the wagon and right-click it). Then right-click the wagon to take the reins.
Anyone's wagon, yours or a town's or a trader's, you can climb into the back of
and sit a while. A covered wagon keeps its canvas up over you, with the sides
rolled up so you (and anyone else riding in the back) can be seen.

**Trading companies.** Three companies of traders wander the roads and never
settle anywhere. Each has a banner on its wagons' canvas and on its horses'
saddle cloths, one or two wagons pulled by horses, a trader or two, a driver and
a guard on horseback. They travel by day. At night they pitch a striped tent by
the roadside, light a fire, park the wagons and tie up the horses, and set off
again at first light. Reaching a town, they camp outside it for a day or two and
trade: their goods from far away go to the shop, the smith, the tailor and the
herbalist and to townsfolk with coin to spare, and they buy food and the
town's produce for the road. You can trade with them, and ask where they're
bound, about the company and about the road.

**Nomads** turn up a little more often, and some bands travel with a plain
wagon and a horse or two, with no banners.

**Breaking away.** A town far from its capital that pays its tribute and gets
little back grows restless, and more so under a harsh ruler, a high tax floor or
a hostile realm next door. The notice board shows how much support there is for
leaving. When enough people want it, the town declares itself a free state,
with its own colours on the map, and its old realm counts it as hostile. A town
close enough to another realm's border may swear itself to that realm instead,
which its old realm takes even worse.

**Walls and gates.** City gates have real gates. They stand open by day. At
night a guard on watch shuts them ("Closing the gates for the night!") and opens
them again for anyone who needs to pass, closing them about five seconds after. From inside you can lift the bar
yourself; from outside, with no guard nearby, the gate stays barred till morning.
When a walled city has grown past its walls, the builders put up a new ring of
wall round the houses outside, with gates where the roads go through.

**Herbalists** are fairly common in villages and towns as well as cities. Outside
cities they sell herbs and salves, not potions (and nobody brews potions until
the realm has learned Alchemy). Townsfolk who are ill or hurt go
to them to be tended.

**Setting things down.** You can put what you're holding down on the ground (B).
It stays where it is: walking over it doesn't pick it up, and it doesn't get in
anyone's way. Mine it to take it back. Pointing at it shows what it is and whose.
Something on a table or counter sits on top of it, so it's drawn above
neighbouring blocks that are lower down.

Townsfolk only set things down for a reason. At the tavern a barkeep, innkeeper
or cook brings a meal to the table for someone who's paid for one. They sit and
eat a while and leave a dirty dish, which the staff come round and clear. A
merchant sets out a thing or two they have plenty of on the counter beside them.
It's still for sale, and they take it off when it sells out. Taking something
that isn't yours (someone's dinner, a piece off the counter) is theft if someone
sees, and a piece taken off a merchant's counter is gone from their stock. If
nobody sees, the merchant notices it's missing later.

**Thefts add up.** Several things taken from the same building (or the same
owner) within an hour or so count as one theft of all of it, not a string of
separate ones.

**Curfew.** Where there's a curfew, a guard on night watch who sees you out in
the streets after ten comes over and tells you to get indoors. If you're still
out a little later, they fine you. Guards also send townsfolk still out after
curfew home.

**Funerals.** Mourners stand spread out along the graveyard paths and just
outside the gate, a pace apart, with the priest at the foot of the grave.

**Bigger towns.** Villages and towns start with a few more people and a few more
guards, and a place needs more people (26 for a town, 50 for a city), buildings
and money to move up a size.

**Busy hands.** You can see what people are doing. Dice players throw two real
dice onto the table and cheer or groan at the faces. Food goes down a bite at a
time: the plate's picture gets smaller and crumbs and chunks of the food fall
off it (you get them too when you eat). At the tavern the barkeep pours, a mug
of ale is set down in front of whoever's drinking, foam flies with every sip,
and when they're done an empty mug is left on the table for the staff to clear.
Cooks go back and forth to the hearth or oven with the pot on and steam
rising, and someone at home puts breakfast on of a morning. Smiths throw
sparks, carpenters sawdust, bakers flour; pipes smoke, lutes give off notes,
scribes blot ink. Merchants toss the coin and hand over what you bought.

**Roads between towns** don't run straight. They find a way across the land,
with bends and corners, and they're built a stretch at a time by the builders
of the towns at each end, working out from both. Go to the end of a road being
built during working hours and you'll find the crew there, digging. They walk
out from town to it in the morning and back along it in the evening (and when
it's finished), never just appearing or vanishing where you can see. Every
realm pays for its roads from the capital, however far it is from you: out
from the capital to each of its towns first, then between its towns, then to
a friendly neighbour. Free towns on good terms with a neighbour ask for one by
letter. On the world
map a road shows as a line through each square it crosses: straight across,
straight down, or round a corner. Every town starts with a builder, and takes
another on if it loses theirs. When a ruler or a mayor dies, someone always
takes their place.

**What the realm knows.** Every realm (and every free town) works through a
tree of learning: four branches of seven arts, each starting from one root,
splitting into two lines and joining again at a capstone that needs both. An
art needs the one before it on its line.

| Branch | Root | One line | The other line | Capstone |
| --- | --- | --- | --- | --- |
| Economy | Bookkeeping: taxes bring in a tenth more | Guild Charters (master merchants) → Gemcraft (jewellers, jewelled gear) → Banking (treasuries earn interest) | Market Days (merchants come nearly twice as often) → Caravan Law (merchants travel faster and are harried less) | Trade League: trade warms relations half again as fast, tariffs rankle half as much |
| Warfare | Drilled Watch: guards are tougher and hit harder | Archery (guards carry bows) → Cavalry (the watch rides out, armies field riders) | Muster Rolls (levies half again as large) → Field Fortifications (log walls in battle, town walls sooner) | Steelworking (steel swords), then Siegecraft: a won battle takes the town behind it far more often, capitals too |
| Law & Society | Written Law: the ruler sets how many stand watch | Alchemy (potions) → Hospitality (blue hearts from beds) → Schools (research a quarter faster) | Prisons (a great prison for the capital, fewer escapes) → Conscription (elders and children may be drafted) | Embassies: alliances come easier, wars are declared half as often |
| Engineering | Masonry: building goes a quarter faster | Clean Wells (blue hearts from wells) → Watermills (fields yield more) → Aqueducts (more children born) | Surveying (roads half again as fast) → Cranes (building faster still) | Fortification: walled towns hold far better |

Some realms start with a first step their culture holds dear. The ruler (a free
town's mayor) chooses what's studied next: their own leanings, their people's,
and what's going on (raids and war call for arms, an empty treasury for trade,
unrest for law). Ask a mayor "What are our scholars studying?" to see the tree:
the four branches run out from the realm's crest in the middle, each art an
icon. Hover one to see what it does, scroll (or +/-) to zoom, drag (or the
arrow keys) to look around, and click an art to fly to it and open a side panel
with what it does, its story, how much study it needs and what it leads to.
Learned arts glow, the one being studied shows how far along it is, Home or
Space brings the view back to the middle, and Esc closes the tree.

**Research.** The study is done by researchers at an academy (scholars at the
library help a little before there is one). A realm's capital, and later its
cities, build an academy once they can afford it and take researchers on. You
can be one too: ask the mayor for the researcher's licence (a town or city with
an academy or library). At a writing desk there, an astrolabe of three brass
rings turns slowly, each with a marked glyph. Turn the selected ring with
A/D or the arrows (the ring inside it turns half as far the other way), pick a
ring with W/S, and when all three marks sit under the pointer, press Space to
write the insight down before the candle burns out. Each one moves the work on
and the town pays you for it.

**Borders.** A realm's land on the map grows as it grows (more people, a
bigger watch, more learning, a full treasury) and shrinks when it loses towns
or wears itself out in a war. Land next to its own towns that a neighbour holds
is wanted most: a stronger realm sets boundary stones there, which is a border
dispute, and sometimes takes the land. A free village surrounded by a realm's
land may swear itself to it. Press V on the map to see the territories.

**Alliances.** Realms on good terms swear alliances, unless their ways clash
(the pious won't stand beside a people who put books above the gods, war-chiefs
won't bind themselves to shopkeepers, farmers and sea-traders can't agree on
anything, and a free state hasn't forgiven the realm it broke away from).
Enemies of the same realm make friends more easily. Allies grow closer, but an
ally's tariff on your merchants is a broken promise, and an alliance that sours
far enough is broken. A small realm long allied to a much larger one of like
mind may join it outright.

**The watch and the draft.** Towns keep their watch up, taking people on when
it runs short. Once laws are written down, the ruler decides how big the watch
is: a light watch in quiet, poor times, a heavy one (a quarter of the grown
folk) when raids come or war is on. A realm that knows Conscription, losing a
war, can draft the elders, and in a desperate one the children too. Draftees
keep day hours, and go home when the draft ends.

**Raids.** Hostile realms send small raiding parties over the border at night:
three to five of the watch and the boldest of a border town, after coin and
stores, not land. Riders are seen on the road beforehand: merchants and
caravans keep away from the town, and the notice board warns of it. The watch
turns out, and rides out on horseback to meet them where the town keeps horses
or the realm knows Cavalry. If you're in town, the raid happens in front of you:
raiders in their realm's dark colours, hooded, some with torches, come in over
the fields making for the square, fight whoever stands in their way, grab what
they can and run. Townsfolk scatter and ring the bell. Fighting raiders is no
crime. A raided town builds its wall sooner (for less, with Field
Fortifications), and every raid sours the two realms further.

**War** is rare and needs a reason: land the two keep quarrelling over, raid
after raid, merchants beaten and robbed, a town that broke away to be brought
back, a vassal that threw off its lord, broken promises. The two realms must
already hate each other, and the attacker must think it can win. A realm at war
calls on its allies (one that won't come breaks the alliance) and its vassals.

Every few days the armies meet near the front, out in the fields before
whichever town is on the back foot. It's announced the day before in the towns
on both sides and marked on the map with an X. Each side's captain picks a plan:
a frontal assault, a flanking attack (better with cavalry, on open ground), a
pincer when they have the numbers, holding good ground (woods, rocks, a ford), a
fortified line of log walls and stakes (Field Fortifications), a feigned retreat
that turns on the chasers, or, badly outnumbered, falling back (or making a
stand with the town at their backs). Plans beat other plans, and the ground
favours some. The soldiers are real people from real towns, and those who fall
are buried at home. A decisive win can take the town behind the field.

**Called up.** If you're a citizen of a realm at war, you're called to its
battles: when one is planned you're told where and when (it's marked on your
map), and reminded within the hour. Be on the field when it starts and stay in
the fight (the other side knows which line you're in), and the realm pays you
for it. Stay away, or leave the field, and you're named a deserter, wanted in
every town of the realm until you answer for it in one of them (the charge is
then dropped everywhere). Locked up at the time? You're excused. Fall in the
battle and you may only be knocked senseless: you lie there till it's over, and
if your side loses you wake up a prisoner of war in a cell in the enemy's
capital, your weapons taken. They let you go after a few days, or at the
peace, or you can try to break out.

**How big an army is.** Each side can call on its watch (the garrisons of its
towns, a few left at home) and a levy of its grown folk (bigger in martial
realms and with Muster Rolls, smaller among merchants and scholars), so a large
realm with a big watch can field far more than a small one. How many actually
march is the leader's call: at least a third of what they could raise, more for
an all-out assault or a pincer, fewer to hold ground or fall back, more when
they're defending their own fields or brave by nature, fewer when the war has
worn them down or they're badly outnumbered. Levies carry spears. The battle
report says how strong each side was and who led it.

**Prisoners.** Not everyone who falls in a battle or a raid dies: many are
knocked out, and those left lying on the field when their side loses are taken
prisoner. Captives are marched to the captor's capital and locked in a cell in
the jail. When the cells run out, the capital builds a stockade, or with the
Prisons art (Law & Society) a great prison with room for scores. You can visit
them: by day they sit in their cells and will talk, at night they sleep. Two
realms holding each other's people trade them, prisoner for prisoner; a realm
with coin to spare buys its people back (¤40 a head, more readily from a kind
ruler and once the fighting's over); and captives from a realm the captor isn't
at war with (raiders caught after a raid, say) are let go after ten days or so. A rare prisoner
picks the lock at night and runs for home; the watch gives chase, and a crowded
stockade leaks more than a prison. When peace is made everyone held is set
free.

If you're nearby, the battle is fought out in front of you: two lines in their
realms' colours, wings swinging round, walls going up, the hurt falling back,
and the side that breaks running for home. You can join in, on either side.

Wars wear realms down. Every week, every lost battle, adds to the weariness,
which makes towns restless: some break away, and a town near the front on the
losing side may open its gates to the enemy. Allies on a losing side may make
their own peace, or betray it and go over to the enemy. In the end the wearier
side sues for peace: a truce and nothing won, a town ceded and coin paid, or,
badly beaten, service to the victor, paying tribute every week until it's
strong enough (or angry enough) to throw the yoke off. The notice board shows
your realm's allies, lord or vassals, its war and how it's going.

**By raft.** Raiders don't only come over the border. A realm with a town on
the sea, a lake or a river can put a party on rafts and strike a town on the
water much further off (beyond any border). The rafts are sighted a night or
two before; if you're there, you see them paddle in off the water, drag
themselves up the bank and make for the square. An army bound for a town far
over the water goes by raft too.

**Peoples and their ways.** Each people cooks its own food: herb pottage and
apple tart in the vales, fish chowder and smoked herring in the north, spiced
lentils and flatbread in the south, maize tamales and hot cocoa in the
jungle, goulash and oatcakes in the mountains. Taverns cook the hot dish and
bakers bake the rest. They dress in their own colours and patterns, build
in their own stone and timber, and hold their own feasts (Harvest Home,
Midwinter Blot, Lantern Night, the Rain Dance, Forge Day and more).

**Faith.** Every realm has a faith of its own, with its own god, symbol, holy
day and feast; a free town keeps the folk ways of its people. Each faith
asks something of the faithful: no meat, no fish, no strong drink, no work
on the holy day, no hunting near town, no felling the old trees, no weapon in
a temple. Break a custom in front of people and they think a little less of
you (and say so), but it isn't a crime. Ask anyone about their faith and
customs, and nothing a faith forbids is ever on its tavern's menu.

**History and legends.** Every town has a past: who founded it and when,
fires, floods, sieges, plagues and omens, what it's famous for, and the old
story told round the fire. It's cut on the plaque by the statue on the square,
written in the library's books, and told by anyone you ask (children tell the
ghost story). What happens now goes into it: raids, battles, a new ruler, a
town become a city, bandits seen off. A hero of the town gets a statue on the
square (you, when you're named Hero; the bravest soldier of a decisive
battle; whoever stood out in a fight you were drafted into).

**Crime among the townsfolk.** A rare few have a vice: light fingers, a short
temper, no love for the laws. Now and then they act on it in front of you: a
purse lifted, a brawl in the street, a rant on the square against the taxes.
Whoever sees it shouts, the nearest guard comes, takes them in and walks
them to the cells, and the mayor hears it in the morning: a fine, a day or
two in the cells, or, for a third offence, exile. The exiled take to the road
as adventurers, start again in another realm, go off with the nomads, or join
the bandits.

**Bandits.** Exiles and outlaws band together in the wilds: a ring of tents and
a fire well away from any town. They rob merchants on the road, raid weak
villages by night (fought out in front of you if you're there), and move camp
every week or so. Go too near their fire and they warn you off, then set on
you. The towns they hurt put a price on their heads, posted under WANTED on
the notice board; bring one down and claim it from the mayor, and rid a town
of a whole band for its gratitude. Adventurers go after the bounties too. A
realm losing a war, with coin to spare, may hire a hungry band to fight for
it.

**Markets.** Sell a flood of something in one town, or buy it all up, and its
price moves there and, over the next days, in the towns round about. The
trade window says when something's cheap or dear here, the notice board lists
what's going cheap and what's short, and folk mention it. Merchants come to
buy up what's cheap and carry it where it's dear (and prefer to take their
goods where they're short), which evens it out; left alone, a market settles.
Keep a town supplied with something for weeks and it builds to use it: steady
iron brings a new smithy, timber a workshop, grain a bakery, cloth and leather
a tailor's, herbs an herbalist's (if the stone, timber and coin are there).

**Lives.** People change jobs, take up a trade the town lacks, open a shop of
their own with their savings (and run it), go out of business when trade dries
up (CLOSED on the sign), get made Captain of the Watch, or leave to seek their
fortune and turn up years later as a merchant visiting home. There are
affairs, partings, families feuding and shopkeepers who can't stand each other;
the gossips will tell you, and feuding neighbours have words when they pass.
People move for work, for love, or for a better mayor.

**Good times and bad.** A thriving town (coin in the coffers, people fed and
cheerful, shops open) hangs banners in its colours by the hall, the tavern and
the temple; its streets and its tavern are busy and its music quick and
bright. A struggling one boards up the windows of its poorer houses, has
beggars on the square and a quiet tavern, and its tune goes slow and minor.
Each people's music has its own sound, and it all changes back as the town's
luck does.

**Fighting.** Nobody strikes in an instant: every blow is wound up first (a
red "!" over the attacker and the ground it will hit lit red), so you can see
it coming. Your own blows too: barely a moment with a fist, a long haul back
with a war hammer, and once a swing has started you're committed to it (no
stepping away, no rolling out of it); if they've moved off by the time it
comes round, it whiffs. With a weapon in hand a click always swings (at the
air, if nothing's there; it never digs). Roll clear with Space (on the move
too): a quick tumble, faster than running, that carries you past someone in
your way, then a moment's slower step as you find your feet. Take it on a
shield (hold the right mouse), or hit them first and knock them off their
stroke. Raise your guard in the last instant before a blow lands and it's a
parry: a crack of light, the world holds still a moment and slows, sparks fly,
and they reel back dazed for a few seconds, wide open to a riposte.

Stamina is counted in points (about ten, more with Endurance; the pips under
your hearts): a punch costs one, a blade two, heavier arms three to five, a
heavy blow twice that; rolling and taking blows on a shield cost some too, and
it comes back slowly when you ease off. Run out and your guard breaks.

Blows land with weight: the moment holds for an instant on a hit, sparks and
dust fly, the target's knocked back, and the swing itself is drawn big (the
weapon hauled back and trembling, then whipped round in a wide arc with a smear
of light, or jabbed straight out; the body lunges in after it). Take a hit
yourself and the screen jolts and reddens at the edges.

Each weapon fights its own way: a sword cuts, a spear or halberd thrusts two
paces, an axe chops slow and heavy, a mace or flail staggers (a flail swings
round the edge of a shield), a dagger stabs twice, a quarterstaff, greatsword
or battle axe sweeps everything in front of you, a war hammer flattens. Heavier
arms come round slower, for enemies as for you. Two-handed arms (greatsword,
battle axe, war hammer, halberd, quarterstaff, and every bow and crossbow)
leave no hand for a shield: it's slung on your back while one's out. A
one-handed blade can go in the shield arm instead, for a second blow hard on
the heels of the first; some guards, bandits and adventurers fight that way
too. At range: a hunting bow, a longbow (further, harder, slower), a crossbow
(bolts that punch through a raised shield), a sling (it throws any cobble) and
javelins (thrown, and left lying to be picked up). Smiths forge the new arms;
the trapper sells slings and longbows, the carpenter quarterstaves.

**Shooting.** Hold the mouse button to draw a bow (wind a sling, crank a
crossbow), aim with the mouse, and let go to loose: the arrow flies the way
you aimed and strikes the first thing in its way (a wall stops it). A dotted
line shows where it will go and how far, turning gold at full draw; a full
draw flies further and hits harder, and one let go too early is let down
again (you keep the arrow). Drawing slows your step and costs a little
breath, holding a full draw more (a cocked crossbow holds for free), and
there's no rolling with an arrow on the string; right-click lets it down.
Aim at someone's head and an arrow that takes them there strikes half as hard
again; archers can do the same to you. Anyone carrying a shield and facing
the archer turns most arrows (crossbow bolts often go through). A bow never
digs; a javelin is thrown at once, where you aim.

Each beast fights its own way (wolves lunge, or snap quickly close in; slimes
slam the ground all round; a boar lowers its head and charges), and someone
fighting bare-handed jabs, or now and then throws a big swing from the
shoulder. Skeletons carry what they found: a sword, an axe, a spear, a club,
or a bow (and keep their distance with it, loosing arrows). At night there
are worse things: ghouls, quick and low in twos and threes, that rake three
times from one wind-up (each stroke taken on a shield costs breath; roll or
parry rather than hide) or spring at you from two paces off; and
will-o'-the-wisps, drifting lights that keep away from you and lob balls of
cold fire where you stand, marked on the ground before they burst (keep
moving, and run them down; they flit off when you get close). The watch is
hard to beat: guards hit harder, string two or three blows together (each
reaching only as far as their weapon does), and if you only step aside as a
blow comes they follow you and strike where you are (roll, or block). They
carry all sorts: swords and shields, sabres, spears and halberds, axes, maces
and flails, greatswords, bows (where the realm has learned archery). Sworn in
as a guard yourself, you're issued whatever the watch's rack has that day.

**Stones in a fight.** A gem set in a shield works when the shield turns a
blow (and more so on a parry): a ruby singes whoever struck it, a sapphire
chills them and makes parrying a touch easier, an emerald halves the breath a
block costs and mends you a little, a topaz may dazzle them, an amethyst
throws them back a pace. One set in armour works when you roll as well: a
ruby leaves a burst of flame where you were, a sapphire makes rolling cheaper,
an emerald brings your breath back quicker, a topaz makes the first blow out
of a roll a sure, hard one, and an amethyst knocks aside whoever you roll
past.

**Dice.** With dice in hand, right-click to throw them on the table in front
of you (or the floor), like anyone in a tavern. Someone at the table who
plays may take you on: they throw after you, and the higher throw takes a
coin off the other.

**Wildlife.** Butterflies over the grass on a fine day; songbirds nesting in
the crowns of the trees, flitting down to peck about and off again if you
come close (and asleep in the nest at night); owls on the branches after
dark, hooting, eyes catching the light, gliding from tree to tree. Pigs,
sheep and cows graze out on the grass, and every farming town keeps a few by
its fields.

**Potions for a fight.** Herbalists (where the realm knows alchemy) brew a
Tonic of Deep Breath (more stamina), a Second Wind Elixir (it comes back
faster), Berserker's Brew (harder blows) and a Quicksilver Draught (quicker
ones), each good for two or three hours.

**Who you are.** Seventeen specialties and eighteen traits on the character
screen, among them Duelist, Shield Wall, Marksman, Tracker, Tinker, Cook,
Scholar, Horseman and Sailor; Nimble, Tireless, Sure-Footed, Iron Stomach,
Devout and Silver Tongue; and flaws such as Clumsy, Short of Breath, Outlander
and Notorious, each of which gives a stat point back.

**Talk.** Ask anyone "How are things?" and they make small talk that's
made up as it's said, about what's around them: the weather (when it's foul,
everyone's talking about it), their own trade, their partner and children by
name, the neighbour who never gave the ladder back, what's dear or cheap on the
market, hard times or good ones, a war, the next feast, the town down the road,
what the scholars are working on and what they've just mastered, the town's
ship, where the portal on the square goes, the prisoners out at the quarry,
aches and cures, the goat that got out, old stories, chores.
Underneath is a phrase grammar (sentence frames with choices in them, so a few
hundred frames make many thousands of sentences) and word chains trained on
what the frames make: everyone's talk on a topic is learned once and shared,
and each kind of speaker (their people, manner, quirks and trade) adds a small
chain of their own on top, so it finds new sentences without gluing half a
line about rain to half a line about bread; lines that trail off or repeat
themselves are thrown back. (The talk itself lives in game/talk/corpus.js:
adding lines is adding frames.) One thought leads to
another now and then ("Mind you, ..."). Then it's said in their people's way
(northerners say aye and bairns; southerners call you cousin), their own manner
(formal, rough, chirpy, terse, gruff) and their quirks (pious, gloomy,
superstitious, gossipy, nosy, stingy, absent-minded...). Folk in the street
chatter the same way.

**Building styles.** Northern longhouses have horns on their gable ends and
shuttered windows; southern houses hang striped awnings over the door and
keep pots of flowers on their flat roofs; forest folk let their thatch
overhang the walls, grow vines up them and set carved posts by the door;
highlanders raise stone pinnacles at the corners of their roofs; the vale
folk keep window boxes.

**What a realm knows.** Nothing the tree hasn't unlocked: no forge or
blacksmith without Metalworking (an early step, which smithing peoples start
with; elsewhere the watch carries wooden spears, clubs and stone), no bows in
the watch without Archery, no steel without Steelworking. Every town has
somewhere to study (a small Scholar's Study if nothing better) and at least
one researcher, so free towns learn too; the mayor spends coin, timber and
stone fitting it out, three times over, and each makes the study faster. The
perks are stronger, and some show once they've settled in (days later, the
capital first): a square paved in stone (masonry), gravelled lanes and cobbled
streets (surveying), helms on the watch (drill), archery butts (archery), hay
stacked by the barns (watermills), children with their books (schools), guild
awnings over the shops (guild charters).

Every realm starts out knowing something already: one to seven steps of the
tree, more for a big realm of cities, fewer for a handful of villages, chosen
mostly by its people (highlanders build and forge, northerners fight,
southerners trade, forest peoples keep law and healing, valley folk farm and
build) and what it holds dear, a little by chance; nothing past the middle of
the tree.

**Travellers you follow.** Follow a trading company (or a merchant, an
adventurer, settlers, townsfolk on an outing) down the road and into the town
they're bound for, and they arrive there with you: the company makes camp, the
merchant sets up at the market, the villager goes home, from the spot where
they walked in, even if their journey's reckoning had them arriving later (or
earlier). The world map marks a trader where they really are when they're on
the road near you, one mark per company.

**The world map.** Smoke rises over a town raided in the last few days; a
bandit camp shows once someone has told you of it (or you've seen its smoke;
a Tracker from further off); armies march toward tomorrow's battlefield under
their banner; and a few gold specks move along the roads where the merchants
are.

**Raids.** Bandits on a raid go through the houses for the chests, throw
torches onto roofs that will burn (a haystack or a fence, if the roofs are
slate), and leave the town marked as raided. Fire spreads a little, burns
away what it catches, and rain puts it out sooner. A band hired for a war
stands on the flank of the battle in no colours, and runs the moment the day
looks lost.

**Hard times and good ones.** Farmers sow whatever's short (or whatever fills
a belly, in a famine); a smith out of iron sends to wherever it's cheap, or
mends pots and makes stone tools till it comes, and turns to swords and mail
when iron's cheap. Those who leave to seek their fortune may become merchants
who visit home, settle far away, come home rich, come home with nothing, or
never be heard of again. Famine and long poverty send families away in waves
to better-off towns, bring crowds to the town hall, drive the desperate to the
bandits, and give a starving realm a reason to go to war over its neighbour's
fields. Now and then a crowded town sends a few families out to found a
village: you can follow them down the road and over the wilds, see them pitch
their tents and watch their builder raise the first houses; it goes on the
map like any other village.

**Rulers with a dream.** Some rulers (not all) chase one: a merchant prince
builds roads twice as fast and market halls in every town; a zealot sends
missionaries over the border and forces the faith on what the realm
conquers; a warlord takes any border quarrel as cause for war.

**Faiths.** Each faith has its own clergy (godi, shamans, forge-priests,
star-readers...), a virtue it prizes, its own way with the dead (pyres, boats,
cairns, burial, a tree planted over them) and a sacred beast; new taboos too
(mushrooms, digging near a mountain town, harming the sacred beast). Faiths
travel the roads with the merchants until a town turns; a conquered town keeps
its old gods unless its new masters force their own on it, and then it
resents the new taboos for weeks (and a realm of the old faith has cause for a
holy war). The devout go on pilgrimage to their faith's holy city.

**Histories.** A town's past fits its people: northern towns remember raiders
from over the sea and the Long Winter, southern ones droughts, star-readers and
caravans, forest towns fevers and floods, mountain towns mine collapses and
silver strikes; its realm's values add their own (a war memorial, a guild
charter, a holy relic). Founders, legends and haunted places are each
people's own.

**Choices on the tree.** The tree has 48 steps, and seven of them come in
pairs where a realm must choose: free trade or customs houses, banking or
guild monopolies, a shield wall or great weapons, longbows or crossbows,
clemency or iron law, schools or apprenticeships, aqueducts or granaries.
Learning one side bars the other for good (crossed through on the tree), so
realms grow apart; rulers lean to the side that suits their people and their
temper. Every step says exactly what it does ("Taxes bring in 20% more in
every town"). Work on a step that gets barred, or that's put aside, isn't
lost: it's kept, and picked up again if it can be.

**A town's share.** Each town's study counts toward its realm's, and the town
remembers what it put in. When it changes banner (taken in war, sworn to
another realm, or breaking free) it loses whatever its new realm doesn't know,
but its work goes with it: a town that did a fifth of the work on
metalworking brings a fifth of metalworking to its new realm (all of it, and
the realm learns it there and then).

**Great works.** The far ends of the tree:
- *Battering rams and catapults.* Armies bring them to battle: catapults
  behind the line, each with a crew, lobbing stones into the enemy (they
  fall where they're aimed, and hurt whoever's there; roll clear), and a ram
  rolled up to the wall of a walled town. If the attackers carry the field
  and take the town, you see the ram go on to the wall and break through; the
  town's builders mend the breach later. You can hack an engine to pieces.
- *Trade ships.* A town on a river or the coast builds a pier and a great
  ship. Up to five of its merchants sail together to ports abroad, faster
  than by road and with three times the goods; you see them walk the pier,
  the ship cast off and sail out of sight, and come home days later with a
  good profit for the town.
- *Portals.* Every town of the realm raises an arch on its square. Step
  through (a small fare if you're not of the realm) to any other town of the
  realm; merchants, visitors and armies use them too. A town taken by another
  realm goes dark: its arch is closed to its old realm (and lights again if
  its new masters know the art).
- *Prison labour.* By day the prisoners go out to quarry stone and cut wood
  for the town, one guard for every two (as many as can be spared; none,
  and they stay in the cells). Each day worked takes two off a sentence, and
  prisoners of war go home after eight days' work.

**Wars on the ground.** An army on the march is where the map shows it:
mustering in its town, then a column on the road to the field. Battles come
the same day they're called, a few hours on, and begin as soon as both lines
are drawn up. Soldiers walk up to their places and off again afterwards;
nobody appears or vanishes in front of you.

## Round 26: old places, the Kavorent, and where you come from

**Openings.** A new character's story opens with where they come from.
*Castaways* begin on the deck of the ship that brought them, out on open
water at sundown: walk the deck (WASD) and talk to the crew (F): the captain
at the wheel, the first mate, the navigator, the cook, the deckhands, the
lookout, a scholar bound for the Kavorent spires, the cabin child. Each has a
few things to say and to be asked, and between them they'll tell you where
you're bound and why you were aboard (it depends on what you brought). Then
the wind rises: cloud comes over, the rain starts, then it pours slantwise;
lightning walks over the sea, the crew run about shouting, seas come over
the rail, until a bolt strikes the mainmast, the canvas burns, the deck
heaves and everything goes black. A few lines in the dark, and you wake on
the beach. *Natives* watch their home town build itself up out of the bare
ground as its history is told year by year (the hall and the square first,
then outward street by street, each house rising floor by floor, the walls
last), then see it as it is today, its people about their day, and the
camera comes down at their family's door. Enter skips either.

**Old places.** The world is bigger now (40 by 29 regions), and in its wilds
are the places of its past: barrows (sealed doors in the turf), collapsed
mines (shafts), drowned crypts (sinkholes in ruined chapels), bandit
holdouts (cave mouths), and the Kavorent spires. Every one has a story (who
was laid in the barrow and when; how many were lost when the mine fell in;
how the crypt drowned; whose band holed up in the caves) told in the history
of the town nearest it. You find them by wandering, or ask anyone in town
about "old places round here" and they'll tell you one (and mark it on your
map). Going in takes you to a place apart, made as you reach each floor and
kept as you leave it: two to four floors of rooms and corridors built from
hand-made room kits (guard rooms, ossuaries, flooded halls, shrines,
collapsed passages, galleries, store rooms, and more of each kind's own),
dressed in the stone of the people who made them, linked by stairs and
ladders. Nothing down there runs while you're away.

**Below ground.** It's dark down there: torches matter, and you can set your
own as you go (and carry one in your off hand, as anyone can). Wisps light
their rooms; kill one and it's darker. Skeleton patrols with mixed arms,
ghouls that wait in niches or burst out of coffins when you come close,
drowned things in the black water, and things you won't see on the surface.
Traps and puzzles: pressure plates that set off arrow slits; levers that
open gates elsewhere on the floor; cracked floors that drop you a level;
weak walls with hidden rooms behind; three braziers to light; a flooded
hall a lever drains; and one sealed room a floor, opened only by the sigil
its captain carries. Once its master is dead, a place is done, and its way
in falls shut behind you. You find old coin (a fair price anywhere), old
blueprints (bring them to a mayor: coin, renown, and a push to whatever the
scholars are studying), and relics.

**Relics.** Set one down and a circle of turning runes lights the ground
round it, in its colour: a Hearthstone closes everyone's wounds near it,
slowly; a Vigil Lamp keeps night things out of its circle and burns the dead
in it; a War Totem makes blows struck near it land a fifth harder; a Warding
Idol makes them land a fifth lighter; a Windcharm brings breath back twice
as fast; a Seed of Plenty grows the crops near it twice as fast. Take them
up again any time.

**The Kavorent.** A people before people, not human, whose works make
today's realms look like children's toys. What's left on the surface are
their spires: five-by-five pillars taller than anything, with runes rising
up the middle of each face, fading and coming again. Set a cut stone in the
hollow of a face and it opens on a lift down into the ruin: an utterly vast
place of dark alloy seamed with cold light, a good few days to see all of,
ruined but not dead. Its makers' guardians still keep it, each in its own
way, and they work together: sentinel drones that hang back and fire beams
down a line at you, wardens whose shields turn any blow from the front (and
shelter the drones and menders beside them), menders that weld their hurt
kin back together, arc mites that swarm, golems that stand dormant till
you're close, a Prime in its foundry, and at the bottom the Overseer,
shielded while the power nodes round its hall still burn. Their traps: emitters firing across a hall in turn, walls of light
that drop for the plate that matches a console's glyph, plates to tread in
the order shown, rings of power nodes to put out, vaults under glyph seals.
Their loot is mostly Kavorent Scrap (it sells well, and a smith or a furnace
turns it into iron), Gem Shards (five of a colour fuse into a stone, four at
a jeweller's), now and then a Kavorent Core (one to four in a whole ruin),
and rarely their gear: the Phase Blade (it slips past shields and armour),
the Arc Lance (each thrust throws a lance of light four paces), the Pulse
Caster (it needs no ammunition, only breath), carapace, visor, greaves,
treads, the Aegis Projector (a wall of light no arrow gets through), the
Blink Shard, the Mending Cell, the Field Projector, the Lodestar, the
Everlight, and Alloy Edges and Plating that better a weapon or armour for
good.

**The Ancient Technology Tree.** Give a Kavorent Core to a mayor: a good
deal of coin and a lot of standing, and the realm's scholars begin to learn
the Kavorent's arts. With a core in hand (or once you've given one), the
council's tree has a second page (T): the Ancient Technology Tree, rings of
glowing seals round a turning core, nothing like the realm's own tree. Its
arts cost one to four cores, and some need others first: the Growth Lattice
(crops grow twice as fast under lattices of alloy), Coldfire Lamps (cold
light along every street; night things keep further off), the Glyph Archive
(research twice as fast), the Alloy Forge (the watch's arms edged with
alloy), the Mending Spring (a basin by the well that closes your wounds;
nobody in town stays sick), Ward Pylons (round the town's edge, striking
anything that comes at it), the Kavorent Panoply (every guard in carapace and
visor), the Storm Engine (battles open with lightning falling on the enemy
line) and the Skyward Beacon (a pillar of light from the capital, seen for
days around; trade booms). Every town of the realm puts them up.

**Adventurers below.** Adventurers go down into old places on their own or
in bands, whether you're there or not: they come back stronger, with old
coin and better, or don't come back at all (their gear waits where they
fell). What they bring up they set in their blades or wear. The bravest go
into Kavorent ruins and, rarely, bring a town a core. Places they've been
are lighter of loot and of guards when you get there.

**Fighting, and the body.** A swing at the air lands on whoever's standing
there, foe or not (and a blade in the other hand follows it round). Training
dummies rock and show each blow's damage, and a tally of a run of blows.
Raising a shield or a blade brings it up across you. Wounds no longer close
on their own: food, sleep, potions, herbalists and stones mend you. Each day
you go without sleep takes a point off your stamina (shown on the HUD) until
you sleep it off. Sprinting costs little breath when you're whole, and much
more the more you're hurt. A ghoul feeding on your breath is plain to see.

**Stones.** Every stone works its own way set in a shield. Three new rare
stones: onyx (shadow: blows echoed by your shade, arrows that split, armour
that slips you out of sight), moonstone (moonlight: crescents thrown off the
blade, arrows that mark, armour that wards you) and bloodstone (blood:
wounds that bleed, and armour that hits harder the nearer you are to death).

## Round 27: deeper down

**Floors.** Rooms come in every shape and size now: plain halls, round
chambers, eight-sided halls with their corners cut away, cross-shaped
chapels, L-shaped rooms and ragged caverns, from cramped closets to great
halls. Each kind of place keeps to its own: a barrow's chambers are round
and its passages wander a little; a mine is all caverns and long galleries
joined by twisting drifts; a crypt is laid out by masons, eight-sided halls
and cross-shaped chapels on straight passages; a holdout is caves walled off
square. Passages are routed round the rooms, turning square, rather than
scraping along their walls. The sealed vault, a treasure room and the
master's hall each have exactly one way in, so a sigil door is a single
door across its passage, facing the right way. There's always a way across
a room between its doorways (rubble, pillars and fittings are cleared from
the line if they'd block it). Each place has its own fittings: urns, roots
and cobwebs in a barrow; stalagmites, glowing fungus, ore carts and powder
kegs in a mine; candles, statues, chains and heaped skulls in a crypt;
weapon racks, war banners, powder kegs and alarm gongs in a holdout. Below
ground nobody climbs onto the fittings or the bookshelves, or up onto the
walls. A floor that gives way drops you into the nearest room on the floor
below (never into rock or onto a wall, nor into the master's hall).

**Their own dangers.** In a mine the roof comes down now and then where you
stand (dust trickles first: move). In a barrow the dead reach up out of the
earth for your ankles (roll free). In a crypt a cold draught snuffs your
flame for a moment. In a holdout, whoever spots you runs to strike the
nearest gong, and the whole place comes for you (break the gongs first).
A powder keg broken open, or caught by fire, goes up and sets off any keg
near it, hurting whoever's close, theirs or yours. Each place has its own
dark, its own sounds (drips and whispers, a mine's groans and scuttling, a
crypt's chains, a holdout's fires and far-off voices) and its own motes in
the air (barrow mist, falling grit, pale ghost-lights, smoke and embers).

**Music.** Every kind of place has three tunes: one for exploring, one for
a fight, and one for its master.

**The masters.** The master's hall is behind a great gate. Open it and go
in, and it crashes down behind you. The master wakes, and its name and
title drop in across the top of the screen with its health bar: red, with
a pale trail that catches up after each blow, a white flash as a blow
lands, and a pulse when it's nearly done. When it falls you see
VANQUISHED, the gate grinds up, and it leaves you a relic. A master never
leaves its hall; get out and stay out a few seconds and it settles back
to wait (a little healed). Each kind of place has three masters, one
chosen at random:
- *Barrow*: **the Barrow King** (now also a spectral charge, and rings of
  grave-cold rolling out from him), **the Mound Witch** (blinks away when
  you close in, leaving a chilling mist; sets hexes kindling round you;
  ties a thread of your life to hers that you must break by getting away
  or out of her sight; raises wights), **the Pale Huntsman** (his barrow
  hounds, volleys of three arrows, snares set where you'll step, and a
  mark that doubles it all).
- *Mine*: **the Deep Worm** (now also spits pools of acid), **Foreman
  Gask** (throws fizzing blasting charges, brings the roof down across the
  hall and leaves the rock where it fell, calls his dead miners back to
  work), **the Brood Mother** (webs that hold you, venom that pools, egg
  sacs that hatch broodlings unless you burst them, and she climbs up into
  the dark and drops onto you).
- *Crypt*: **the Drowned Priest** (now also a whirlpool that drags you
  in), **the Ossuary Horror** (now also spikes of bone bursting along the
  floor four ways), **the Hollow Saint** (splits into images of herself and
  trades places with one, throws grave-light in threes, and consecrates her
  hall's floor one square in two, then the other half).
- *Holdout*: **the Bandit Warlord** (now also a war cry and a shield
  charge), **the Twins** (Rook and Wren, together, one bar between them:
  Rook's hammer and charge, Wren's knives and Wren behind you while Rook
  winds up; they swap places when Rook is hurt; when one falls the other
  goes berserk), **Mother Nettle** (flasks that leave the floor poisoned,
  caltrops when you crowd her, and smoke she steps out of behind you).
Lingering dangers (poison, webs, snares, caltrops, whirlpools, mist,
smoke) are drawn on the floor in their colour while they last.

**Loot.** The first floor's chests are poor (odds and ends, a coin or two),
and they get better the deeper you go: potions and ingots, then gold,
gems and good steel. A chest holds only a few kinds of thing, and far
fewer coins than before. Relics are rare in chests now; every master
(outside the Kavorent's ruins) keeps one. Old coin is worth half a gold
piece: any merchant changes them, two for one.

**Adventurers.** Nobody goes down into the old places in the first twelve
days, and after that bands go far less often. Only a place already worn
down by three bands can lose its master to them, and even then rarely.

**Fixes and smaller things.** Agility gives a little more stamina. The
Deep Mines and Catapults upgrades have icons. Labels on the tech tree no
longer overlap (each tries below, above, then further out; the one you
point at always shows). The world map shows a square's name when you
point at it. The HUD has the stamina bar under the health bar, with coins,
what you hold and where you are below it. The journal scrolls (wheel,
arrows, W/S, Page Up/Down). Bird nests are rarer. A beast hit by an arrow
runs from whoever shot it. Waking from a bed in a house puts you beside
the bed, not on the roof. A torch in the off hand is held upright in your
hand. A shield on your arm no longer stops you eating, drinking or using
things. A duel counts down ("Three... Two... One... Fight!") before your
opponent comes at you, unless you swing first. Hot dishes (stews,
chowder, pottage, goulash, tamales, cocoa, ale) give a little health at
once and more over the next several seconds, more in all than food that
mends at once (the tooltip says how much, and how long). Healing flashes
the screen's edges green. More sounds: eating, gulping, healing, a
heartbeat when you're nearly dead, bones on bone, arrows thudding into the
ground, wings, urns shattering, gongs, fuses, the gate slamming, a roar
and a sting as a master wakes, a victory.

## Round 28: the spire wakes

**The spire.** A Kavorent spire throws a beacon up into the sky from its
top: a column of light with bands climbing it and rings going out. The
ground round it (sixteen paces out) is blighted: the turf violet, the
trees' leaves gone purple, and strange things grow there (voidblooms that
open and close, clusters of glowing crystal, tendrils taller than you with
lights at their tips, watcher stalks whose eyes turn to follow you), with
violet motes drifting up. Its keystones (four of them round the door) have
a hollow cut in them the shape of a gem. As you come near, the camera draws
back to take it in and a dark, alien song plays. Set a cut stone in the
hollow and it opens in a scene: bars come in at the top and bottom of the
screen, the music swells, the camera rises toward the top of the spire,
the door's face comes apart into light, the runes up its sides wake in
every colour and change faster and faster, and then the beacon bursts to
full force with a flash and a boom. The runes on its sides no longer show
once you're inside it.

**Kavorent floors.** Each of a ruin's six floors is lit its own colour:
cyan, then violet, amber, green, crimson and, at the bottom, a pale gold.
The light in the alloy, the glow round every light, the tint of what's lit
and the motes in the air all take the floor's colour. The halls are a good
deal less dark than before. They're dressed to overawe you: sentinels of
alloy twice your height with blades of light, black monoliths with glyphs
climbing them, light-screens throwing a turning glyph into the air,
bundles of conduits with pulses running along them, the husks of fallen
constructs, and vents in the floor that breathe out steam. Halls have
ranks of sentinels; the Overseer's hall has them down both sides, with
monoliths between and conduits along the back. The machinery breathes and
sparks round you (vents puffing and hissing, sparks off the monoliths and
screens, conduits spitting), with deep pulses of sound. The sentinel drone
no longer has a haze of light over its face.

**The masters.** Every master is drawn half as big again, breathing, with
its own colour pooled on the floor round it, a ring of signs turning in
the pool (faster when it's badly hurt), a rim of its light round its body
(white as a blow comes), motes coming off it (embers among them when it's
badly hurt), and a glow of its colour that lights the dark round it. Three
of them walk on legs of their own: the Brood Mother on eight hairy legs,
the Ossuary Horror on six legs of bone with a skull at each knee, and the
Overseer on four alloy legs with glowing joints, its great eye turned on
you. Each foot stays planted where it falls, and steps only when the body
has gone too far from it, half the legs at a time; heavy feet thud and
raise dust. They have new bodies too: the Brood Mother's banded abdomen
with its red hourglass and her working fangs, the Horror's heap of the
dead with red light through its ribs, the Overseer's great ring of alloy.
The Hollow Saint's images look just as she does. Masters are tougher:
30% more health and 15% harder blows.

**Two scenes.** The first time you go into a master's hall, the camera goes
to it as it wakes, the hall's fires catching one after another, then a
roar and a shockwave, and back to you (nothing moves while it plays). When
it falls, the world slows to a crawl, the camera goes to it as it flickers
white and comes apart in its own light, then a flash, rings of light, a
boom and the fanfare.

**What you find below.** Anything you find in an old place isn't yours
until you've brought it back up. Die down there and it all spills out
where you fall (half your coin with it) into your pack, left lying on that
floor, glinting so you can find it; go back down for it (you're told when
you come near it). Climb out alive and it's yours for good. The HUD shows
how many things you're carrying that you'd lose. (A place you've beaten and
that's shut behind you takes nothing from you.)

**New below ground.** Some chests, deeper down, have teeth: reach for one and
it wakes as a mimic, and gives up what it held when you kill it. Rows of
spikes in some passages come up in turn (a rattle and a puff of grit first):
time it and go through between. An old idol stands in some floors with its
eyes burning: lay a hand on it for a blessing (an hour of harder blows,
quicker swings or quicker breath, or your wounds closed), once. Cracked
floors that give way are gone.

**Fixes and smaller things.** Peddlers and merchants on the road change up
to a hundred old coins a day (a shop in town, thirty); the trade window
says how many more they'll take today. A spear thrust north or south now
points the way it goes, and thrusting north it's drawn behind you, not over
your head. The holdout's cave mouth is cut into its rock face in the rock's
own texture, at the right height. Enemies close by find new paths sooner
(and as soon as you move). With no room in your pack, things on the ground
are no longer drawn toward you. A wisp outside can no longer lob its light
into a building.

## Round 29: the blight below, and the Overseer's works

**Stranger halls.** Kavorent ruins have far more oddly shaped rooms:
diamonds, four-pointed stars, hexagons, wheels (a ring round a hub with
spokes across), crescents, rooms with toothed walls, wedges and zigzags,
among the old rectangles, octagons and crosses. Labs and archives take
some of the new shapes too.

**Blighted rooms.** On each Kavorent floor a room or a few (more the deeper
you go) has been got into by the violet blight from the surface: its floor
gone violet with veins of light, the blight's growths coming up through it,
much of the alloy round it eaten through, spores drifting and a whisper
when you walk in. The constructs in it are infected: they glow faintly
violet round their edges, are a quarter tougher, and fight differently. An
infected drone blinks to your side; an infected warden or golem lashes out
with a tendril that drags you to it and slows you; an infected mender
heals its infected kin (and itself); an infected mite bursts in a cloud of
spores, and any infected thing that dies leaves one behind.

**The Overseer's works.** Besides its beams and its grid, the Overseer now
cycles through four works, faster once it's badly hurt. *Force walls*: it
marks out two or three lines near you, then raises walls of light along
them that change the hall for a while before they fade. *The rush*: a red
lane marks where it means to go, then it charges down it, throwing aside
anyone in its way, and ends in a slam that knocks back everything round
it (and leaves it dazed a moment). *Spikes*: it fires a ring of alloy
spikes into the floor, charges them with lightning and pulls them up into
a ring that swings round it, cutting anyone it passes, before they fly
back to it. *The great beam*: it draws in light, then pours out a long,
slow-turning beam, three paces wide, that follows you for several seconds
and leaves the floor burning behind it (fire that spreads a little and
dies down after a few seconds).

**Masters break through.** Every master smashes through blocks you've
placed in an old place: in its way while it chases you, or when it's been
held up behind them, it comes for the wall and breaks it apart.

**Spoils.** The Overseer drops two Kavorent cores, four to eight scrap and
**the Overseer's Eye**; the Prime Golem (the guardian standing in a Kavorent
foundry) drops a core. Use the Eye and the Overseer's beam pours from you
for a few seconds, turning after your aim, burning the hostile things on its
line and setting the floor alight; it then needs thirty seconds to
recharge.

**Lighter constructs.** The Kavorent's ordinary constructs (drones, wardens,
menders, golems and mites) have about half the health they had.

**A clearer view.** Coming toward a spire, the camera now draws back
smoothly and gradually (starting further out) rather than in steps, and the
world stays sharp while it does; the same goes for the masters' scenes,
which were blurred before.

## Round 30: masters in three acts

**Big masters are as big as they look.** The Overseer, the Ossuary Horror,
the Brood Mother, the Deep Worm and a Prime Golem now fill three paces
across, as they're drawn. They never stand where a wall would cut into them
(nor charge, lunge, rush, come up out of the floor or drop from the ceiling
into one), nothing walks into them, and nothing shoves them about. A blow,
an arrow or a beam anywhere on that ground lands on them, and you're in
reach a pace from their edge, not their middle. (The others,
drawn half as big again as you, are still one pace.)

**Masters keep moving.** A master no longer stands about: if it's done
nothing and gone nowhere for a moment, it moves somewhere new to fight
from: round you, at the range it likes (close for the brutes, a few paces
off for the Priest, the Witch, the Saint, the Overseer), shuffling about
if there's nowhere better. And it takes a breath between its attacks (a
little shorter as it's worn down), so they come one after another and never
all at once. A master never loses you in the dark of its own hall.

**Three phases.** Every master fights in three phases: whole, worn (a third
of its health gone) and desperate (two thirds gone). As it crosses each mark
it roars, the ground jolts out from it (you're thrown back), the screen
flashes, ENRAGED or DESPERATE flares over it and across its bar, and it
brings out an attack or two it was holding back. Its bar has a notch at
each mark and shows its phase (I, II, III) at the end:
- *The Barrow King*: worn, his crown of frost and grave-blades bursting up
  in three lines toward you; desperate, a wraith's step through a cold mist
  to your back, blade first.
- *The Mound Witch*: worn, her tether and her dead husbands; desperate, a
  ring of hexes closing in on you, and more of her hexes.
- *Foreman Gask*: worn, the roof brought down and three charges at a time;
  desperate, a chain of charges laid to you, going off one after another,
  and the roof down both ways at once.
- *The Brood Mother*: worn, up into the dark and down onto you; desperate,
  webs three at a time and venom left where she goes.
- *The Deep Worm*: worn, the roof shaken down and a tremor racing along the
  floor to you; desperate, down again almost as soon as it's up, and acid
  in threes.
- *The Drowned Priest*: worn, the whirlpool; desperate, the tide from two
  sides at once and his cold thrown in threes.
- *The Ossuary Horror*: worn, spikes of bone four ways and the dead's hands
  up out of the floor to hold you; desperate, spikes eight ways and a nova
  of bone rolling out from it.
- *The Hollow Saint*: worn, consecrated ground and her images; desperate, a
  beam of violet grave-light turned slowly after you (it chills).
- *The Bandit Warlord*: worn, his war cry; desperate, a wall of fire across
  the hall and fire pots in threes.
- *Rook and Wren*: worn, the swap, and Wren's knives four at a time;
  desperate, Rook's earthshaker and Wren's shadow dance (here, there, a
  knife from each).
- *Mother Nettle*: worn, her smoke, and flasks in pairs; desperate, a bloom
  of poison opening out round her, and flasks in threes.
- *The Prime Golem*: worn, the beam from its core and its mites; desperate,
  an overload of beams four ways and then the four between.
- *The Overseer*: whole, its beams, walls of force and spikes; worn, the
  rush, the grid, its beams fanned in threes, and menders; desperate, the
  great beam and arc mites.

**Grander, darker music, climbing with the fight.** Every master's theme is
slower and heavier to begin with, in a darker key: a low drone under it all,
a choir breathing in each bar, brass stabs, timpani on the bar and rolling
into every fourth, and a deep bell with a tritone ringing in it. As the
master moves into each phase the same tune climbs over a few bars rather
than cutting to another (a swell and a timpani roll into it): quicker,
busier, the drums driving and then savage, more brass, and at the last the
tune doubled an octave up.

**The Overseer's sentinels.** The Overseer's shield is held up by its
sentinels now, not by power nodes (those are gone from its hall): it calls
three at once (never more), each taking a post round it with a pulsing rim
of light, a lens turning under it, and a crackling thread of light from it
onto the shield, a dome of hexagonal cells round the Overseer with a sweep
running round it. The shield turns arrows, bolts, stones and pulses (they
glance off in a ripple of light); a blade goes straight through. Kill all
three sentinels and the shield shatters, and stays down for a good while
(fourteen seconds or so) before it can call three more.

**Smaller places.** Most old places now go one to three floors down (a mine
now and then a fourth), and their floors are laid out a little tighter. A
Kavorent ruin goes four floors down (its colours cyan, violet, amber and,
at the bottom, the pale gold), its floors a good deal tighter, with fewer
rooms, one foundry with its Prime Golem, and three vaults. The Prime Golem
has three quarters the health it had. Burial rooms have two or three rows of
coffins down the middle, never more than eight, rather than a field of them.
The Pale Huntsman doesn't come up as a master for now.

## Round 31: below ground, behind locks, and the fine work

**Digging you can read.** Down in the ground (rock or earth over your head,
not a roof), the whole view is cut away at your feet into a plan of the
workings. Rock you'd dig through is dark and hatched; every passage's edge is
traced in light; ore glints in the walls near you; a step up shows a pale
arrow, a drop a blue one; and anywhere the roof's too low to stand is hatched
amber. Surface folk and things overhead aren't drawn over it. The pointer
works on that plan: point at rock beside you and you dig it, and the rock
over it goes too (a dashed square inside the outline shows that), so what
you dig you can always walk into and you can't strand yourself in a tunnel
too low to stand in. Point at the floor and you dig down (it's marked -1);
point at open floor with a block in hand and it goes there, level with you.
(Lock the layer with Z/X and you dig one block at a time as before.)

**Where a block will go.** The block you're about to place is shown with a
dotted line dropped from it to the ground it stands over (that ground's top
outlined, with a cross), and its height against your feet (+1, 0, -2...)
beside it. A block you're pointing at that isn't level with you says its
height too, and holding something to place, the tooltip says "click set it
here", "on top" or "below" instead of offering to mine.

**Quick fixes.** The mouse wheel, with or without Shift, only picks the
hotbar slot now (Z and X still change the working layer). A master the size
of a person (the Barrow King, the Warlord, Wren...) is a little easier to
hit: a blow or an arrow that comes within most of a pace of it finds it, and
its hover box is bigger. A master you died to no longer starts its fight
again when you come back to its floor: it only wakes for you walking into
its hall or striking it, never for the wounds it settled back with (and its
waking scene plays once a place). The darkness no longer flickers while a
master's scene zooms the camera.

**The title's songs.** The title plays one of eight songs, moving on to
another every few minutes and never the same twice running: The Long Road,
Dawn over the Vale (on bells), a Hearthside Waltz (three to the bar, sung in
parts), the Ballad of the Barrows, Under the Banner (a march, with brass),
Far Shores (a shanty), What Lies Below (a slow bell in the dark), and Glass
and Starlight (the Kavorent's scale, as a waltz). What's playing is shown in
the corner.

**A bigger character screen.** The LOOKS tab scrolls (the wheel, the arrows
on its bar, Page Up/Down, or just moving down it) and has more in it: eye
colour, a beard worn full, long, as a goatee, stubble or a chinstrap, marks
on the face (war paint, an inked teardrop, rosy cheeks, a mole, red
stripes), two more hair styles (wavy, an undercut), a tricorn and a leaf
wreath, a belted tunic and a travelling coat, patched clothes, and a
kerchief, a cloak and gloves in a colour of your choosing. On the first tab
you can pick which people's names "another name" draws from. New starting
gear: Herbalist, Smith, Bard and Cutpurse (lockpicks!). New traits: Night
Owl (breath back twice as fast from dusk to the small hours), Steady Hands
(easier locks), and the flaw Squeamish (raw meat and fish do you no good).
Townsfolk now wear some of these too (kerchiefs on fishers, gloves on
smiths and guards, a cloak on a mayor).

**Three more of the holdout's own.** Bandit dungeons have three new kinds,
each dressed their own way:
- *Bombarders* (a scorched apron, goggles, gloves, a bright bandana) hang
  back four to nine paces, light a stick of dynamite ("Fire in the hole!",
  the fuse sparking in their hand) and lob it at you: it tumbles through
  the air, lands, fizzes a moment with the ground it'll throw marked, and
  goes up, hurting anyone near, their own side as well, and setting off any
  powder kegs. Too close to throw, they back off; cornered, out comes a
  knife. They drop dynamite: right-click with it to throw it where you
  point.
- *Thieves* (all in black, cowled and masked) are quick, carry two blades
  (or a short sword and a knife), and slip out from under your blows. Face
  to face in a line with you (a corridor suits them best) they roll clean
  past you to your back, so you're caught between them and the rest. They
  sometimes carry lockpicks.
- *Cowards* (in rags, hunched) keep three to six paces off, shouting for
  help now and then: one or two of their own nearby come running. Left with
  nobody of their own near, they lose their heads and come at you in a
  frenzy, stabbing three and four times a go.

**Locked chests.** A household's own chest is locked (not your hosts', not a
shop's, not a barrel), and most homes now have one. With a lockpick (four
are beaten out of an iron ingot at an anvil; thieves carry them) and
nobody watching, you can pick it: the lock is shown cut away, each chamber
with its spring, driver pin and key pin, the shear line across them, your
pick in the keyway. Flick a pin up (↑ or a click) and its spring brings it
back down; turn the plug (SPACE or a right-click) just as the gap between
its pins meets the shear line and the pin catches. Turn at the wrong moment
and the pick takes the strain; too much and it snaps. A village's iron lock
has three pins; a town's brass, four; a city's, five; a manor's steel, six.
Better locks bind in an order (only the binding pin will set: it's stiff to
lift and quivers when flicked) and the best have spool pins that give a
false set first. Someone coming and you slip the pick out. Picked, a chest
stays open a couple of days until its owners notice and lock it again (and
what you take is still theft).

**The fine work, for the long run.** Fishing, setting stones, study at the
desk and picking locks each have ranks (one to ten, shown in each), rising
with every success, and the work changes as you rise:
- *Fishing*: what bites depends on the water (perch, carp and trout in
  fresh water; mackerel and sea bass in the sea) and on your rank (pike and
  eels for an old hand, more eels in the rain and pike at night, swordfish
  out at sea, and now and then a golden carp). Each kind fights its own way:
  a perch drifts, a carp is heavy and hauls your zone back, a pike rests
  then darts, an eel weaves, a trout zigzags, a golden carp goes
  everywhere. Big ones fight harder and land an extra fish, and sometimes
  something glints on the bottom: keep it in your zone a moment and it
  comes up with the catch. The reel is drawn under the water now: light
  moving on the bottom, weed, bubbles, your zone a net of light, the fish
  itself in its colours with its tail going.
- *Setting a stone*: more claws as you rise (four to six), unevenly spaced,
  a gleam that turns back on itself and later quickens and slows, and
  cracked claws among the good ones that must be left alone.
- *Study*: the rings drift quicker, their gearing varies (the ring inside
  may turn half against, half along, right back, or not at all: shown
  between them and down the side), a fourth ring comes in, and insights one
  after another without a blot run on as a streak worth more each time. The
  sky inside has drifting nebulae and falling stars; blots stay on your
  notes.
- *Lockpicking*: practice widens the gaps and eases the strain.

## Round 32: the rite, the lift, and the floors below

**Falling, and rising again.** When you die the world slows and goes dark
around you, until all that's left is your body lying where you fell, in
whatever you were wearing. YOU HAVE FALLEN, what killed you and what you
lost are written in the dark. Then the Kavorent's rite begins. Twelve glyphs
cut themselves into the ground around you one at a time, each traced by a
point of light, white-hot, throwing sparks. Rings draw themselves between
the glyphs, and the circle starts to turn, faster and faster, with light
pouring up from every glyph and motes spiralling in. You're lifted slowly
back onto your feet and off the ground, a column of light rising through
you. Then the screen goes white, and you're standing where you last set
your rest. A slow lament plays in the dark, and the rite's strange, climbing
song takes over when the circle catches. Space, Enter or R hurries it on.

**Kavorent lifts are a ride.** Going into a Kavorent ruin, or between its
floors, is no longer an instant jump. The world fades away into the lift's
shaft and you stand on its platform: three paces by three, plated, its
seams lit, a ring turning under your feet. The shaft's walls slide past,
with rails on either side, bands of light rushing by and a whole floor's
slab going past halfway. The drive spins up, each band whooshes past, and
it winds down to a stop with a clunk, dust and sparks, before the floor
you've arrived at fades in around you. Nothing can hurt you while you ride.

**Every floor its own.** Each floor of a Kavorent ruin above the master's
was built for something, and you're told what as you arrive ("floor 2 of
4: the Archive"). No two floors in a ruin are alike:
- *the Coolant Works*: glowing basins let into the floor, ringed with vents.
- *the Archive*: aisles of monoliths and light-screens, some still showing
  what they kept.
- *the Dynamo Halls*: pairs of pylons across the halls that arc between
  them in turn, so time your crossing, with conduits along the walls.
- *the Fallen Galleries*: heaps of fallen alloy to dig through or go round,
  and the husks of what they fell on.
- *the Garrison*: sentinels in rows along the walls, and some of them aren't
  statues.
- *the Blighted Deep*: the blight in most of its rooms, with things growing
  in the passages.

Each kind has its own mix of what lives there.

**The spire.** A spire opened with a stone now opens on all four faces, not
just the one you stood at. Its opening scene zooms out smoothly from
wherever the camera already was, with no sudden jump. Its music comes in on
cue: the swell from the first moment, and the full song the instant the
beacon bursts. Music that belongs to a scene now keeps playing for a while
after the scene ends instead of cutting out. The blight around a spire has
a ragged, lobed edge that thins out tile by tile, and in the snow it turns
the snow lavender instead of only catching the odd patch of grass.

**Fights.** Click again while you're still swinging and the next blow is
lined up: it follows straight on, with the recovery cut short, as long as
you have the stamina for it ("combo x2"). One can be queued at a time, and
it lapses if you don't get the chance. No master goes long without
attacking now: after a few seconds without an attack, whatever it has comes
ready, and if even that brings nothing it comes straight at you. Before
this, the Mound Witch could idle for 17 seconds and the Overseer for 11.
The Overseer's shield turns blades as well as arrows, so its sentinels must
come down first. When there's no way round a wall of force (its own or
the ruin's), it switches off the part in its path and goes through, and the
wall comes back up a few seconds later. It leaves walls it has only just
raised around you alone. Attacking it no
longer stalls the game: its many-legged body was being drawn under a
filter every time it flashed, and is now drawn once and filtered once.
Blighted constructs have about two-thirds the health of their kin, and
walking into a blighted room no longer puts up a message.

**Tents.** Tents are big enough to stand up in, about two and a half paces
across, pegged out with guy ropes. They show a doorway with its flaps tied
back, a laced-up back or a long side depending on which way they face, and
camps pitch them three paces apart. Nomads, visiting merchants and
adventurers go into their tents at night and come out in the morning.
While someone's asleep inside, Zs drift up off the ridge.

**Quick fixes.** Starting as an island native in a town that bans drawn
weapons, your weapon is put away and you're told about the law, so the
watch doesn't arrest you on arrival (and nobody is warned for weapons
during a scene). Turning the camera while it's zoomed out now animates
instead of jumping. The glowing particles at bird nests are gone. Clicking
a wagon's bench puts you on the bench (or drives, if it's yours), and
clicking its back puts you in the back. Passengers in a wagon are drawn
whole instead of as a floating head.

## Round 33: the Dagoni Islands

**A much bigger world.** The world map is now 320 by 240 squares, up from
40 by 29: some sixty times the area. Your island, Thessa, is one of three called the
Dagoni Islands, and they sit inside a storm. Beyond it lie two great
continents, Velmarch to the north and Ostria to the east, and five far
isles. Those are land and biomes only for now, with nobody living there.
Only the Dagoni Islands and the storm around them are worked out when a
world is made; the rest of the world is worked out square by square as the
map or anything else looks at it, so a new game starts as fast as before.
(Saves from before this round can't be loaded: the world under them has
changed.)

**The storm.** A ring of wild water surrounds all three islands. Rain gets
heavier and the wind rises as you near it, and lightning cracks overhead.
No raft gets through: paddle into it and it throws you back ("it would take
a real ship to get through"). The same goes for swimming or wading out.
Inside the ring, the sea between the islands is calm, and a raft can cross
from one to another.

**Kharos, the fire island.** Ashlands, cinder woods of black trunks and
ember-red leaves, steaming geyser fields with hot pools and vents, and in
the middle the Sleeper, a volcano with a lava-filled crater. Rivers of lava,
old ones cooled to basalt and obsidian, run down its sides. The ground has
sulphur crusts, fire lilies and scorched patches. Its people are the
Ashborn, who build in basalt and black glass, keep a fire lit by every door
and eat fire-pepper stew and bread baked in the ash.

**Myrrow, the misty island.** Mangrove swamps on stilt roots, moors of
heather and peat, and forests of giant mushrooms, some of them glowing.
Two peoples live there: the Mirefolk, in dark-timbered houses with
mushroom-stalk posts, living on mushroom broth and glowcap tea; and the
Stiltfolk, mangrove-built fishers with barrels and nets by every door,
living on crab boil and kelp cakes.

Each of the three new cultures has its own names, dress, gods and clergy,
rites and sacred beasts, music, history, ship names, festival
decorations, way of talking and stories.

**Volcano.** Every 60 to 100 days the Sleeper wakes. Three days before, the
ground shakes and Kharos's towns hear that it's stirring. When it goes up,
everyone on all three islands hears and feels it: the screen shakes and
flashes and you hear a deep roar. Ash then blots out the sun everywhere for
two to four days, turning the light brown at noon while ash and embers
drift down. New lava flows pour down its sides, glow for a few days, then
cool to black rock and glass where they lie. On Kharos, people die and
roofs burn, the closer to the mountain the worse, and the treasury takes a
loss. The builders then repair the damage. If you're on Kharos when it
erupts, burning rock rains down around you for a while, so keep moving.
News reaches the other islands. `erupt` in the console sets it off now,
and `erupt days` tells you how long until the next one.

**Island creatures.** Kharos has ash lizards basking on the warm ash and
magma crabs with glowing cracks in their rocky backs; both leave you alone
unless you hit them. At night cinderlings drift out: sparks of the
mountain that spit fire at you, and the ground burns where it lands. Myrrow
has fat mire toads in the pools, and shroom crawlers overgrown with the
mushrooms they eat, which puff stinging, slowing spores when you hit them.
At night, hand-sized gloam moths glow like lamps (their dust quickens a
draught), and there are more will-o'-the-wisps than anywhere else. The
islands also have their own ambient sounds: vents hissing on Kharos,
frogs in the mangroves on Myrrow.

**Fish.** Kharos's waters hold the ember eel, which keeps to the warm
water by the vents, and the black snapper. Myrrow's hold the mist carp and
the glowfin, which bites best at night. Each bites only off its own
island.

**Goods and recipes.** You can saw cinder and mangrove logs into planks.
Two peat turves char into coal, and a turf on a stick makes torches.
Three obsidian shards knapped onto a stick make an obsidian blade, which is
sharp and quick. You can forge a harpoon, and sulphur with coal makes
dynamite. Crab cooks like any other meat, and gloam dust can stand in for
feathers in a draught of swiftness. Traders from Kharos carry sulphur,
obsidian, ash bread and blades; traders from Myrrow carry glowcaps, peat,
crab and harpoons.

**Each island's own learning.** The tree of learning is shared, but each
island's realms can learn three steps nobody else can:
- *Thessa*: Royal Roads (merchants come more often), Crop Rotation
  (bigger harvests) and Horse Lords (riders even without a stable, and
  harder-hitting raids).
- *Kharos*: the Sulphur Trade (weekly income), the Obsidian Edge (guards
  armed with obsidian, and harder-hitting armies) and Ash Masks (the
  eruption kills far fewer).
- *Myrrow*: Outriggers (faster crossings, stronger raids by sea), Fog
  Wardens (towns defended better) and Spore Lore (potions without alchemy,
  and townsfolk who heal overnight).

**Across the water.** Realms on different islands deal with each other just
as neighbours do: letters, envoys, trade, alliances, grievances, raids and
wars. Nobody marches over the sea. Soldiers and raiders go from coast to
coast by raft, a crossing of up to 70 squares (the outriggers make it
quicker). They paddle in off the water and come ashore to fight. Traders
cross too, so merchants from another island turn up in port towns.

**The world map.** The map zooms out until the whole world fits and in to
twice the old scale. Use the mouse wheel (toward the pointer) or +/-,
drag it or hold W/A/S/D (or the arrows) to move, and press Space to come
back to where you are. Close in, each square is drawn with its glyphs. A
little further out the glyphs are squeezed into each square. Furthest out,
each square is a dot of its colour, under the fog of where you haven't
been; lands you've only heard of show as an old chart's outline. The
storm is drawn as a ring, the Sleeper smokes on its island, and each
landmass is labelled. The map stays inside the world's edges and is
centred when it all fits.

**Fixes.** Holdout cowards no longer spawn, for now: they were far too good
at keeping out of reach. A town without metalworking no longer hands a new
guard a stone woodcutting axe; it gives them a club instead. A camp that
finds no flat ground by the road it came in on now tries the town's other
roads.

## Round 34: three islands, three peoples

**The voyage.** The castaway's opening now fits the Dagoni Islands. The ship
finds a gap in the Wall, the storm round the islands, and runs it. It is
wrecked on the way through, and you wash up on Thessa.

**The storm on the map.** The Wall is now drawn as banks of black cloud that
drift and roll over each other. Lightning forks through them now and then
and lights up the cloud round it.

**Asking the way.** Anyone you can talk to can be asked about "the islands
and the world". You can ask:
- which island this is, who holds it, and what the other two are like
  (each people sees them its own way);
- how to get to the other islands, which way and how far;
- about the storm, and what the old charts say lies beyond it;
- about the mountain on Kharos;
- the way to the coast, to the nearest lake or river, or to a town.

Children know a little, and say so.

**Laws of their own.** Each people passes laws nobody else does. Its watch
warns you once, then fines you if you carry on.
- *Thessa*: no riding in the streets.
- *Kharos*: a fire tithe (more tax, and the mountain spares the town some
  of its wrath) and the black-glass law (no iron blades at the smithy, and
  obsidian sells cheap).
- *The Mirefolk*: a light after dark or a fine, and the town's mushrooms
  are everyone's.
- *The Stiltfolk*: a share of every catch to the town (fish fetch less),
  and raft dues (¤2 to put a raft in at their shore).

**Festivals of their own.** Each people has its own festival, with its own
stage and posters:
- the Ashborn keep a vigil when the mountain stirs;
- the Mirefolk have a lantern night;
- the Stiltfolk have a tide feast;
- Thessa keeps its fairs.

**Dress.** Each island dresses its own way:
- *Kharos*: ash wraps, hoods, masks and helms.
- *The Mirefolk*: mist cloaks and mushroom caps.
- *The Stiltfolk*: tide wraps, cone hats and shells.

**Towns.** Each island builds its own way:
- *Kharos*: flat basalt roofs with braziers on them.
- *The Mirefolk*: mushroom and moss roofs.
- *The Stiltfolk*: reed thatch, plank decks and mangrove posts.

Each people also has its own lamps, roads and squares.

**Each island's own tree.** Each island now learns from a tree laid out its
own way, with steps dropped, moved and added:
- *Thessa*: horse archers, toll roads, windmills.
- *Kharos*: magma forges, ash fields, glassblowing, fire-walking.
- *Myrrow*: bog venom, tide charts, pearl diving.

**A trade for each people.** Each people has a trade nobody else has, with
its own building and bench. You can take out a licence for each.
- *Thessa*: the windmill and its miller, who grinds flour. The sails turn
  over the street.
- *Kharos*: the glassworks and its glassblower, who makes smoked-glass
  goggles against the ash.
- *The Mirefolk*: the spore cellar and its sporewright, who makes a
  fogsight tincture for seeing at night.
- *The Stiltfolk*: the pearl house and its pearl divers. A licensed diver
  swimming in open water comes up with a pearl now and then.

Each trade's step of the tree makes it better:
- Great Windmills: cheaper bread.
- Glassblowing: cheaper glass, and sales every week.
- Pearl Diving: twice the pearls.

**Music.** Each people has its own sound:
- *The Ashborn*: anvil drums, a buzzing lead, and the mountain's drone.
- *The Mirefolk*: a reed flute, dripping water, and a drifting pad.
- *The Stiltfolk*: steel drums and wood blocks.

Each island has its own tunes for town, for out on the land and for a
fight. Its sound is also laid over everything else you hear there,
dungeons included. Each island's own kind of old place has its own
explore, battle and boss themes.

**Night monsters.** The far islands' nights bring their own monsters, each
fighting its own way.

On Kharos:
- the ash wraith fades out, blinks up behind you, and slows you;
- the magma slug leaves a burning trail, and splits when it dies;
- the glasshide stalker charges down a line, and arrows glance off it.

On Myrrow:
- the bog lurker waits in the water, drags you in with its tongue, and
  sinks when it's hurt;
- the lantern thief snatches your torch or lantern and runs (kill it and
  you get it back);
- the spore puffer swells up and bursts into spores.

**Old places, island by island.** The usual kinds of old place are each
island's own on Kharos and Myrrow. Each has its own stone, dark, motes,
sounds, things lying about, loot and dwellers.
- *Kharos*: Ash Barrows, Glass Mines, Glass Crypts with lava pools, and
  Ash-Raider Dens.
- *Myrrow*: Bog Barrows, Peat Cuttings, Mist Crypts, and the pearl
  pirates' sea-cave Coves.

Each island also has a kind of old place nobody else has, with its own
door on the map:
- *Thessa's Wildwood Hollows*, under the roots of the oldest trees, walled
  in roots and full of thornlings.
- *Kharos's Kiln-Deeps*, the old Kiln-Kings' forges, still hot: forge
  brick, slag floors, crucibles and lava.
- *Myrrow's Tide Grottoes*, sea caves of coral rock and shell sand, with
  kelp and giant clams.

These take some of each island's sites: about a quarter of Thessa's, and
two in five of the other islands'.

**Masters.** Every island has its own masters, three to each kind of old
place, 33 in all, and none is met anywhere else. When they came in, every
one changed its hall as it fought: walls, floods, lava, bog, briars, trees
or darkness. (Since Round 35 only eight still do; the rest have ways of
their own. See Round 35 below, which also changed some of what's listed
here.) The far islands' masters have 25% more health and hit 15% harder
than Thessa's. Whatever a master did to its hall is put back when it
falls, and none of it is ever saved.

On Kharos:
- *Ash Barrow*:
  - the Cinder King runs fire between his braziers and relights them;
  - the Urn-Mother pours ash that snuffs your light, then breathes the
    hall in and fire out;
  - the Smoke Herald fills half the hall with smoke, throws you with his
    horn, and splits the floor into lava.
- *Glass Mine*:
  - the Glass Wyrm bores up under you and tears the walls open;
  - the Magma Tender lets lava spread from vents;
  - the Bellows Golem blows the fires out, then overheats and must vent.
- *Glass Crypt*:
  - the Obsidian Abbess raises glass walls her bolts glance off, and seals
    you in a glass cell;
  - the Kiln-Priest heats the floor row by row (find the cool tile);
  - the Vitrified Horror leaves shards and burns a prism beam across the
    hall.
- *Ash-Raider Den*:
  - Kharn the Ash-Reaver oils the floor and lights it, and drags
    barricades across the hall;
  - Pyrrha the Bombard-Queen leaves rubble where her shells land, and lays
    a powder line;
  - Scorch, the chained drake, is held by its chain till it snaps.
- *Kiln-Deep*:
  - the Kiln-King pours metal that sets into walls of black glass;
  - the Slag Titan throws slag that sets into pillars;
  - the Molten Heart is held up by four chains, then erupts the floor in a
    checkerboard.

On Myrrow:
- *Bog Barrow*:
  - the Bog King turns the floor to bog;
  - the Moth-Mother puts out every light;
  - the Willow Wight hides in curtains of moss and floods the floor.
- *Peat Cutting*:
  - the Spore Colossus bursts giant mushrooms up through the floor;
  - the Lamprey Queen floods the hall in channels and swims them;
  - the Gas Bloat's marsh gas waits for a flame.
- *Mist Crypt*:
  - the Lantern-Lord is shielded by grave-lanterns, and breaking them
    brings the dark;
  - the Hollow King comes apart and comes together behind you;
  - the Drowned Choir floods the crypt (stand on the plinths).
- *Pirates' Cove*:
  - Makoa Sharktooth throws a harpoon and opens sluices into currents;
  - the Pearl-Queen Kailani fires ricocheting pearls and shuts herself in
    a nacre shell;
  - the smugglers' kraken sends arms up anywhere, and a grab that throws
    you.
- *Tide Grotto*:
  - the Tide-Mother brings the tide in (climb her coral islands);
  - the Abyssal Clam can only be struck while it's open;
  - the Coral Colossus grows a reef maze, then bursts it.

On Thessa, in a *Wildwood Hollow*:
- the Thorn Queen grows briar walls and closes a briar ring in on you;
- the Elder Stag brings trees up through the floor, and his charges
  splinter them;
- the Hollow Oak sends roots that stay as walls, and drives in taproots
  you can cut.

**Adventurers wait.** Adventurers leave the far islands' old places alone
until at least day 40. After that they still wait until you've had 10
days on that island. If you never go there, they wait until day 90. The
day you first set foot on each island is kept with your save.

**Fixes.**
- Village halls had sometimes lost their treasury chest to the jail cell;
  every town hall now has one.
- The map cursor picks one glyph at a time, not two.
- Lava burns whatever stands in it and sets it alight, unless it lives in
  fire. Beasts, people and paths keep out of it.

## Round 35: painted masters, and their own ways

**Clothes.** Everyone's clothes are repainted (see `render/people.js`).
Cloth is shaded the way a painter would: lit on the left, in shadow on
the right, lighter on top, with darker folds, hems, seams and creases.
Shadows lean toward violet and lights toward gold. Each outfit gets
details of its own:
- buttons, laces, collars and cuffs;
- a smith's apron with its ties, a guard's tabard with its trim;
- robes whose folds swing at the hem;
- a hunter's quiver strap, a rope belt on the tidewraps;
- capes that flutter as you walk.

Hats and armour are redone the same way. Faces get a jaw and a neck in
shadow, and lose the stray pixels.

**The masters, painted.** Every master is redrawn by hand in code, with
the same light and palette, and drawn one to one. The old way blew a
small sprite up by half again, which made some pixels bigger than
others. Now every pixel matches.

The masters shaped like people are painted as full figures, half again
as tall as anyone else (see `render/bossfigs.js`). Each has its own:
- dress and armour;
- hat or crown or hood;
- weapon, held as it should be and raised as a blow comes.

The beasts are painted at their full size (see `render/bossbeasts.js`),
and the three that walk on legs keep their legs, round newly painted
bodies.

**Moving parts.** All of them breathe, quicker as they're worn down.
Each has parts of its own that move. Among them:
- *figures:*
  - the Cinder King's crown burns, its flames licking;
  - the Hollow Saint's halo turns, broken in three places;
  - the Mound Witch's husbands' souls circle her;
  - smoke rolls off the Smoke Herald's shoulders;
  - the Lantern-Lord's lantern swings, and fog drifts round his feet;
  - fog leaks from the joints of the Hollow King's armour;
  - moss sways from the Willow Wight's arms;
  - the Bombard-Queen's fuses fizz;
  - the Kiln-Priest's censer swings and his glaze drips;
- *beasts:*
  - the Urn-Mother's ash arms wave, and her lid lifts on the smoke (and
    is thrown back as she breathes in);
  - the Glass Wyrm's jaw drops open, glowing;
  - the Bellows Golem's bellows pump, its stacks smoke, and it glows red
    as it heats;
  - the Molten Heart beats twice and rests, its veins flaring;
  - the eyes on the Moth-Mother's wings open and glow as she fixes you;
  - the Abyssal Clam's shell opens on a glowing pearl;
  - the Kraken's arms curl;
  - the Tide-Mother rows;
  - the Hollow Oak's leaves follow its seasons (blossom, green, falling
    gold, bare and snowed on).

What a master is doing shows on it:
- Kharn's eyes go red and he steams as he goes berserk;
- Sharktooth's hoard glints on him;
- the Pearl-Queen shuts in a shell of nacre;
- the Lamprey Queen, under the water, is only a fin;
- the Hollow King's echoes look just like him, but they don't breathe.

**Harder far islands.** Masters on Kharos and Myrrow have 25% more health
than Thessa's and hit 15% harder. They are quicker, too:
- their powers come round faster, the first time much faster;
- they rest less between attacks;
- in their first stage they rest less still, so they don't hang back
  feeling you out.

**Their own ways.** Most masters no longer change their halls. Only eight
still do: the Magma Tender, the Obsidian Abbess, the Kiln-King, the Bog
King, the Lamprey Queen, the smugglers' kraken, the Tide-Mother and the
Thorn Queen. The rest each fight in a way of their own. Many of these
work on you rather than on the hall, and what's on you shows under the
master's bar.

Kharos:
- *the Cinder King* lays decrees on you: KNEEL (stand still and strike
  nothing) or BEGONE (keep moving). Obey and he's satisfied, and off his
  guard a moment; defy him and fire comes down on you.
- *the Urn-Mother* breathes in, then swallows you. Strike, and strike,
  to burst out, and she's left reeling. Too slow, and she spits you out,
  burned. Roll away from the breath.
- *the Smoke Herald*'s horn sends out rings of sound to roll through.
- *the Glass Wyrm* hunts you from under the floor by your footsteps.
  Stand still and it loses you.
- *the Bellows Golem* heats up as it fights and must stop to vent steam.
  That's your chance; striking it while hot heats it faster.
- *the Kiln-Priest*'s glaze coats you. Three coats and you're fired
  solid. A hard blow to him cracks one off.
- *the Vitrified Horror* shatters into shards at two-thirds and at a
  third of its health. Break them before they crawl back together: each
  one that makes it mends it, and if none does, it reforms cracked and
  open to you.
- *Kharn the Ash-Reaver*'s fury rises with every blow he lands and
  cools when you parry him. Full, he goes berserk.
- *the Bombard-Queen* rolls lit kegs. Hit one and it rolls back to her.
- *the Slag Titan*'s lodestone tears iron out of your hand (go and pick
  it up) or drags you in by your iron armour.
- *the Molten Heart* spits, and its meltdown is rings of fire.

Myrrow:
- *the Moth-Mother* opens the eyes on her wings. Meet her gaze and
  you're mesmerised: your feet go the wrong way. Look away.
- *the Willow Wight* marks the ground under you and under her. Still on
  the mark when it's done, and you trade places, into the trap she left
  there. Step off it.
- *the Spore Colossus* coughs spores that take root on you. Roll to
  shake them off before they bloom.
- *the Lantern-Lord* takes pieces of your soul (a heart each) into
  grave-lanterns. Break a lantern to get yours back.
- *the Hollow King* leaves echoes of himself. They look like him but
  burst at a blow.
- *the Drowned Choir* rings stones about the crypt in an order. Step on
  them in the same order to break their song.
- *Makoa Sharktooth* picks your pockets with every blow. Hit him hard to
  knock your things back out; they all spill when he falls.
- *the Pearl-Queen* turns 60% of a blow back on you while she's in her
  shell.
- *the smugglers' kraken* inks you blind.
- *the Abyssal Clam* can be prised open by parrying its snap.

The grove:
- *the Elder Stag* charges in a straight line until something stops him.
  Sidestep by a wall and he stuns himself on it. When desperate, he
  wheels and comes straight back.
- *the Hollow Oak* goes through the seasons:
  - spring: taproots and acorns;
  - summer: sun;
  - autumn: falling leaves, and it is soft to your blows;
  - winter: frost, and it is hard as iron.

Whatever a master did to you is put right when the fight ends: your soul
back, your feet and sight your own, your things returned.

**Fixes.**
- The Elder Stag was never stunned against a wall: it counted itself as
  the thing in its way.
- The Bombard-Queen's kegs had no picture.

## Round 36: sculpted masters, and towns of their own

**Kharos's houses stand out.** The Ashborn used to build in basalt on
black basalt ground, so their towns melted into the land. Now they build
square on the black rock but never of it:
- houses are pale ash plaster (washed white every spring);
- halls are red kiln brick, cornered in dressed basalt;
- flat roofs are terracotta kiln tile, or green copper over the great
  halls, each with its brazier kept burning for the mountain.

Their squares are paved in dressed basalt. When a town falls into ruin,
its plaster falls away to the basalt underneath.

**Furniture in each people's own wood.** Doors, chests, chairs, tables,
benches, stools, beds, barrels, crates, counters, bookshelves, signs,
notice boards, windows and fences are now made in the craft of whoever
lives there (see `CRAFTS` in `render/textures.js`):
- the Ashborn: black-red cinderwood with bronze fittings, studded doors
  and amber clasps;
- the Mirefolk: grey-green bogwood with dark iron and glowcap-green clasps;
- the Stiltfolk: sea-bleached driftwood lashed with rope.

Thessa keeps its oak. A piece takes the craft of the town it stands in.

**Each people's square has its own great thing.** The well or statue in
the middle of every square is gone from the far islands. Each great
thing stands on nine paces (see `render/pieces.js`), drawn bigger than a
block and moving in twelve frames:
- *the Ashborn's heartfire*: a great bowl of fire on a basalt dais,
  burning day and night (cold in a deserted town);
- *the Mirefolk's Old Glowcap*: a mushroom as tall as a house, glowing;
- *the Stiltfolk's conch fountain*: water poured from a great shell on a
  coral spire. You draw water from it as from a well.

Ashborn and Mirefolk towns get a well at the corner of the square
instead. A Thessan town that learns Aqueducts swaps its well for a
fountain.

**Learning shows in the towns.** Kharos's and Myrrow's trees now change
how their towns look as they advance, step by step:
- *Kilnwork* (Kharos's first step, in place of Masonry): buildings go up
  35% faster, and the square is laid in a mosaic, a sun of red kiln tile
  on black basalt with a border of glazed brick.
- *Surveying* on Kharos lays the lanes in black basalt and the streets in
  dressed slabs.
- *Glassblowing*: the street braziers are remade as lamps of amber glass,
  brighter.
- *Magma Forges*: bronze grates are let into the streets over channels of
  the forges' heat, glowing all night.
- *The Ember Ward* (new, Kharos's great step): the heartfire is set in a
  heart-crystal that raises a dome of heat over the town. An eruption
  breaks on it (nobody hurt, no roof burnt, nothing lost from the
  stores), burning rock stops at its edge, and no raider's torch takes
  under it. You can see the dome: a shimmer of heat, a beam from the
  crystal, embers, and rings where rock bursts on it.
- *Fog Wardens*: fog lanterns at the crossings and round the edge of town.
- *Spore Lore*: glowcaps grown along the lanes, lighting them at night.
- *Pearl Diving*: the square laid in tiles of mother-of-pearl.
- *Tide Charts*: fishers bring in half as much again.
- *Heart of the Mire* (new, Myrrow's great step): the Old Glowcap grows
  great and bright, and the conch's pearls kindle. No night horror rises
  within thirty paces of the realm's towns, and anyone resting by it on
  the square is slowly mended.

**The masters, sculpted.** Every master is rebuilt (see
`render/sculpt.js`). Instead of shaded flat shapes, each is modelled as
rounded masses that blend into one another: a body with a chest and
hips, shoulders, a neck, a jaw. Each surface is textured as what it's
made of, with its own sheen. Among the materials:
- skin and cloth, velvet, leather, mail and plate, gold;
- scales and chitin, fur, feathers, bark, bone and shell;
- rock, black glass, cooling lava, glass, coral, fungus, moss, slime and
  ash.

Clothes drape, armour is riveted, robes are trimmed, hats and crowns sit
on heads, and weapons are shaped as they should be. The Brood Mother,
the Ossuary Horror and the Overseer are sculpted the same way, and their
legs are drawn as whole limbs: glossy chitin banded at the joints, bone
with a skull at each knee, plated alloy with lit joints.

**Moving of themselves.** What should move freely now does, worked out
every frame rather than painted frame by frame (see `render/bossrig.js`):
- *the Glass Wyrm* and *the Lamprey Queen*: their long bodies follow
  their heads along the way they came, segment by segment, swaying.
  Each is drawn as one smooth, shaded length: black glass with crystal
  spines for the Wyrm, a slick body with a fin for the Lamprey.
- *the Deep Worm*: one ringed body rising out of its hole.
- *the Chained Drake*: a real chain of iron links from the collar at its
  throat to the stake in its hall. The chain sags, drags on the floor and
  pulls taut as the Drake strains. When the chain snaps, it trails
  behind. The Drake's wings beat as separate pieces.
- *the Molten Heart*: four chains, one to each anchor in its hall. When
  you break an anchor, its chain falls loose and swings. The heart now
  has the arch of an aorta and torn vessels glowing inside.
- *the Moth-Mother*: four wings, each its own piece beating on its hinge.
  The wings are shaped and marked as a moth's: veins, a pale band, a
  fringe, and eyes that open and glow.
- *the Kraken*: eight smooth arms, pale and suckered underneath.
- *the Urn-Mother*: ash arms that wave, with embers in them.
- cloaks that trail and flutter, censers and lanterns that swing on their
  chains, and the Hollow Saint's halo turning.

**Smoother.** Masters breathe in twenty-four frames, not eight, at twelve
a second (quicker as they're worn down). Every loop comes round without
a jump; lava and slime used to slide on and snap back. Wings, chains and
bodies move every frame. Frames are painted a few at a time as they're
first needed, so meeting a master never stalls the game.

**Fixes.**
- Dungeon stairs could stand in a passage or across the way through a
  room. Stairs now go against a wall, away from doorways, never on a
  pace a room needs to get from one door to another, and always with a
  clear pace in front of them. You arrive on that pace.
- The chains to the Chained Drake and the Molten Heart were drawn as
  thin flickering beams.

## Round 37: the old synthesizers, and room to walk

**Every piece of music is new, and sounds like the old synthesizer
records rather than a chip.** The bare square and triangle waves are
gone. Everything is played on made-up versions of the old synths and
drum machines (see `game/synth.js`):
- pads of detuned saws through a string machine's chorus;
- a bell-toned electric piano, and bells;
- a breathy pan flute and a tin whistle;
- plucked synths whose filter snaps shut, a koto, a kalimba, a marimba,
  a harp;
- synth brass that swells open, a far horn, a squeezebox, a choir, an
  organ, strings;
- a saw lead that glides from note to note;
- a fat analogue bass, a slapping FM bass, a deep sub, a drone;
- a drum machine with a big gated snare, claps, hats, toms, congas,
  great drums and timpani.

Each tune is played in a room of its own: a small room, a hall, a cave
or a cathedral, with a tape echo set to its tempo. It all goes through a
gentle compressor.

**Every place has its own instruments and mood.**
- *Out in the country:*
  - plains: a pan flute over an electric piano and a warm pad;
  - woods: a flute and a twinkling kalimba;
  - taiga: bells and glass, no drums;
  - tundra: a few bells and the wind;
  - desert: a koto in the old desert mode, hand drums, finger cymbals,
    a drone;
  - savanna: a marimba with a flute answering;
  - jungle: kalimbas and marimbas over toms and wood blocks;
  - swamp: an out-of-tune reed, water dripping, a heartbeat;
  - mountains: a horn over strings, a great drum far off, the wind;
  - shore: an electric piano and a flute, a lazy swing, the waves;
  - open sea: bells and glass, their echoes, the swell.
- *Towns, by size:*
  - a village is a pan flute over an electric piano, a light step;
  - a town has a plucked lead with a flute answering, the piano
    comping, a walking bass and the drum machine;
  - a city has a saw lead, strings and brass, a slapping bass and
    sixteenth-note hats;
  - a tavern is a squeezebox shuffle.
- *Each people plays its own way:*
  - the north: in dorian, a horn over a harp, the bass in fifths;
  - the sun peoples: the desert mode on a koto over hand drums;
  - the wild peoples: bright and strange, kalimbas over toms;
  - the high peoples: a march of brass and organ.
- *How rich the town is:*
  - thriving: quicker and brighter, with a counter-melody, an arp and a
    fuller kit;
  - struggling: slower, in a sadder mode (sad, not hopeless: a major key
    goes to dorian, not minor), the tune alone on an electric piano over
    a warm pad, the drums down to a shaker.
- *By night:* slower and dimmer. The saw lead becomes glass, brass a far
  horn, a pluck a kalimba. The drums drop to a shaker or stop, the room
  rings longer, and a few high bells shimmer.
- *Fights:*
  - beasts (wolves, boars, the islands' lizards and crabs) get the hunt:
    great drums and toms but no snare, a plucked ostinato, a pumping bass
    and brass;
  - things of the night: harmonic minor, a saw lead, an octave-jumping
    bass, the gated snare, a choir;
  - the watch: a march with brass and a galloping bass;
  - bandits (new): an outlaw's twanging string over hand drums and a
    stamp, with a long echo.
- *Below ground,* everything is ominous, slow and in a cave's ring:
  - a barrow: a choir, a tolling bell, a heartbeat, a drone;
  - a mine: bells, dripping water, a hammer far off;
  - a crypt: an organ and a choir in a cathedral's ring;
  - a holdout: tense hand drums and a muted pluck;
  - Kavorent ruins: glass and bells in a scale nobody uses.

  Each one's fight is the same dread, driven.
- *Masters* climb with the fight:
  - phase 1 is half-time and heavy: a drone, a choir, timpani, brass
    stabs, and a deep bell with a tritone in it;
  - phase 2 drives: a pulsing bass, a racing arp, strings;
  - phase 3 is savage: a galloping bass, shivering strings, the tune
    doubled an octave up, and the key lifted a step.
- *The islands:*
  - Kharos: a buzzing shawm, anvils and the mountain's rumble;
  - Myrrow: a reed flute and a fog of glass;
  - the stilts: steel drums, wood blocks and a skanking piano.
- *The title's songs and the scenes are remade:* the Hearthside Waltz on
  a squeezebox, the shanty on a tin whistle, the storm on a saw lead and
  a choir.

**Written as tunes, played as pieces** (see `game/compose.js`):
- A tune grows from a motif: the motif, the motif answered over the next
  chord, a variation, then a cadence. The cadence closes at home, or is
  left open asking to go on.
- The middle has its own motif and its own chords. A counter-melody
  moves against the tune.
- Chords are voiced to move as little as they can from one to the next.
  The bass walks, bounces, pulses or gallops by the style.
- A tune plays in a form: an intro, the tune, its middle, the tune again
  with more around it, then a breath or a break. Each part comes in with
  a fill and a crash.
- It is rewritten a little each time round, so a long walk isn't one
  loop. Timing and touch are a little human, and in fights the pads duck
  under the kick.

**Light on the sound card.** A chord's notes share one filter and
envelope. A sound made of several waves is drawn as one wave. The drums
are struck once into samples (in the background) and played back from
them, like the old drum machines. A fight costs about as much as a few
dozen plain notes.

**Fixes.**
- Town hall chests weren't locked. They are now, under an advanced lock:
  a town's or city's as hard as a city manor's, a village's one grade
  easier.
- Some shopkeepers' chests weren't locked (only homes' were). Every
  shop, workshop and trade building now keeps its chests locked, except
  to its own staff on shift.
- Town squares could be walled off by stalls and their centrepiece.
  Squares are bigger now (a village's 9×7, a town's 17×10, a city's
  21×13, up from 7×6, 11×8 and 15×10), and their ways across are kept
  clear:
  - a street running on through the square is carried straight across
    it;
  - any other way in is kept clear two paces in;
  - a ring two paces wide is kept round the fountain, the heartfire or
    the well.

  Stalls, benches, wells, statues, boards, bells, gossip spots and
  festival trappings all stay off these ways.
- The far islands' towns paved their bridges over water in oak planks.
  Each people now uses its own wood for bridges, piers, stilt decks,
  boarded-up windows and barns:
  - the Ashborn use cinderwood planks (black-red, and they don't burn);
  - the Mirefolk use bogwood;
  - the Stiltfolk use bleached driftwood.

  Cinderwood and bogwood planks are made from cinder and mangrove logs.
  All of them count as planks in any recipe.
- A wall built round a town no longer hangs gates on a bridge out over
  open water, where no wall stands either side.
- A guard can ring an alarm bell from two paces away. Before, a guard
  could get caught waiting for a beast to step out of the way before
  ringing.

## Round 38: into the storm

**You can sail into the storm round the islands now. You won't come out
the other side** (see `game/stormsea.js` and `render/stormfx.js`).
- *Coming up to it:* the sky darkens and banks of black cloud billow in
  over you, lower the nearer you come.
- *Under it:* the dark closes in until it's pitch black. A torch only just
  holds it off. Each flash of lightning shows what's out there:
  - a ship's hull keeled over, its ribs stove in, a snapped mast with a
    rag of sail;
  - a bow standing up out of the water;
  - barrels bobbing;
  - planks.
- *Further in:* the dark turns red. The sea goes red and seethes, froth
  breaking on it, red bubbles and steam. The lightning comes down all
  round you, nearer each time, until it hits the raft.
- *Then:* white, then black, and you come to on the nearest beach,
  battered (down to about a third of your health), with no raft.

The raft is heavy going in the storm's seas: the deeper in, the slower.
Other people's rafts are still thrown back as before.

**New music.**
- Out on a raft there's a sea-song: a flute over a squeezebox, a harp
  turning under it, the waves; at night a gentler one.
- Into the storm the music turns ominous, then dread in the black, then
  terror in the red. It is one tune climbing, as a master's fight does:
  a choir, strings, a tolling bell, the wind, and a savage drum kit at
  the end.
- After the wreck, the wreck's lament.

**Every item's picture is redrawn** (see `render/iconsmith.js`), the way
the masters of the old places are made:
- *Weapons and tools* are built up out of rounded masses: a blade is a
  ridged slab with a point, a grip a wrapped rod, a pommel a ball, and a
  crossguard, an axe's flared bit, a mace's flanges, a bow's curve and
  its string. They still lie corner to corner.
- *Armour* fills the square, seen from the front: caps and helms
  (riveted, with a nasal), hoods with a face in their shadow, tunics with
  laces and a belt, mail, breastplates with a ridge and pauldrons, coats
  with gold buttons, tabards with an emblem, trousers, greaves, boots and
  shields.
- Each part is surfaced as what it's made of:
  - steel, iron and gold, each with its own shine;
  - wood with its grain, wrapped leather, cloth;
  - stone, bone, glass, black obsidian;
  - the Kavorent's glowing seams.
- It's lit from the upper left onto a ramp of its own colour (shadows
  going violet, lights going gold), with a cool rim of light on the far
  edge and an outline darker than whatever it borders.
- Everything else (food, stuff, potions, stones, oddments) keeps its own
  picture, given a body and lit the same way, with a glint where
  something shiny catches the light.

**Other new things.**
- *The windmill turns.* Its sails go round on the hub, drawn as they
  look from where the camera is: full on, four sails sweeping round;
  from the side, edge-on, rising and falling past the hub. They spin
  faster in a storm and lazily in an abandoned town. (Old sail blocks in
  saved worlds no longer show.)
- *Dungeon stairs* have a faint pulsing outline: gold for the way down,
  pale for the way up. Once you've been in their room, they're marked on
  the minimap.
- *Handing over a Kavorent core or old plans asks first.* You're told who
  they go to and what you'll get, and that there's no taking them back.
  Then you say yes, or keep them.
- *Holding a weapon,* the hover box shrinks to just what's under the
  pointer, see-through, so it's not in the way of a fight.
- Rafts are a little quicker (top speed 5, up from 4.2), and sprinting a
  little slower.

**Fixes.**
- Some towns' treasuries showed NaN coins, and coins put in the hall
  chest didn't add to them. The far islands' signature dishes (lentils,
  tamales, goulash and so on) had no price. Every dish has one now, and a
  treasury that went NaN in an old save is mended.
- Villages with far more people than a town needs didn't become towns.
  The notice board was counting people who'd moved away. It now counts
  only those who live there, and says what the place still needs to
  grow ("4 more buildings", "a tavern").
- A town's wagon could be left standing on a roof when its spot was built
  over. Standing wagons and horses now go on the nearest open ground
  beside their spot.
- Every enemy cried out when parried. Only people (townsfolk, guards,
  bandits, the masters who were people) do now. Beasts, the dead, golems
  and the things below stay silent, and don't cry out when they swing.
- A relic's circle showed through dungeon floors (a circle from another
  floor, or from the world above). Each floor shows only its own.
- Lava in old places sat up on top of the floor and could fill a hall
  wall to wall. It now lies sunk in the floor, with a ledge left round it
  and the ways in kept open. Should anything still cut a way off, more
  floor is left as a bridge until every door, and the stairs, can be
  reached. A drained lava hall leaves scorched black floor behind.
- Chests down below are never empty. Adventurers who got there first
  always leave something.
- The old places of Kharos and Myrrow keep better loot than Thessa's:
  as if half a floor deeper.
- Coral down below no longer blocks your way.
- Some masters' blows came too fast to react to (the Coral Colossus's
  great punch). Now a master's blow lands as hard as it was slow in
  coming:
  - a snap gives little warning and does little;
  - a great slow blow does a lot;
  - every blow gives at least a moment's warning, a big master's a
    little more;
  - the quick follow-ups of a flurry land lighter.
- At the storm's edge the "rain stops" message kept popping up. The
  storm's rain now counts as the weather there, and it doesn't stop and
  start as you go back and forth across where it begins.

## Round 39: clear of the gates

- *Banished, you're put well clear of the town.* Before, you could be left
  just outside a gate, still inside the town's outskirts and within sight
  of its guards, who came and killed you. Now you're walked out past the
  edge (outlying lots too) until you're more than 22 paces clear, on dry
  ground. Any guard still after you from the trial stands down. Come back
  and they'll attack, as before.
- *Foreman Gask's charges blast his own rubble.* When one of his blasting
  charges goes off (thrown, or in his chain of charges), the gravel his
  cave-ins dropped within a pace of it is blown apart. The hall's own rock
  and anything you've built are left alone.

## Round 40: the witch-light

- *The Mound Witch is a little easier to hit.* Her hitbox reaches a bit
  further from her middle than other humanoid masters' do. A sword blow
  lands from two paces straight off (or two paces and a little to the
  side), arrows find her a bit wider of centre, and the area you can click
  to target her is a few pixels bigger. Two paces on the diagonal, or three
  paces, is still out of reach.
- *She blinks away less often.* Her blink used to be cut short whenever
  she went a while without attacking, so staying on her meant a blink every
  three to four seconds. It now runs on its own timer: at least 5.5 seconds
  between blinks while she's whole, 4.5 once she's worn or desperate.
- *A new attack while she's whole or worn: the witch-light.* She lets go a
  slow ball of green grave-fire at you (slower than you walk). It glances
  off walls and the edge of her hall, keeps bouncing, and gutters out after
  seven seconds. If it touches you it bursts and hurts you. Rolling through
  it is safe. Swing a blow through it, or have your guard up facing it,
  and it's knocked back at her, faster and turned gold. It can't hurt you
  then, and it hurts her when it hits (twice its damage, three times off a
  parry-timed block) and staggers her a moment. She keeps at most two in
  the air at once, and she stops using them once she's desperate. They
  light up the dark as they go.

## Round 41: playing together

*Multiplayer over your network, for up to four players.* See "Playing
together on your network" above for how to start. How it works:

- *One world, run by the host.* The host's browser runs the whole world as
  usual. Every other player's browser shows a copy of it and sends back what
  they press and click. The host carries it out for them and sends the
  results. So there's only one wolf, in one place, on every screen, and a
  block someone places is the same block for everyone. The host sends the
  ground around each player whole, then every block that changes.
- *A beast goes for one of you.* Monsters and night creatures go for the
  nearest player (or whoever hit them), never two of you at once. Guards,
  bosses, traps, arrows and dungeon hazards treat every player the same
  way. Players can't hurt each other.
- *Your own standing.* What townsfolk think of you, crimes and the law's
  interest in you, citizenship, renown, jobs, favours and your stats belong
  to each player. If one of you steals, the guards come for that player
  only.
- *Time is shared.* Pausing doesn't stop the world while others are in it.
  Night only passes quickly once everyone is asleep. A hard blow's freeze
  and a parry's slow-down are only shown to the player they happen to.
- *The party moves together.* If one of you takes the stairs into an old
  place, everyone is taken down too, and everyone comes back up together.
  If you fall while the others are still below, you come back at the start
  of that floor. A master's hall gate only comes down once all of you are
  inside, so nobody is shut out of the fight.
- *Your windows.* A guest's inventory, chests, trading, conversations and
  crafting run on the host and are drawn on the guest's screen. A guest's
  own pause menu, map, help and settings stay on their own screen.
- *Saved with the world.* The host's save keeps every player's character,
  so a returning player comes back where they left off, with what they
  carried. The ban list and the world's name are saved too. A hosted world
  autosaves every few minutes while others are playing, and saves when the
  host closes it.
- *The host's tab in the background.* Browsers stop drawing a tab you've
  switched away from. The world keeps running for the others anyway, in
  steps, so it's a bit choppier for them until the host comes back to it.
- *Built to grow.* The four-player limit is one number
  (`MAX_PLAYERS` in `src/net/protocol.js`). Accounts live in the browser
  and the relay is part of `npm start`, so cloud hosting can be added
  later without changing the game itself.

## Round 42: digging out, guard bows, and how a bout ends

- *Researchers talk about the tree of learning.* Ask a researcher (or a
  scholar) what they're working on, and the technology tree opens.
- *Digging is easier to read.*
  - Digging into the block beside you also takes the block above it: ground,
    or the wall of one of the town's buildings, so you can dig your way out
    of a house. Blocks you placed yourself out in the open are never taken
    along with it. A dashed outline shows the second block before you start.
  - Hold Shift to cut a step instead. The block at your feet stays as the
    step, and the two blocks above it and the one over your head come away.
    A green ▲ marks it, and the tooltip says "hold cut a step up".
  - If you walk into a wall and can't go on, a hint says what's in the way
    (your head, the step, or a gap one block high) and how to clear it.
  - Locking the layer (Z / X) now picks the column under the pointer, then
    the layer you chose in it. It used to slide one block over at some
    heights.
  - Dig out the ground under your feet and you drop, even when you're
    standing still. A long drop hurts.
- *Guards are tougher.* More health (32) and better armour, and caravan and
  nomad guards too. About a third of guards carry a bow as well. When other
  guards are already fighting someone up close, a guard with a bow hangs
  back and shoots. If the fight comes close, they switch to their blade.
- *Folk fear a known killer.* Once a town knows you've killed people,
  townsfolk run when you come near (children and the timid first). The fear
  fades over a few weeks.
- *Merchants say when they're short of coin.* Hovering an item they want
  shows what it's worth and that they can't afford it, and their purse.
  Selling more than they can pay for says so too. Inns, cooks, farmers and
  fishers also buy the island foods they didn't before.
- *Town chests can't be broken* unless the town is abandoned or deserted.
- *Places you're told about go on your map.* Ask where a town is and it's
  marked. Ask about the sea or the lakes and rivers and the spot gets a •
  pin. Old places and bandit camps you've heard about now show even in the
  fog of the unexplored map (they used to stay hidden until you'd been
  there).
- *Masters.*
  - Every boss has 10% more health. The big slow ones (the Deep Worm, the
    colossi, golems and titans) get up to 15% more again.
  - Boss halls are a little bigger.
  - Whatever a boss summons can't hurt it, and it can't hurt them (a mite
    going off beside the Prime used to).
  - The Drowned Priest uses his flail. He swings it up, then flings it down
    a line at you (the tiles light up first), or whirls it round himself if
    you're close.
- *Dungeon traps wait while you're in your pack or a chest.* Spikes, darts,
  beams and the rest hold off while your inventory or a chest is open.
  Monsters still hit you.
- *Camera turns don't shake chains.* Cloaks, flails, censers, legs and the
  Chained Drake's chain used to jerk when you turned the camera or when it
  followed you. They only move now when the boss itself moves.
- *How a bout ends.* When a friendly duel is won, the last blow lands in
  slow motion and the loser goes down on one knee for a few seconds. If you
  win, they stay there while you go. If they win, you're held there while
  they walk off. For a few seconds after, no blow between you lands and
  none of it counts as a crime, so a late swing doesn't make you wanted.
- *The windmill's sails sit on their hub* from every camera angle. Seen
  from the side the hub faces, they used to float a block too high.

## Round 43: bouts between players

- *Bouts between players.* Right-click another player (or open their
  profile from **P**), press **D** and pick a purse: none, ¤10, ¤25 or
  ¤50. They get a window to accept or decline; a challenge nobody answers
  lapses after 30 seconds. You must be within 16 paces of each other, and
  have the coin to back the purse.
  - It goes like a bout with an adventurer: "On guard!", a count of three,
    then "Fight!" (a blow struck during the count starts it at once).
  - Your blows land on each other even when the host has fighting between
    players turned off, and they're never a crime.
  - The first down to a quarter of their health yields: the last blow lands
    in slow motion, they go down on one knee, and the purse changes hands.
    For a few seconds after, no blow between you lands.
  - Walk more than 14 paces apart and whoever walked away forfeits the purse.
    If neither gives way in time, it's called a draw.
- *Masters for a party.* A boss has 60% more health for each player in the
  dungeon beyond the first (twice and a fifth with three of you). If
  someone comes down or goes up mid-fight, its health changes but the share
  you've beaten off stays the same.
- *The fur hat* is a round fur cap with a thick fur band and ear flaps. It
  used to have a row of points along the top that looked like a crown.
- *The blight round a spire takes every kind of ground.* It used to stop at
  ground it didn't know, leaving holes or nothing at all. Ash, cinders,
  scorched earth, moss, peat and mycelium now turn to blighted turf, ice
  turns lavender like snow, and bare rock (stone, gravel, sandstone, basalt,
  obsidian, sulphur crust) turns to violet-black Blighted Rock with
  crystals growing out of it. The spires on Kharos and the moors of Myrrow
  were the worst.
- *A windmill's hub is set in its roof.* It sits on the eave, against the
  slope (or in the gable on a gable end), with the sails turning just in
  front of the wall. It used to hang in the air beside the roof.

## Round 44: masters with more to them

- *A cleared place's entrance falls in for everyone.* When you climb out of
  an old place you've cleared, its way down falls in on every player's copy
  of the world, not only the host's. That holds whether a guest was there
  to see it, was somewhere else, or had that ground loaded already.
  Everyone who climbs out with you gets the message, the flash, the dust
  and the rumble. Before, a guest could still see the hole open, and only
  the host saw it go.
- *Masters drop gear.* A boss drops one or two pieces of armour or weapons
  (two half the time) on top of its relic and its usual drops. Their tier
  is a step above the floor's own loot, so they're better the deeper you go
  and the further the island. Three times in ten it's the island's
  own gear. Kavorent ruins drop Kavorent gear. Deep down a piece may come
  with a gem already set in it.
- *Mimics drop gear too.* A mimic spills what it was holding plus one
  piece of gear at the floor's tier.
- *The Hollow Oak fights properly.* It now has two attacks for each season
  plus its roots:
  - Spring: acorns that sprout thornlings, and a ring of thicket thrown up
    round it.
  - Summer: sun through its leaves, and burning seedpods.
  - Autumn: a storm of leaves, and dead boughs dropped on you.
  - Winter: frost, and icicles.
  - Any season: roots come up under the floor and hold you.
  - Once worn down, the ground heaves with its roots.

  It also keeps fighting while it drinks through its taproots, where
  before it stood still for seven seconds.
- *Bosses' attacks recharge while they walk.* Before, a boss's cooldowns
  froze whenever it was moving, so slow, big bosses spent most of a fight
  between attacks. This made every boss livelier, not only the Oak.
- *New attacks across the board.* Every boss was checked. The 21 that used
  only two or three attacks each got one or two more, so every boss now
  has at least four, most five. "Worn" means after it loses a third of its
  health.
  - Thessa:
    - The Brood Mother pounces onto where you stand. Worn, she spins silk
      round you and spits venom into the middle.
    - Rook bashes with his shield up close. Worn, he throws his hammer
      down a line and it comes back up the same line.
    - Wren flicks a tripwire across your path.
    - The Elder Stag bellows you back, and sends ghost-stags running across
      his hall lane after lane (step out of the lit lane).
  - Kharos:
    - The Cinder King brands the floor by you so fire runs out in a cross.
      Worn, he sets a crown of fire round you that closes ring by ring:
      step out through each ring as it burns down.
    - The Urn-Mother spits shards of herself in a fan and glows white-hot
      when you're close.
    - The Smoke Herald steps out of his smoke at your back to strike.
      Worn, he sets the smoke around you alight.
    - The Magma Tender flings gobbets of magma that leave pools. Worn, she
      rolls a seven-wide tide of magma across the hall: get round its end
      or roll through it.
    - The Vitrified Horror sends glass spines up through the floor in a
      line. Worn, it shakes glass down from the roof.
    - Scorch sweeps its tail round and spits gobs of fire that leave the
      floor burning.
    - The Kiln-King hauls you to his anvil with his tongs (his anvil strike
      follows) and showers sparks round you.
    - The Slag Titan splits the floor in three molten fissures. Worn, it
      shoots iron out all round, then its lodestone pulls the iron back in
      along different lines.
  - Myrrow:
    - The Bog King's bog belches and bursts round you. Worn, he flings
      clods that make more bog.
    - The Willow Wight drops boughs where you're going. Worn, her roots
      grab you and her lash follows.
    - The Lamprey Queen spits jets of water out of her channels. Worn, she
      churns the water to drag you toward her mouth.
    - The Gas Bloat belches gas in your face. Worn, it flicks a spark into
      the gas nearest you: get out of the gas.
    - The Hollow King cleaves with his great blade. Worn, he rushes at you
      as fog down a line.
    - The Drowned Choir rolls a swell of black water at you. Worn, they toll
      a bell that comes down wherever you stood when it rang. They also
      keep fighting while you echo their hymn; before, they stood and
      waited.
    - Sharktooth throws lit grog. Worn, he runs out the guns across the
      cove, lane after lane.
    - The Pearl-Queen lunges with her rapier and sets down a great pearl
      that cracks in a star of light.
    - The kraken sweeps an arm round the cove floor. Worn, it spins its
      pool into a maelstrom that drags in the whole cove.
    - The Tide-Mother fires jets of water. Worn, she grows coral round you
      with one gap and fires a jet down the gap.

## Round 45: the three spires, and the wall coming down

- *One spire to an island, each its own.* Each island now has exactly one
  Kavorent spire, and each does a different job in keeping the storm wall
  up:
  - Thessa's is the Overseer's facility, which watches over the whole
    operation. It has monoliths at its corners and light-screens and a
    console before it.
  - Kharos's is the thermal spire. It stands in the lava lake of the
    volcano's crater and draws the mountain's heat to power the wall. A
    platform of alloy rings its foot, and four lit causeways run out
    across the lava and climb the crater wall one step at a time.
  - Myrrow's is the tidal spire, on the shore. It wrings the sea into the
    storm's rain, and its intakes run in a lit walk with conduits down to
    the water.
  The thermal and tidal spires carry bands of light up their sides. They
  go dark when the spire's master is beaten.
- *A storm round every spire.* While its master lives, each spire keeps a
  small storm about itself: low cloud, rain the whole time, thunder, and
  lightning every few seconds. Most bolts hit the spire; the rest hit the
  ground nearby and hurt whoever is standing there. The storm fades over
  about twenty paces and is gone once the master is beaten.
- *A different master in each spire.* The Overseer still keeps Thessa's.
  The other two are new, and both are very hard:
  - **The Crucible** (Kharos) runs hotter with everything it does, and the
    heat shows on its plates. At full heat it raises coolant columns
    around its hall, counts down, and blasts the whole hall. Only players
    with a column between them and it are spared; rolling does not help.
    Afterwards its core stands open for a few seconds and your blows do
    60% more. Its other attacks:
    - floor vents that erupt in waves, the last wave where you are
    - a lance of heat swept in a half circle that leaves lava pools
    - pistons slammed down where you stand, which stay as walls
    - slag drones that chase you and burst into fire
    - in its last third, lava let in from the walls ring by ring
    - up close, a slam and a jet of flame
  - **The Condenser** (Myrrow) floats over its hall, raining:
    - Its cloudbursts soak you. While soaked, lightning does half again
      as much to you and jumps to anyone within two paces.
    - It plants lightning rods that arc to each other. While any rod
      stands it is grounded and takes under a third of your damage.
      Break the rods.
    - Thunder follows you across the floor, strike after strike.
    - A cyclone wanders after you and flings whoever it catches.
    - A tide sweeps the hall with one gap in it, leaves puddles, then
      sends a current through them.
    - Worn down, it pulls everyone in toward it, then blasts outward.
    - In its last third, hail comes out of it in spirals.
- *The storm wall comes down.* Once the masters of all three spires are
  beaten, a cutscene plays as you come up out of the last one. Seen from
  high over the islands, the three spire lights go out one by one, the
  ring of storm stutters and tears, and then it blows apart. After that
  there is no storm at sea: no cloud or dark out there, and a raft can
  sail past where the wall stood. The world map stops drawing it. This is
  permanent, is saved with the world, and every player in a shared world
  sees the cutscene.
- *Adventurers never beat a spire.* Townsfolk who go into a Kavorent ruin
  only ever come back with a core or two. Only you can beat a spire's
  master.
- *Stars on gear.* Weapons, armour, shields and tools made at a bench, or
  found in a dungeon, now come with one to five stars (★).
  - Each star makes the piece a little better (about 6% more damage,
    armour, block, range or work speed). Each piece also rolls a little
    above or below that.
  - Things you make are mostly one or two stars. The tinker's hand does a
    little better.
  - Things found below get more stars the deeper the floor, and more
    again from a boss.
  - Stars show as gold pips along the foot of the icon. Gear found in a
    dungeon also has a small violet rune in its corner. The tooltip shows
    the stars and "from the deep" or "made by hand".
- *Modifiers.* A starred piece may also come with up to three modifiers
  (more stars, more modifiers). Each kind of gear has eight:
  - Blades: venomous, keen (more critical hits), searing, frostbitten,
    thirsting (heals you), swift, brutal (knock-back and stagger),
    merciless (half again on a foe below a third of its health).
  - Bows: twin-strung (two extra arrows), piercing, fire-tipped,
    rime-feathered, quick-drawn, far-flying, thrifty (some shots free),
    barbed (poison).
  - Shields: thorned (returns part of each blocked blow), stalwart,
    light, repelling, arrow-catching, smouldering, duellist's (wider
    parry window), rallying.
  - Armour: fleet (faster movement), sturdy, hale (+2 health), fireproof,
    fur-lined, featherweight (cheaper rolls), spiked, tireless.
  - Tools: smelting (ore comes out as ingots), quick, fortunate (double
    drops sometimes), long-hafted, prospecting, sawing (logs come out as
    planks), wide (digs a two-high tunnel), keen-edged.
  The piece is named after its first modifier, e.g. "Venomous Iron
  Sword". Stars and modifiers stay with it through packs, chests,
  trading, saves and other players, and a stone can still be set in it.
- *Relic shards.* Every boss now leaves one to three relic shards. Use
  one from your belt to set it into a relic in your pack. Each shard
  makes that relic's circle half a pace wider for good, up to eight per
  relic (from 4 paces to 8). The relic's tooltip shows its reach, and its
  icon shows a chip per shard. The relic keeps its shards when you set it
  down and pick it up again.
- *Bigger boss halls, wider passages.* Boss rooms are a little larger,
  and the passages in ordinary dungeons are two wide so a party can move
  through them together.

## Round 46: each their own, and guilds

- *Old places, each their own.* Going down a dungeon or a Kavorent ruin no
  longer drags the whole party down with you. Each player goes down on
  their own. Someone who goes down a place another player is already in
  joins them on the floor they're on. Players in the same place share it:
  when one of them takes the stairs, the others there come too. Each comes
  back up on their own, and the place closes when the last one leaves.
  - Different players can be in different old places at the same time.
    Each place now has its own space out past the edge of the map (see
    `config.INST_SLOT_RX` and `DungeonRun.slot`). Each place's monsters,
    traps, falling rock, boss works and Overseer fields are its own, and
    clearing a floor only clears that place's.
  - Each place's beasts and traps are simulated as one of the players down
    there (`Game.inPlace`). The island's people, animals and spawning are
    simulated as one of the players still up top. So the island carries
    on around whoever is up there while someone else is below, and
    nothing from the island wanders into a dungeon.
  - When the last player up top goes down, the island's animals and drops
    are put by (as before). The first player back up brings them back.
  - Floors saved before this round were all laid out in the same place.
    They are moved over to their own space when next opened, keeping what
    was solved and what was set down, and any relic left on them.
  - What each player brought down with them is their own. Each player's
    finds are bound to them until they're out. A boss's health scales with
    the players down in that place only.
  - A player who leaves the world while down below is brought up out of
    it first.
- *Fallen packs carry their owner's name.* A pack dropped where someone
  fell is "Wren's Fallen Pack": in the hover text, in the pack's window,
  and in what you're told when you come near it ("Your pack" for your
  own, "Wren's pack" for someone else's). The packs on each floor, and
  whose they are, are kept with the world.
- *Each player's own map.* Where you've been, and the places people have
  told you of, are your own. Every player has their own fog on the world
  map. It is sent to their screen as it grows and kept with their
  character. A character from before this round starts with the host's
  map, which used to be everyone's.
- *Scenes: each player's own, or everyone's.*
  - A story's opening scene belongs to the player watching it. The host's
    no longer freezes anyone else, or stops the island for them.
  - The mountain going up (see `game/eruption.js`) is now a scene for
    everyone up on the islands. It shows the Sleeper against a red sky,
    the top blowing off, a column of fire, rock thrown up and raining
    down, ash spreading over the sky and lava running down its sides.
  - Players down an old place only feel the eruption. Each player is told
    what they see from where they are. Burning rock falls around each
    player on Kharos once the scene has played.
  - The storm wall falling is still everyone's scene, as it was.
- *Trials, bounties and homes, each their own.*
  - Towns now check whether any player is in their jail, not only the
    host, before trying their own prisoners or letting prisoners out to
    work.
  - The heads of bandits you bring down, toward a bounty, are your own and
    kept with your character.
  - A cottage being built belongs to the player who paid for it. They are
    the one it's finished for, and its sign and name are theirs. Only one
    player's cottage goes up at a time: the mayor tells anyone else the
    builders are busy.
  - Favours, work, standing and crimes were already each player's own.
  - The sky over each player (rain, snow, the storm) is now their own too.
- *Guilds* (see `game/guilds.js`). In a world with others, press P for the
  multiplayer menu.
  - **Found** a guild ([G], and give it a name). **Invite** anyone here
    ("Invite to guild" next to their name).
  - The one invited is told, and can **Join** or **Decline** from the
    same menu. A player is in one guild at a time.
  - Anyone can **Leave**. If the leader leaves, the next member leads,
    and the last one out ends the guild.
  - Guildmates see each other everywhere:
    - On the world map, each in their own colour (at its way in when
      they're down an old place).
    - On the minimap, as a dot in their colour, or at its edge pointing
      their way when they're further off.
    - In a strip down the right of the screen under the minimap. Each
      card shows the guildmate's face and body as they look now, their
      name, and their health as a bar that runs down. It also says when
      they've fallen, or which place they're down.
  - Guilds are kept with the world's save.

## Round 47: drafts for everyone, cottages in line, and fixes

- *War call-ups work for every player* (see `War.draftOf`,
  `War.eachCalled`). Before, only whoever was hosting could be called up
  to a battle.
  - Each player who is a citizen of a realm at war is now called up to its
    battles, host or guest. Each is told themselves and marked on their
    own map.
  - Each answers for themselves: staying away makes that player alone a
    deserter, wanted in that realm's towns. Being on the field counts for
    that player, and so do being in the thick of it or being carried off.
    Pay, renown and a statue go to whoever earned them.
  - The host's call-up is kept where it always was (`plan.draft`); the
    others' are kept by seat (`plan.drafts`). Who has deserted which realm
    is kept with each character in the save.
  - A battle starts on the ground when any player is near the field, not
    only the host. The war's warnings, the side that knows you're among
    its foes, and the time counted on the field work for each player.
- *Player cottages queue for the builders.* Before, when one player's
  cottage was going up, the mayor turned the next player away ("ask me
  again when it's up").
  - The next player now pays as usual. Their cottage goes in line, and
    the mayor says whose it comes after and how many are ahead.
  - When the builders finish one, they start the next in line. If the
    town has no free lot, that cottage waits for one, as before.
  - A player who is away from the world keeps their place in line without
    holding up the players behind them.
  - The builders tell each player only about their own cottage: in line,
    waiting on a lot, or going up.
  - Becoming a citizen while someone else's cottage is going up no longer
    replaces it; the new citizen's cottage joins the line.
  - Two players waiting on lots in the same town are two entries, not
    one. Each starts as its owner when a lot comes free.
  - Giving up citizenship takes your own cottage out of the line. It no
    longer stops someone else's that is going up.
  - The line is kept in the save (`sim.homeQueue`).
- *Speech readable on a guest's screen.* A guest saw two dark banners
  stacked (their own, plus a copy sent from the host) every time they
  came into a place. Indoors, those banners and the side notices covered
  what people were saying.
  - The host no longer sends the name banner; the guest's own screen
    shows it.
  - Speech bubbles are now drawn over the banner and the notices (still
    under menus and dialogue), for everyone. During a scene they're drawn
    where they were, under its bars and fades.
- *Storm clouds on a camera turn.* The clouds, the pall and the red sea
  belong to the screen, but a turn spins a picture of the view. That
  picture is made in four pieces, so the clouds came out doubled and
  swinging. The clouds, the red and the final white and black are now
  kept out of that picture and drawn upright over the turn, like the rain.
- *The thermal spire is taller.* It stands low in the volcano's lava, so
  the top of the world was barely over the crater rim. It now goes on up
  past the top of the world (16 more courses: `spireRise` in
  `render/oldplaces.js`), with:
  - its plates and seams;
  - bands of glow while it still draws on the mountain;
  - a crown, dimmed with the hour.
  - Its beacon now rises from the new crown, and its runes climb the whole
    height. Standing behind it shows it faint, so it never hides you.

## Round 48: the Fallen Star, traits reworked, versions

- *Tool modifiers only add.* Two of them took away what every player can
  do, so they're replaced (see `MODS.tool` in `world/quality.js`):
  - **Wide** (pick, shovel) dug out the block above every block you broke.
    That stopped single-block digging, step cuts and layer-locked work.
    It's now **Clean-cutting**: the second block of a two-high dig costs
    no extra time, and a step cut takes half as long. It never digs more
    than you'd dig without it.
  - **Sawing** (axe) turned every log into planks, so you couldn't get
    logs. It's now **Woodsman's**: a felled tree gives a third more logs.
  - Tools saved with the old modifiers load as the new ones.
- *Elevation numbers only with a block in hand.* The +1/-2 numbers next to
  the cursor now show only while you hold a block to place.
- *Traits, reworked* (see `game/hero.js`):
  - **Skills are traits now**, in one list on one tab (the character
    screen has four tabs: Basics, Looks, Stats, Traits). Older characters'
    skills carry over as traits.
  - **Plain descriptions** that say what changes, with the numbers, e.g.
    "Fish bite 25% sooner, the strike window lasts 50% longer and you reel
    in 25% faster." The stat descriptions are written the same way.
  - **More of them:** 33 good traits, including three new ones:
    - Night Eyes: your light reaches 6 blocks at night and underground.
    - Fire-Hardened: burning hurts you half as often.
    - Northern Blood: cold slows you half as long.
  - **10 flaws.** No flaw touches anything a stat gives (health, stamina,
    speed, damage, digging, prices, liking). Each costs you somewhere
    else:
    - Night Blind, Poor Swimmer, Heavy-Handed, Burns the Food,
      Butterfingers, Unlucky, Seasick and Saddle-Sore are new.
    - Squeamish and Notorious stay.
    - Frail, Blunt, Heavy-Footed, Clumsy, Short of Breath and Outlander
      are gone; a character that had one simply loses it.
  - **Picks:** up to 4 good traits, plus one more for each flaw (up to 2
    flaws; no limit since round 49). Flaws no longer give stat points.
  - **The list scrolls** (wheel, arrows, or moving down it). Good traits
    come first, then a divider, then the flaws. Each line shows the start
    of its description, and the whole of it shows under the list and in
    the box on the right. Picking past your limit says why.
- *The game's version* (`src/version.js`, `GAME_VERSION`, now 0.48.0; also
  in `package.json`):
  - It's shown at the bottom right of the title screen.
  - Every save records the version it was made in, and the save list
    shows it (orange when it differs).
  - Loading a world from another version (or from before versions were
    recorded) warns you first. You can load it anyway or go back.
  - A hosted world advertises its version. Joining a world on another
    version is refused by the relay. The join list marks such worlds, and
    choosing one says which version each side has and that you can't join
    it.
- *New origin: Fallen Star* (see `game/starfall.js`, `render/wing.js`):
  - **The opening scene** is a painted night over one of Thessa's
    villages. Its people stand in the lane looking up, some pointing, and
    a child shouts. A new star grows and comes down behind the hills, the
    night turns white, and a dome of light swells up. The shockwave rolls
    across the fields and knocks the villagers flat. Then black, and what
    you remember. ENTER skips it.
  - **Where you start:** a crater of scorched earth with ash at its
    heart, in the hills near that village.
  - **The wing:** one white wing at your back, edged in gold. It glows
    (drawn over the dark at night) and sheds motes of light. It shows on
    the character screen's preview too.
  - **The second roll:** right after a dodge roll, you can roll again
    without stamina. That spends the wing: it goes thin and grey, and
    grows back over 20 seconds (`WING_BACK`), with a flash when it's
    whole.
  - **Wary townsfolk:** the superstitious and gloomy, and about a third
    of the rest, think 12 points less of you. Townsfolk often greet you
    about your wing (warily or with wonder; children want a feather), and
    there's a new topic, "About my wing...".
  - **In a world with others:** a player joining as a Fallen Star lands in
    a crater of their own and sees the scene on their own screen. When
    their star strikes, every other player on Thessa sees the flash, is
    shaken (harder the closer they are) and is told which way it fell.
    Players nearby see the blast itself, and the villagers close by cry
    out.

## Round 49: darker fights, achievements and titles, painted openings

- *Fight and master music, darker and each its own* (`game/music.js`,
  `game/synth.js`, `game/compose.js`):
  - **New instruments:** low strings (a chugging ostinato when short), a
    distorted guitar, monks chanting, shrieking horror strings, a war horn,
    a "braam" wall of brass, a beating reese bass, an outlaw's twanging
    baritone guitar, a bit-crushed machine voice, a whale-like call from
    the deep and a droning wooden pipe. New drums too: a gong, a cinematic
    impact, rattling chains, a stamping foot, a low war snare and thunder.
  - **Each fight its own lead and drums:** beasts get a war horn over
    war drums and stamping (still no snare); things of the night get
    shrieking strings over a reese bass and chains; the watch get brass
    walls, galloping cello and a timpani march; bandits get the twanging
    guitar over boots and slow claps, in the desert mode. Each old place's
    fight differs again (a barrow's dirge, a mine's grinding guitar, a
    crypt's organ toccata, a Kavorent hall's broken machine, a grotto's
    deep call, a wildwood's droning pipe), as do Kharos's and Myrrow's.
  - **Darker, not playful:** fights are in dark modes, with no bright
    plucked or belled arps and no shakers or bright hats. The tune moves
    slower than the drive under it, low and with few leaps.
  - **Masters' themes:** brass walls (or the place's own instrument) on
    the beat, a gong as each part opens, an impact when the fight moves
    into a new phase, and low strings (or a guitar, a shriek, a machine)
    racing as it climbs.
- *Every cutscene has its own music,* heard nowhere else: the falling
  star (celesta and choir, then a music box in the dark), home (hammered
  dulcimer and horn), the voyage (a fiddle's jig), the storm (a wailing
  choir, brass walls, thunder), the eruption (shawm, war drums, power
  chords), the Wall coming down (organ and choir in the dark, then a
  brass hymn), a spire waking (a theremin over the rite) and a master
  falling (a slow fanfare with a gong). Death keeps its own.
- *Flaws have no limit.* Every flaw you take gives one more good-trait
  pick.
- *Achievements and titles* (`game/achievements.js`, `ui/feats.js`):
  - 30 achievements, each unlocking one title. Every title starts locked;
    an account that went by one it hadn't earned goes by none now.
  - They're seen as you play (blocks placed or mined, foes defeated, fish,
    crafting, harvests, insights at a study, locks picked, people saved,
    map explored, a second island, coins carried, old places, masters
    brought down, a spire opened, the Wall falling, duels, rising again,
    citizenship somewhere you weren't born, guard duty, being well liked,
    being a town's hero, being wanted, bandit leaders, and one for each
    origin).
  - They're kept in the browser and with your account (so they travel with
    its code and the game's own server). Earned in someone else's world,
    the host sends them to your screen and your account keeps them.
  - **L** (in a world, yours or someone else's) or **A** on the title
    screen opens the list: what's done, what each takes, and the title it
    unlocks. ENTER on an earned one goes by that title. The account window
    only offers earned titles, and has an Achievements button.
- *Update a world's version:* in the save list (single player, **U** or
  the Update button) and in the multiplayer menu's list of your worlds, a
  world from an older version can be updated to this one. You're warned
  first that it may not all work and that it can't be undone. Only the
  version mark changes; a newer world can't be taken back. (The version is
  now 0.49.0.)
- *Openings, painted, for everyone* (`game/intros.js`, `game/cutscene.js`):
  - The two openings that played out in the world are now painted scenes,
    like the Fallen Star's:
    - **Native:** your home town on its hillside grows out of bare land as
      its history is told, a day racing past every couple of seconds: the
      hall and its bell tower first, houses rising frame by frame, lanes
      laid, woods cut back, fields tilled, walls last. The houses, roofs
      and land follow its people's culture and its biome. Then the town
      today with its people about, and the picture draws in to your
      family's door.
    - **Castaway:** your ship at sunset with the Wall ahead and lightning
      inside it, the crew's last words on deck; then the gap, rain and
      rising seas, the bolt that splits the mainmast and fires the
      canvas, and black.
  - **In worlds with others:** the host of a new world gets an intro, and
    so does every newcomer. A newcomer native is born in their own home
    town, a castaway washes up on the beach, a star falls in its crater.
  - **Kept out of the world until it's done:** while your intro plays, no
    one sees you, bumps into you or goes after you, and nothing happens to
    you. When it ends you're set down where your story puts you.
- *The Fallen Star's wing* is smaller (16 pixels across, not 22), with a
  smaller glow.
- *Fixed: an old place cleared while you're away shows it when you come
  back* (`world/sites.js`). If you'd changed the ground by it (dug, built,
  felled a tree) and moved far off, it used to come back looking as it was
  before it fell in.

## Round 50: cooking anything, the watch as a body, saves in detail

- *Cooking* (`world/dishes.js`, `game/cooking.js`, `ui/cook.js`,
  `render/dishart.js`):
  - **Cook anything, at four places:** a campfire (now cooked at: **L**
    lights it, **P** puts it out, from the cooking window), a furnace's
    pot, an oven, or a table. Put in one to three things, *any* things
    (bread, sand, an iron ingot...), and cook them. Each place has its own
    minigame: turn the skewer as the marker crosses the glow (campfire);
    keep the pot at a simmer with ↑ and ↓; crimp the crust with the arrows,
    then take the pie out when it's golden (oven); chop on the marks as
    they pass under the knife (table). Bakers' ovens and furnaces show
    **[K] Cook** in their crafting window.
  - **Every item is one or two hidden kinds** to a cook (metallic, cold,
    meat, hard, soft, sticky, chewy, leathery, hot, crumbly, juicy, dry,
    squishy, sweet, salty, bitter, earthy, fishy and more, 25 in all). You
    learn what a thing is by cooking with it, and the tooltip says so ("To
    a cook: crumbly, dry").
  - **What it does:** up to three of the kinds in it are drawn, each
    giving one of its three effects (two good, one bad). Cook it well and
    the good ones come up far more often. Some kinds make it last longer
    or shorter. With two or three things in it, there's an even chance
    one kind becomes a *condition* instead: "only while you wear metal
    armour", "only at night", "only underground", "only in a town"...
    Effects include mining faster, fire or cold troubling you less, taking
    less harm, moving faster, more breath, stronger blows, healing over
    time, seeing in the dark, fish biting sooner, and on the bad side
    slowness, a turning stomach and taking more harm. At most three dishes
    work at once (the oldest wears off). Dishes can be eaten at full
    health, for what they do.
  - **Named and pictured by what went in and where:** sand, bread and an
    iron ingot in the pot make a *Sandy Bread and Iron Stew* (a pie can't
    be made at a campfire). The picture is made from the pictures of what
    went in: chunks on a skewer, a bowl of stew or soup, a salad, a pie or
    tart with its filling on top, a loaf, or a platter.
  - **Recipes:** **W** after cooking writes it down; the Recipes tab
    (**TAB**) makes it again (**ENTER**) from the same things at the same
    place.
  - **The town's cooks cook too:** cooks, innkeepers and bakers start with
    a stocked pantry, buy more from farmers, fishers and traders, cook
    their own dishes by the same rules (writing down the ones that turn
    out well), and put them up for sale.
- *Food heals over time:* anything eaten heals only 1 to 3 at once (the
  bigger the meal, the more), and the rest of what it's worth over the
  next few seconds.
- *The watch fight as a body* (`entities/tactics.js`, `entities/npc.js`):
  - Against four foes or fewer, they spread out round them, shared out
    fairly among the foes, each in a place of their own.
  - Against more than four, they form a line as wide as the enemy's
    front, hold it, and take whoever comes into reach.
  - They don't stand on each other or bunch up: a guard on another's spot
    steps aside, and one crowded gets to their own place before swinging.
  - **Salves:** each guard buys a healing salve or two from the herbalist
    or a trader while they have the coin. Fallen back and hurt, they drink
    one (not with the foe at their elbow, and not twice in a row).
- *Masters use everything they have:* every master now has at least
  three different attacks in every phase. A master kept waiting gets the
  next of its works ready, one at a time, not all at once (which used to
  bring the same one or two round again and again). New works: the Lantern
  Lord's cold beam, the Obsidian Abbess's fan of shards, the Kiln Priest's
  funeral urns that burst into flame, the Molten Heart's chain lash (or
  slag rain once its anchors are gone), the Hollow Saint's halo of rings
  with one gap, and the Abyssal Clam's jet of sea and spat pearl when
  you keep away from it. The Pearl Queen stays open longer, with at most
  two guards.
- *Saves in detail:* picking a save in the load list (and a world in the
  multiplayer menu) opens its details (world, hero, origin, day, place,
  players, seed, when it was saved and its version) with **Load** (or
  **Host**), **Update** (older versions only) and **Delete** (press twice).
  The list itself no longer has an update button.
- *Older worlds brought up to this version* (`game/migrate.js`): each
  version from now on has its own step. A world from an older version is
  brought up whenever it's loaded, and for good when it's updated: its
  save filled in (recipe books, cooking counts, broken effects dropped),
  then once it's loaded, every town as it's laid out gets what's new (its
  kitchen and bakery pantries stocked, a salve for each of the watch).
  What only comes with a new world (its land, its places) can't be added.
  (The version is now 0.50.0.)
- *The Fallen Star's wing* is a blue, dragon-like wing, faintly glowing
  and see-through, a little smaller (14 pixels). It's drawn in its place
  among everything else (it used to be drawn again on top of things in
  front of it, and of you), lights what's round it, and a wing roll now
  bursts with light and wind: a beat of the wing, rings, a trail of blue
  after-images and sparks.
- *The openings, repainted* (`render/scenekit.js`): people are proper
  figures with their arms at their sides (no hands off on their own),
  pointing, waving, running, cowering. Houses are seen three-quarters on,
  with their gable end, roof and eaves, framed windows and shadows.
  Trees are shaded, clouds heaped. In the castaway's, the ship's sails
  hang from their yards and the rigging joins up, she sits in the water
  among layered waves, and the Wall is a bank of storm cloud. In the
  Fallen Star's, the shockwave rises from behind the hills.

## Round 51: recipes on scrolls, instruments, the openings painted again

- *The Fallen Star's wing when you're out of breath:* a roll you're too
  winded for (no stamina left) is taken on the wing instead, if it's
  grown back, and costs no stamina. As before it also gives a second roll
  straight after the first. The wing is spent either way and grows back.
- *Cooking* (`ui/cook.js`):
  - **What comes out, with a flourish:** once it's cooked, sparks are
    drawn in round the pot and it builds for a moment, then bursts out
    with rays of light, a shower of sparks and a fanfare. How grand depends
    on how well it was done: *PERFECT!*, *Well cooked*, *Edible*, or a
    puff of smoke and a sad note for *Burnt...*. The stars ring in one at
    a time. **SPACE**, **ENTER** or **ESC** skips to the end.
  - **The window keeps inside itself:** long dish names wrap onto two
    lines, the details are cut to the room there is, and the buttons sit
    on two rows. Nothing runs off the edge any more.
  - **Cook in a furnace:** a furnace's crafting window has a
    **[K] Cook a dish in the pot** button along its bottom (a baker's oven
    has **[K] Bake a dish of your own**). **K** works too.
- *Recipes on scrolls* (`world/dishes.js`, `game/cooking.js`):
  - With a blank **scroll** in your pack, **S** copies a recipe onto it.
    Use it on the cooking window's Recipes tab, or when a dish is done. Or
    hold the blank scroll and press **F** or right-click to pick any recipe
    you know. You get a *Recipe: ...* scroll, with the dish on it, that
    stacks and can be sold or handed to another player.
  - **Reading one** (hold it, then **F** or right-click) teaches you the
    recipe, and you keep the scroll.
  - **Selling:** cooks, inns, bakers, scholars and general stores buy
    recipe scrolls (they're worth three times the dish). A cook,
    innkeeper, baker or barkeep who buys one learns it and cooks it after.
  - **Buying:** the town's kitchens now and then put up a scroll of one of
    their own recipes for sale (two at most).
- *What's working on you, as pictures:* each dish or potion working on
  you is shown below your health as its own little picture: the dish
  itself, or the potion it came from. Its time left is underneath (*4h*,
  *52m*), blinking in its last quarter of an hour. Hover over one for its
  full details and when it wears off. (It used to read "undefined +
  undefined...".)
- *Instruments* (`game/instruments.js`, `ui/instrument.js`): hold one and
  press **F** or right-click. A strip comes up showing which key plays
  which note. While it's up you stand still and only its keys, the mouse
  (click a key to play it) and **ESC** (put it away) do anything. Each
  instrument has its own keys and its own sound:
  - **Lute** (plucked): **A** to **;**, a C major scale.
  - **Flute:** **Q** to **P**, D dorian.
  - **Lyre** (harp): **1** to **8**, a pentatonic scale.
  - **Fiddle** (bowed): **Z** to **/**, G minor.
  - **Hand drum:** **F G H J K**: a boom, a tone, a slap, the rim and a
    shake.
  - **Hunting horn:** **1** to **5**, the horn's natural notes.

  Notes float up off you, and people nearby sometimes say what they think.
  The general store sells lutes, flutes, clay pipes and blank scrolls; the
  carpenter sells lyres, fiddles and hand drums; the trapper sells hunting
  horns. Townsfolk who play music for a hobby carry one (not the horn).
- *The clay pipe:* hold it and press **F** or right-click to smoke it.
  Puffs of smoke curl up off you for a few seconds and the bowl glows. It
  does nothing else.
- *The openings, painted again* (`render/brush.js`, `render/art_home.js`,
  `render/art_star.js`, `render/art_erupt.js`, `render/art_wall.js`):
  - **How they're painted:** every opening is now painted at half the
    screen's resolution and scaled up, with a shared painting kit:
    colour ramps whose shadows are cooler and lights warmer; noise for
    rock, foliage and water; and painters for skies, heaped clouds,
    ridged mountains, hills, broad trees, pines, palms, bushes, meadows,
    rocks and houses.
  - **The houses are one piece:** each roof's end is exactly its gable,
    with nothing sticking out.
  - **Your home town** (native start): layered, hazed mountains (mesas in
    the desert), hills and forest, a lake with reflections where there is
    one, then the town itself. Its hall has a bell tower and flag, its
    temple a spire or dome, and there are fields in crop rows, lanes,
    people about, chimney smoke, lit windows at dusk, swaying trees in
    front, and clouds and birds drifting over. Each land looks like itself.
  - **The castaway's ship:** the sky turns from warm to storm, with
    lightning flashes. Her flags wave, she leaves a wake past rocky islets
    with gulls, and the rain splashes on the sea.
  - **The Fallen Star:** a village at night under the Milky Way and the
    moon, with mountains and forested hills behind. Its people stand round
    a bonfire in the square, on the ground and clear of the houses (they
    used to float on the houses' walls); a child points up. There are
    thatched cottages with lit windows, a well, lanterns, fireflies and
    smoke. When the star lands, a billowing bank of dust rolls out.
  - **The Sleeper's eruption**, seen from across the sea at dusk (a beach
    with palms and people watching) or close up from Kharos (scorched
    ground and dead trees). The crater glows and smokes first. Then
    there's a fire fountain, rocks flung out trailing smoke, lava running
    down its sides in glowing channels, and an ash cloud lit red from
    beneath, with lightning in it. Its glow lies across the sea, and ash
    or embers fall.
  - **The Wall coming down:** the Dagoni Islands seen from high above, as
    the map has them (mountains raised, coasts with shallows and surf),
    ringed by the storm's cloud banks. The far banks tower; the near ones
    lie low so the islands show over them. The spires' beams go out one
    by one, the banks blow outward and thin, then sunbeams come through
    and the sea turns blue and sparkles.
- *Older worlds:* a world from 0.50 is brought up when it's loaded. The
  potions working on you get their pictures, the shops get their
  instruments, pipes and scrolls in, and each kitchen gets a recipe
  scroll to sell. (The version is now 0.51.0.)
## Round 52: the world's stories

Everything that goes on out there is now a *story* (`sim/saga/`). A
woodcutter who ran into outlaws, a pack denned up near a town, a child
lost in the woods, a price on a player's head: each one keeps going
whether anyone is watching or not. It grows if it's left alone, and it
leads on to other stories. The people in a story ask things of you, and
the town's guards, passing adventurers and other players can take the
same task on. Whoever finishes it first ends it for everyone. All the
dialogue is written by hand; none of it is generated.

- *How it works* (`sim/saga/core.js`):
  - **Events:** the world's systems (outlaws, deaths, crimes, wars, the
    volcano, the spires, crownings, exiles, famine) report what happens.
  - **Stories:** each event can start a story or move one along. A story
    is a chain of steps, and each step decides what happens next from how
    things stand.
  - **Near and far:** a story far from everyone playing is worked out a
    day at a time, in the background. Once you've had a hand in it, or
    come within about 120 tiles of it, it's acted out in full: its people
    walk out to meet you, fight you and talk to you.
  - **Word spreads:** a task is known in its own town first and reaches
    the towns around it over the following days.
  - **Saved:** all of it is kept in your save.
- *Tasks, and the marks over heads:*
  - **Over people's heads:** a gold **!** means they have something to
    ask. A green **?** means it's done: go back to them to be paid. A grey
    **?** means you're still on it. A blue **!** means someone in a story
    wants a word with you.
  - **In talk:** *I'll do it* takes a task on, and *It's done* turns it
    in. Anyone grown can tell you what trouble they've heard of round
    there.
  - **Kinds of task:** clearing a camp, slaying, hunting, fetching,
    delivering, meeting, rescuing, escorting, finding, paying, defending,
    investigating, smuggling and contracts.
- *The quest log* (**O**, `ui/quests.js`) has four tabs:
  - **TASKS:** what you've taken on.
  - **HEARD OF:** what you know is going on but haven't taken on.
  - **STORIES:** each story you've had a hand in, with what came of it
    and what it led to.
  - **YOUR NAME:** your fame, your name among the outlaws, who holds a
    grudge against you, and the bands you have a truce with.

  Keys: **M** marks a task on your map, **G** gives it up, and **1-4** or
  **TAB** change tabs. The journal lists what you're on, and a notice
  board's new **WORK** side lists what's asked for in that town (tasks
  nobody in particular is asking can be taken straight off the board).
- *Outlaws* (`motifs/threats.js`, `motifs/bandits.js`, `motifs/camp.js`):
  - **A plea:** a worker out past the edge of town (a woodcutter, a
    trapper, a shepherd) runs into a band or a den and comes home asking
    for help.
  - **Left alone, a band grows:** it digs in (stakes, then a palisade,
    then a stronghold with a lookout), goes after whoever told on them,
    raids the town or takes in more men. The one who asked may not live
    to see it done, and then their family takes it up.
  - **Your name among them:** kill enough of a band and every outlaw knows
    you. They send killers after you on the road (some with orders to
    take you alive) and put a price on your head that anyone may take up.
  - **A letter from the chief:** a messenger brings it (hold it, then
    **F** or right-click to read it): *come and talk, at dusk tomorrow.*
    What the chief really wants might be a truce, to recruit you, single
    combat, tribute, or a trap.
  - **Whoever kills you is promoted:** they get a name (*Kestrel, the
    Wanderer's Bane*), better arms and armour, and a price on their head.
    Every adventurer and soldier in the country then goes after them.
  - **A windfall:** a band that comes by a Kavorent core, a relic or
    Kavorent arms is a good deal more dangerous, and the realms want it
    back.
  - **A siege:** a realm musters soldiers to storm a stronghold, and you
    can go with them.
  - **Join a band** and they have work for you: shaking down a merchant,
    fencing goods, scouting a town.
- *Captured* (`motifs/captive.js`):
  - **Taken alive:** fall to outlaws who wanted you alive and you wake in
    an iron cage at their camp.
  - **What they take:** your weapons, armour, coin and gold, relics,
    Kavorent tech and Kavorent cores all go in the strongbox by their
    fire. Bread and lockpicks are left.
  - **What they want:** a ransom, which anyone can pay to the jailer, and
    then you walk out with your things and safe passage; to recruit you;
    or to make an example of you, and you're thrown out in the wilds with
    nothing.
  - **Getting out:** pick the lock if they missed a lockpick, or someone
    else frees you: another player, your town's watch or an adventurer.
    Kill the jailer for the key, or wipe out the band.
  - **Afterwards:** your things stay in their strongbox until someone
    opens it.
  - **Leaving the game while held:** you come back still in the cage.
- *Beasts* (`motifs/beasts.js`): a pack dens up near a town. It grows,
  takes the sheep, then a worker out alone. Once there are five or more,
  one of them may grow a name (*the Grey Widow*), and the bounty on it
  rises with every life it takes.
- *Townsfolk* (`motifs/people.js`, `motifs/crime.js`):
  - **A vendetta:** kin want the killer's head. If the killer was you,
    they come to have it out with you: pay the blood price, apologise, or
    face them.
  - **A lost child** follows you home once you find them.
  - **Missing on the road:** someone set off for another town and never
    got there.
  - **A feud** between two families gets worse every few days.
  - **Fever:** bring the herbs, then hand the cures out to the sick.
  - **A runaway** to the outlaws, to be brought home.
  - **A challenger** wants your name.
  - **A murder:** ask about town, then name the killer to the watch.
  - **A thief** in the market at night.
  - **Smuggling.**
- *Realms, faith and the wider world* (`motifs/realm.js`,
  `motifs/faith.js`, `motifs/world.js`):
  - **Realms:** war orders to carry, a spy's walk, a prisoner of war to
    ransom, and a pretender to the throne.
  - **Faith:** a saint's stolen bones to bring back, an old pilgrim to
    walk to the holy city, and offerings before the Sleeper wakes.
  - **The wider world:** a rumoured core, refugees from Kharos, famine
    relief, a shortage, and a merchant's stolen goods.
- *Between players* (`motifs/players.js`):
  - **Contracts:** a contract on one of you can be taken up by anyone else
    playing. A go-between finds you with the offer, or ask the town's
    shady sorts.
  - **No opting out:** the one the contract is on never sees it and can't
    turn it down. Only the others choose whether to take it.
  - **Fighting:** once you've taken a contract you may fight its target
    anywhere, even with player fighting switched off.
  - **Paid in full:** you're paid when you bring them down, or take them
    alive if that's the deal. The money is set aside when the contract is
    posted.
  - **Bounties:** kill someone in front of witnesses and the town puts a
    price on you. Bounty hunters drag you back to its jail.
  - **A wager:** two of you making a name are set against each other.
  - **Two beacons:** two fires on two hills, which have to be lit at the
    same moment, one of you at each.
- *Your standing:* what the stories say of you changes how towns treat
  you (riding with the outlaws who raided them, or killing the beast that
  took their children).
- *Updating an older world* (migration 0.52.0): outlaws you'd already
  killed count toward your name among them, and every band with a price on
  its head starts a plea for help in that town.

## Round 53: dishes that do things, and two fixes

- *Fixed: older multiplayer worlds froze the game.* Opening the details
  of a world saved in an older version asked "Update this world?" again
  every frame. The prompts piled up until the game crawled. It now asks
  once, when you press **U** or click **[U] Update**. This affected
  single-player saves too. The save list also no longer reads every save
  in full each frame just to see that it's there.
- *Fixed: a dish's effect picture under the HUD* now shows what it does
  when you point at it with a window open (your pack, say). If a window
  covers the picture, the window's own tooltip shows instead.
- *Triggers* (`world/dishes.js`, `game/dishacts.js`): a cooked dish's
  condition can now be something you do, not just a state you're in. Its
  effects switch on for 15 seconds each time it happens:
  - each time you break a block;
  - each time you're struck;
  - each time you eat;
  - each time you land a blow;
  - each time you bring something down;
  - each time you roll;
  - each time you land a fish;
  - each time you set a block down;
  - each time you make something;
  - each time you speak to someone;
  - when you fall below half health.

  Each kind of ingredient has its own trigger. A dish cooked with two or
  three things has an even chance of a condition, and half of those are
  triggers.
- *Active effects:* an effect can also be something that happens. It
  happens on the dish's trigger. A dish without a trigger does it every
  so often instead, while it lasts and its condition holds. Each kind of
  ingredient has a good one and a bad one. Each act waits a while before
  it can happen again.
  - **Good:**
    - lightning on the nearest foe;
    - a small blast that throws back the foes around you;
    - flame bursting over a foe (setting the ground alight, outside
      towns);
    - a heart of health back;
    - a frost burst (one foe frozen, the rest slowed);
    - a gust of wind;
    - a quake that staggers foes;
    - sticky threads that catch foes;
    - a blinding flash;
    - thorny vines that lash a foe;
    - a blink a few paces ahead;
    - your breath back all at once;
    - flowers that spring up and mend you and those near you;
    - fish falling from the sky;
    - a storm whose lightning falls on your foes;
    - a ward that turns aside the next blow;
    - a burst of speed.
  - **Bad:**
    - lightning on you;
    - going off like a firecracker;
    - catching fire;
    - freezing stiff;
    - turning into a **sheep** for 15 seconds (you can walk, but you
      can't fight, dig, build or use things, and you bleat);
    - stumbling, winded;
    - feet stuck fast;
    - hiccups;
    - a sneeze that drops what you're holding;
    - a stink that people nearby don't like;
    - a storm gathering over you, its lightning striking near you;
    - lurching off somewhere;
    - heavy legs.
  - **Who gets hit:** acts aimed at foes only hit what's actually
    fighting you, never townsfolk.
- *What a dish says it does:* on a trigger, a ◆ line names it, then each
  effect follows. A passive one shows how long it lasts. An act is marked
  ► (blue if good, red if bad).
- *Older worlds* (migration 0.53.0): dishes already cooked keep what they
  did. Each town's kitchen puts one of the new kind up for sale.

## Round 54: story upon story

There are now 87 kinds of story (`sim/saga/motifs/`), 51 of them new.
Not every story is trouble. Some are joyful, some hopeful, some turn on a
single choice. Who's in a story, and what they're like, decides much of
how it goes: the romantic warm quickly, the proud slowly, the stubborn
dig in. What you do (or don't) decides the rest.

- *Stories that meet and part* (`sim/saga/core.js`):
  - A story can **split** off one of its own: a festival dance becomes a
    courtship; a deadly fever starts a witch hunt; a cursed box from a
    treasure map brings ill luck.
  - Two stories that run into each other can **join** (a wedding ends the
    feud between two families; a challenger enters a tournament
    instead), or **fuse** into a third.
  - A story can be **retitled** as it turns into something else.
  - The quest log shows what a story once was, what it became part of,
    and what went its own way from it.
- *A hidden story* (`motifs/intrigue.js`, rare): a stranger settles in a
  small town and does good deeds for weeks. Then the mayor dies in the
  night: "a fall", "a fever", "the millpond". Nothing tells you this is a
  story. It starts only if you wonder aloud whether the death was what it
  seemed.
  - Then it's in your quest log, as what you've found out, in the words
    you were told. That could be:
    - what the one who laid out the body noticed;
    - what neighbours saw or heard that night (a hood, the colour of
      someone's hair, a smell of someone's trade, which side of town they
      ran to, dogs barking at a stranger, a foreign word);
    - a child who saw a paper hidden under a stone, and the letter in
      cipher under it;
    - who's new in town (there are other new faces too);
    - who had their own reasons to wish the mayor gone, and who can vouch
      for them.
  - Not every witness is right. The killer may plant a false story, or
    silence someone who saw too much, once they hear you're asking.
  - Nobody tells you who did it. Say it to their face. Get it wrong and
    an innocent is shamed (three wrong guesses and the town stops
    listening). Get it right and they fight, run, or confess proudly.
  - Leave it alone and, if their realm goes to war with this one, they
    open the way: the granary burnt, the well fouled, a guard dead and the
    keys gone, or the treasury emptied. Then everyone knows.
  - Sometimes the agent gets themselves elected mayor.
- *Matters of the heart* (`motifs/hearts.js`):
  - **Courtship.** Most matches the town makes are now courtships first
    (see `sim/life.js`). Each heart warms or cools on its own. Trouble
    can come up: one too shy to say it (carry their letter), a rival
    suitor, a parent against it (talk them round, or the lovers may
    elope), doubts that want the right gift, a secret come out (a debt,
    an old promise, an old love), or two families at war (a wedding may
    end their feud). You can say a good word, or warn one off the other.
    On the day there may be cold feet, an objection, a downpour or a
    mystery gift. Lovers from two towns: one moves to the other's. If you
    had a hand in it, you're asked to the wedding.
  - **A child on the way.** Births are often a story now: a cradle to
    make, and sometimes a hard birth that needs herbs quickly. Some are
    twins. Some are named after whoever helped.
  - **Making it up:** family who haven't spoken in years. Carry the
    letter.
  - **An elder's last wish:** to see the sea (walk them to the water), a
    dish their mother made, a song, an old heirloom, a letter to an old
    friend.
  - **Home again:** someone long gone comes back. They may be welcomed,
    rich, haunted, hunted by their old band (stand by them the night the
    outlaws come), or not who they say they are.
- *Learning* (`motifs/academy.js`, `sim/college.js`): every city raises an
  **Academy**, a large building on a lot at its edge.
  - Inside: a hall with a registrar's desk, a kitchen, a practice hall, a
    lecture room and a gem workshop.
  - **Terms:** a term runs over three to five days, with a class or two a
    day, each in its own room at its own hour. Enrol at the registrar's
    desk (the fee depends on the city).
  - **Classes:** be in the right room for an hour of the class and it
    counts. You come out with practice in it, plus something extra:
    - cookery: a recipe and the dish;
    - gem-setting: a cut stone;
    - natural philosophy: answers for the realm's scholars;
    - swordplay: a bout with the swordmaster.
  - **Passing:** pass half your classes to graduate, earning a diploma
    and a title.
  - **During a term,** a master may fall ill (take the class yourself if
    you're good enough), two students may become rivals (or more than
    rivals), one may not be able to pay their board, one may turn out
    brilliant.
  - **Townsfolk** study too, and some come home with a new trade.
  - **A student's journey:** someone in a town who dreams of the Academy.
    Their family may help or stand in the way. Help them find the fee.
  - **New crafts:** cookery and swordplay now have ranks. Cookery makes
    every dish a little better. Swordplay widens the moment to parry.
    Bouts count, won or lost.
- *Good days* (`motifs/festive.js`):
  - **Festivals:** food for the tables, flowers, music if you play, and
    a contest on the night (riddles, an eating match, a wrestling ring).
    It might rain, be raided, end in a brawl, or start a romance.
  - **Tournaments:** fight your bouts in the square to a yield. There's
    a masked knight, the favourite may be hurt, and someone may pay you
    to lose.
  - **A bard's song:** about you (told true, made grand, or not at all),
    an outlaw who won't like it, or the mayor.
  - **The harvest:** a bumper year (and the harvest home), a storm
    coming, a blight, or boars in the fields.
- *Ventures* (`motifs/ventures.js`):
  - **A new business** (put money in for a share).
  - **An apprentice** with a kind, hard or jealous master.
  - **A treasure map** (gold, nothing, rival diggers, the dead who guard
    it, a curse; share it or don't).
  - **An expedition** to guard a scholar on.
  - **A barn raising.**
  - **A rivalry**, which can end as friends, in a feud, or in a
    courtship.
- *Wonders* (`motifs/wonders.js`):
  - **The white stag:** hunters against the devout; see it up close
    for a blessing.
  - **A stray** that won't leave (or a riderless horse).
  - **A haunting:** a ghost, a squatter, a prank, or grief.
  - **A shipwreck.**
  - **The well run dry.**
  - **A falling star.**
  - **The great fish** of the lake (land it with a big catch near its
    water).
  - **A pig loose in the market.**
  - **Bees in the chimney.**
  - **Ill luck.**
- *Families* (`motifs/kin.js`):
  - **An orphan:** who takes them in.
  - **A golden wedding.**
  - **A letter come late.**
  - **An inheritance:** a will that's fair, all to one, to a stranger,
    to the cat, or missing.
  - **A prodigy:** off to the Academy, perhaps.
  - **The sleepwalker:** follow them at night.
  - **Two of a kind:** a twin, a trickster, or just the nose.
- *A town's troubles* (`motifs/troubles.js`):
  - **The moneylender:** pay it, lean on them, or find their crooked
    second column.
  - **Shares in a silver mine:** go and look at the "mine".
  - **An election:** speak for one side.
  - **A strike.**
  - **The ratcatcher:** pay what was promised.
  - **A witch hunt.**
  - **A duel of honour at dawn.**
  - **The gambler:** win it back, or catch the loaded dice.
  - **A miracle tonic:** have it tested.
- *On the roads* (`motifs/roads.js`):
  - **Lost in snow, sand or fog.**
  - **The bridge washed out.**
  - **A child alone** off the road.
  - **A stranger with no memory.**
  - **A travelling show:** wrestle the strongman; find who really stole
    the candlesticks.
  - **A noble hiding as a farmhand.**
  - **An old soldier's last errand.**
- *More variety in the older stories:*
  - Pleas for help come from all sorts: a parent whose child saw them,
    the watch, a priest, the innkeeper, an old one who's seen it before,
    as well as those who work out there.
  - An outlaw chief's letter may say they're leaving (sometimes it's a
    feint), or come with a purse to buy peace. Honest and proud chiefs
    don't lay traps.
  - A named outlaw may be wanted, sung about as a folk hero, too feared
    for anyone to post a price, or ready to turn on their band (or
    pretend to).
  - Captors' plans depend on their chief, and a soft-hearted outlaw may
    let a captive go.
  - A murderer may confess, or point at someone else.
- *A room at the tavern* (`sim/inns.js`): every tavern has a room in a
  back corner, with two beds behind a door. Ask the innkeeper (or the
  barkeep, or the cook if there's nobody else) to let it for one night,
  three, or a week (longer stays are cheaper by the night). While it's let
  (until mid-morning after the last night), anyone playing may sleep in
  its beds; when it isn't, nobody may.
- *Older worlds* (migration 0.54.0):
  - The new stories simply begin.
  - Cities raise their Academy within a day or so.
  - A tavern in a part of town changed since it was saved gets its room
    put in.

## Round 55: fixes, and a quest log button

- *Fixed: the notice board's tabs* (TOWN, NEWS, WORK) are now centred.
  Nothing on the board runs past its edge any more: a long line wraps
  onto the next, keeping its indent.
- *Fixed: the watch and your weapon.* In a town where weapons may not be
  drawn, a guard no longer tells you to put yours away while something is
  coming at you: a beast, an outlaw, anyone fighting you. They wait until
  you've been clear of foes for about five seconds.
- *Fixed: a story's dialogue flickering.* Talking to someone with a
  story to tell (a guard whose child is missing, say), the way they asked
  kept changing every frame. Each option now keeps the words it first had
  for as long as the window is open. A story's "Is something wrong?" also
  reads the same for the same task each time you talk to them.
- *Quest log button:* a **QUEST LOG [O]** button sits under the map.
  Click it (or press **O**) to open the whole log. It shows how many tasks
  you've taken on, or, in green, how many are done and waiting for you to
  report back.
- *Dishes that do things do them more often.* The waits between a
  dish's acts are shorter, most of all for the good ones:
  - the storm that strikes your foes: 90s to 35s;
  - fish from the sky: 40s to 20s;
  - flowers that mend: 25s to 15s;
  - a heart back: 20s to 12s.

  A dish with no trigger does its act every 15 to 30 seconds (once its
  own wait allows), not every 45 to 90. A bad one does its act every 40
  to 70 seconds, not every 90 to 180.
- *Running away is 15% slower*, for anything running from danger:
  - wildlife bolting;
  - monsters backing off;
  - townsfolk fleeing a fight or retreating hurt;
  - outlaws breaking off.

  (`FLEE` in `config.js`.)
- *Older worlds* (migration 0.55.0): the long waits already counting down
  on a dish you've eaten are let go.

## Round 56: armour caps, story deaths, and many fixes

- *Births are the towns' own again.* There's no longer a story for a
  child on the way; the town simulation handles births by itself.
- *Armour is held in.* Stars and plating still make armour better, but
  each slot now has a ceiling it eases up to:
  - helm: about 15%;
  - body: about 33%;
  - legs: about 18%;
  - boots: about 10%.

  The best possible set (five stars, sturdy, plated) comes to about 75%,
  and nothing, with the watch's own kit included, goes past 80%. A plain
  iron breastplate is still 26%; a five-star sturdy one is about 32%, not
  45%.
- *The chests of the old places glow* a soft gold while there's anything
  left in them, so you can see them from any side, even round a wall. An
  emptied chest goes dark.
- *Stars by island.* Arms and armour found below:
  - on Thessa have one to three stars;
  - on Kharos and Myrrow have one to four;
  - have five stars only if they come from a master (a boss).

  Each star is rarer than the one before, a little less so the deeper you
  go.
- *Asked to save before you go.* Going to the title screen, starting a new
  world or loading another save asks whether to save first, if you've
  played on since your last save. You can save (to the game's own slot,
  or pick one), go without saving, or back out with ESC. Closing the
  browser tab on unsaved play asks too.
- *Fixed: outlaws who wouldn't fight.* An outlaw who had been out at their
  fire (or on guard) for more than a minute and a half gave up any fight
  at once, so they did nothing until you hit them. They now fight for as
  long as the fight lasts. Also:
  - the rest of a band at the fire join in when one of them sets on you;
  - a ledge or a slope between you no longer hides you from them;
  - outlaws holding a captive set on you if you come close with a weapon
    out after being warned (not only when you walk right up to them);
  - a sentry notices you from a little further off.
- *Captives.*
  - You can squeeze past someone following you (a captive you're leading
    home, a lost child), as you can past townsfolk.
  - Once a captive you're leading is back among their own (near home, or
    in a town of their own realm), they thank you and say who they're
    going home to (their partner, child, parent or friend by name). Then
    they go on alone. Your part of the rescue is done there.
- *The quest log.*
  - Under what's chosen there are **[M] Mark on map** and **[G] Give up**
    buttons. On the STORIES tab, mark finds where the story is happening,
    and give up drops every task of yours in it. Giving up asks you to
    press again to be sure.
  - What's written about a quest or story has a scroll bar (click ▲ and ▼
    or the bar). The mouse wheel scrolls the list when it's over the list,
    and the words anywhere else.
  - YOUR NAME scrolls the same way.
- *Stories mind who dies in them.* When someone at the heart of a story
  dies (the one asking for help, the captive, the lost child's parent...),
  the story ends there, cut short. The story ends this way only if it has
  nothing of its own for that death. The one it's out to see dead, its
  villains and its rivals don't end it.
- *Deaths by your hand are held against you,* the more so if it was
  someone you were helping:
  - their town thinks less of you;
  - their family thinks far less of you;
  - your fame drops and your name among the outlaws grows;
  - it goes on the town's board;
  - their kin may come for you (a vendetta).

  A captive you freed and then killed on the road home is remembered as
  just that. Killing a story's person in the wilds who stands for someone
  of a town (a captive being led home) now kills that townsperson too, so
  they no longer turn up at home later as if nothing had happened.
- *Fixed: black text.* Some messages and speech (a captive's lines, and
  for guests many messages) were drawn in black. A missing colour now
  falls back to the usual one.
- *Fixed: guests' maps.* Old places and outlaw camps learned of after a
  guest joined (told of in a tavern, come upon, beaten) now show on the
  guest's map too.
- *Fixed: reaching through walls.* You can no longer open a chest, take a
  relic or use anything else on the far side of a wall. There has to be a
  way round to it. Reaching over a table or round a corner still works.
- *Updating a world:* a save from an older version updates itself. Any
  story of a child on the way is let go.

## Round 57: trading camps, and settings for when it lags

- *Fixed: a trading company's night camp.* Out on the road at night, the
  company no longer stands stock still round the fire. They sit by it,
  see to the horses, go in and out of the tent and stretch their legs,
  and a word goes round now and then. Their guard walks the edge of the
  camp.
- *Fixed: the dead coming back.* A company member who's killed (on the
  road, at a night camp or at their camp outside a town) is gone from the
  company for good. With nobody left, the company is no more.
- *Fixed: tied horses coming back.* A horse tied up and killed (a
  company's, a town's, a visitor's) stays dead:
  - a company member who rode it walks from then on (a wagon keeps going
    with its other horse);
  - a town has one horse fewer, and its stall or place at the post stays
    empty until the handler breaks in another.
- *Fixed: a company leaving in the morning kept coming back.* Walking, a
  company gets ahead of where its journey has it on the road. Once it had
  walked out of sight it was stood back up at that spot, behind it and near
  you, over and over. Now a company that's walked off stays gone until
  you've moved well away from where it should be.
- *Settings for when it lags.* Settings (**O** in the pause menu) has a
  new PERFORMANCE part. These help a guest most, but work for anyone:
  - **Frame rate**: Full, or at most 30 a second;
  - **Lighting**: Full, or Fast (worked out every third frame, and the
    lights looked for less often);
  - **Particles**: All, Fewer or None (sparks, smoke, blood, dust);
  - **Falling rain/snow**: off leaves the sky dark in a storm, without
    the falling drops;
  - **Online (as a guest)**: Smooth (the host sends word 20 times a
    second) or Light (10 times, and your own input is sent less often
    too). Light is for a slow line or a slow machine.

  The **CRT screen effect** (already in Settings) is often the costliest
  thing to draw: turning it off helps on a weak graphics card.
- *Older worlds* (migration 0.57.0): nothing to put right.

## Round 58: player permissions

- *Permissions for players.* Hosting, the Multiplayer window (**P**) has a
  **Permissions** button by each player. It opens their permissions, to
  switch on and off:
  - **Use commands**: they can open the command console (the **`** or
    **/** key) and use it as the host can: teleporting, giving items,
    changing the time, skipping days. Their commands run as them (a
    `give` goes into their pack, a `tp` moves them).

  Permissions are kept with the world, so a player has them whenever they
  come back. The player is told when one is given or taken away, and the
  Multiplayer list shows "can use commands" by their name. Without it, the
  console key just says the host hasn't allowed it.
- *Fixed: a player who could no longer talk to anyone.* Once a player
  (not the host) had been in a fight, their "in a fight" timer never wore
  off. From then on, right-clicking someone with a weapon or shield in
  hand raised their guard instead of talking. It now wears off for every
  player, as it always did for the host.
- *Older worlds* (migration 0.58.0): nobody has any permissions until the
  host gives them.

## Round 59: joining from another computer

- *Fixed: "another version" when you were on the same one.* A world heard
  of from another computer on the network lost its version on the way
  over, so the Multiplayer list took every such world for another version
  and wouldn't let you join. That included a new world, or an older one
  just updated, with both of you on the same version. The version now
  comes across with the world. A world whose version isn't known is no
  longer turned away by your own list: the host's server checks when you
  join, and still turns you away if the versions really differ, saying
  which each of you has.
- *Older worlds* (migration 0.59.0): nothing to put right.

## Round 61: boss tiers and time crystals

- *Fixed: armour in hand that wouldn't go on.* Right-clicking a piece of
  armour in your hand while a shield was on your arm raised the shield as
  a guard instead of putting the armour on. Armour in hand is now put on
  first (a Kavorent Aegis replaces the shield you had).
- *Fixed: things dropped in lava lasted for ever.* A dropped item that
  lands in lava (or comes to rest on it) now burns up with a hiss. A
  fireproof piece survives, and so do obsidian, Kavorent cores, ember pods
  and cinder hearts.
- *Fixed: bosses knocked off their attacks.* A heavy blow, a stun or a
  freezing gem no longer stops a boss mid-attack (frost still slows it).
  Only a parry does.
- *Bosses are tougher.* Every boss has half as much health again.
- *Shields parry better.* With a shield on your arm the parry window is
  a little longer (0.07 seconds).
- *Kavorent chests.* A chest in a Kavorent spire now and then holds a piece
  of their arms or armour, more often deeper down.
- *The Crucible throws its walls.* When the Crucible's piston walls stand
  near it, it can strike one so that it slides across the hall at you,
  setting the floor burning behind it and knocking aside anyone in its
  way. The wall stops with a crash when it hits something.
- *Boss tiers.* Every boss has a tier from I to III. When a world is made
  every boss is at tier I. Above tier I, the boss bar shows the tier
  ("· Tier II"), and so does the dungeon's tooltip on the world map.
  - **Tier II**: 1.75 times the health, 1.2 times the damage and speed,
    a slightly shorter parry window, now and then one attack straight into
    the next, and one extra ability.
  - **Tier III**: 3 times the health, 1.5 times the damage and speed, a
    shorter parry window again, attacks chained together into combos, a
    fourth phase ("UNBOUND") at the last 15% of its health, and two extra
    abilities.

  The extra abilities belong to every boss, in its own colour and kind of
  harm (fire, frost, or a blow that throws you back):
  - **Time ripples**: rings spreading out from it, one after another,
    each with a gap to step into;
  - **Your past catches up**: the places you've just stood, marked one by
    one, burst in the order you stood in them.
- *Time crystals.* A defeated boss drops a time crystal of its tier. Hold
  it at the entrance of a dungeon whose boss is beaten and use it
  (right-click). The ground shivers, light runs back into the entrance,
  the fallen stones lift and fit together, a clock spins backwards over it
  all, and with a crack the dungeon stands as it was: open, its floors
  made afresh, its boss waiting again, one tier above the crystal's (tier
  III at most). Everything in a higher-tier dungeon is harder, and its
  chests are richer. A crystal can't be used while someone is down there,
  or while a dead player's pack still lies below (fetch it up first).
- *Older worlds* (migration 0.61.0): every dungeon starts at tier I.

## Round 62: the Workshop (mods)

Press **W** on the title screen to open the **Workshop**, where you make
mods. A mod is a bundle of things you've made: art, effects, rigs,
blocks, items, creatures, people, bosses, structures, towns, dungeons,
loot tables and stories. You can export a mod as a `.tmod` file to send to
a friend, import mods other people made, and put mods into any new world,
single-player or multiplayer.

The Workshop fills the screen. On the left is the **explorer**: everything
in the mod, by kind. In the middle is the tool you're working in. On the
right is the **inspector**: settings for whatever is chosen. Your work is
saved as you go.
- Switch tools with the tabs along the top, or Ctrl+1 to Ctrl+7.
- **Drag anything from the explorer onto any tool that can use it**: art
  onto a block, a structure onto a layout, a loot table onto a chest, a
  creature onto a story.
- **Right-click anything** for what else you can do with it. For art:
  make a block, an item or a creature from it, animate it, or rig it.
- Ctrl+K finds anything in the mod. Ctrl+Z / Ctrl+Y undo and redo, for
  each thing separately. Press ? for every shortcut.
- **Playtest (F5)** starts a world with your mod in it. Whatever you had
  open in the Workshop is right there: a structure is built in front of
  you, a dungeon takes you straight down to its first floor, a creature
  appears beside you, a story begins in the nearest town. Everything your
  mod adds is put in your pack. Press Esc, then W, to go back to exactly
  where you were in the Workshop.

The seven tools:
- **Overview**: the mod's name, picture, version, author and description;
  what's in it; quick starts; and a list of problems to fix (for example,
  something that points at art you deleted). Click a problem to go to it.
- **Pixel**: a pixel-art editor.
  - Any size up to 256×256, with presets for block textures, item icons,
    creatures and effects. You can start from a copy of one of the game's
    own items, blocks or creatures.
  - Tools: pencil (pixel-perfect lines), eraser, line, rectangle, ellipse,
    fill, colour picker, rectangle and lasso selection, magic wand, move,
    dither brush, shading along the palette, colour replace, and mirror
    drawing.
  - Layers with opacity and blend modes. Frames with their own timing,
    tags for named animations (such as "walk"), onion skin, and playback.
  - Palette presets (PICO-8, Endesga 32 and others), ramps, sorting and
    pruning. Outlines, flips, rotation and resizing.
  - Import a PNG as new art, as a layer, or as frames. Export a frame or
    a strip of frames, at 1×, 4× or 8×.
  - The preview shows your art as a block, in an inventory slot, or tiled.
- **VFX**: effects, previewed as the game plays them.
  - **Layers**: art (your pixel art), particles, rings (shockwaves) and
    glows, each placed on a timeline.
  - **Art layers** move by keyframes (position, size, turn, fade; click a
    track on the timeline to add one) and by simulated motion: bob, sway,
    spin, pulse, flicker, rise, orbit, shake, fade in and out, a springy
    pop, and after-images. One-click motion presets are included.
  - **Particles**: bursts and streams from a point, circle, ring, line or
    box. You set their life, speed, direction, spread, gravity, drag,
    wind, swirl and pull, how their size, colour and opacity change, and
    how they look (squares, soft blobs, sparks, stars, rings, or your
    art). They can bounce on the ground. 17 presets: fire, smoke, magic,
    frost, rain, explosion and more.
  - Drag a layer around in the preview to place it. A figure stands there
    for scale.
  - The whole effect can shake the screen, flash, and play a sound.
  - **Bake into pixel art** turns an effect into frames of new art for the
    Pixel tool.
  - Use an effect as a projectile's trail, a status effect's aura, a
    trigger in a structure, or play it from any graph. Players in a
    multiplayer world see it too.
- **Rig**: characters animated without drawing every frame.
  - **Cut** your art into parts by painting them (brush, eraser, fill,
    box), or press **Cut it up for me** and pick a body type: two legs,
    four legs, wings, blob, serpent, or rooted.
  - **Bones**: put each part on a bone, joint to joint. Drag joints to move
    them; click to add a bone. Make some bones **springy** (tails, ears,
    hair) so they sway as the body moves.
  - **Animate**: walk, idle, attack and flinch animations are made for you
    from what each bone is. Change them with waves (how far a joint swings,
    how often, and when), or drag a bone in the view to pose it at the
    current time (that adds a keyframe).
  - A creature made with a rig walks, stands, strikes and flinches in the
    game. A corner of the view shows it as the game will.
  - **Bake** any animation into frames of pixel art.
- **Builder**: structures, layouts, dungeons and loot tables.
  - **Structures** are built block by block and shown exactly as the game
    shows them (same angle, same textures). You work one layer at a time:
    layers above can be faded, hidden or shown. Turn the view to any of
    four sides. Build with any of the game's blocks (grouped, and
    searchable) or your own.
  - Tools: brush, eraser, line, rectangle, circle, fill; **walls** (drag a
    rectangle to get walls with corner posts, windows and a door); **room**
    (floor, walls, door, windows and a roof in one drag); **roof** (gable,
    hipped, flat or one slope, stepping up to a ridge as the game's towns
    do); pillar; stairs; pick a block; select (copy, cut, paste between
    structures, move, turn, mirror, fill, hollow, replace one block with
    another).
  - You can start from an empty plot, a cottage, a watchtower, a ruin, a
    market stall, a camp, a shrine, a dungeon entrance or a dungeon floor.
  - **Markers** say what happens there:
    - chests (filled from a loot table the first time they're opened);
    - **triggers** that go off when someone comes near (words on screen,
      a sound, an effect, creatures, an item, an event, or a story);
    - spawners (creatures that are there when someone comes, and can come
      back after they're killed);
    - people, a boss and its arena, signs;
    - a dungeon's way in, and the ways up and down between its floors.
  - Each structure has placement settings: in the wilds, near towns, far
    from towns or by the sea; how many per world; which island; which
    biomes.
  - **Layouts** put several structures together on one patch of ground,
    with paths painted between them: a hamlet, a camp, a graveyard.
  - **Dungeons**: a way in on the surface, then floors below, each one a
    structure you build. Set the master at the bottom, how hard it is,
    what it's dug out of, its story, and what people in town say about it.
    The dungeon editor shows them as a cut through the ground.
  - **Loot tables**: how many rolls, the weight and count range of each
    thing, and things a chest always has. A sample chest is rolled for you,
    and the odds of each item over a thousand chests are shown.
- **Story**: stories of your own, and changes to the game's stories.
  - A story is a graph of beats:
    - how it begins: now and then in a town, after one of the game's
      stories ends, when an event is sent, or only when something starts
      it;
    - who's in it: the person asking, and someone else (any grown-up, the
      mayor, the innkeeper, the priest, a smith, and so on);
    - news on the town's notice board;
    - tasks: bring things, carry something to someone, slay creatures, talk
      to someone, or go somewhere. Each has a reward and an optional time
      limit;
    - a conversation, with answers that pick what happens next;
    - waits, chance, checks ("if a player in it has...");
    - stored values, gifts, structures raised near the town, events sent
      and waited for, other stories started;
    - endings.
  - Your stories run on the game's own story system, so they work like
    the game's own stories: tasks on notice boards, townspeople who ask
    you, the "!" and "?" over them, entries in the journal and the quest
    log.
  - Six stories to start from: a plea for help, a beast at the door, a
    letter to carry, a quarrel, a follow-up to one of the game's stories,
    and a blank one.
  - **Changing the game's own stories**: pick any of them (85, by family,
    with what the game says of each). You see it as a map of its parts,
    the turns between them, and its endings. You can turn it off; make it
    rarer or more common; at any turn, send it another way some of the
    time (to another part, to an ending, or into one of your stories); or,
    when it reaches a part, show words, send an event, or start one of your
    stories.
- **Graph**: entities as visual code (blocks, consumables, weapons, tools,
  armour, materials, animals, hostile creatures, people, bosses, status
  effects, world events, recipes and projectiles), each from a template,
  wired to actions, attacks, conversations and logic. See the Workshop for
  the full list of nodes.

**Mods in worlds.**
- When you start a new world, single-player or multiplayer, you're asked
  which of your mods to put in it (you're only asked if you have any).
- A world keeps the exact version of each mod it was made with, so it
  always plays the same even after you change the mod. If you've changed
  a mod since, loading the world asks whether to use its own version or
  your newer one.
- A world whose mods you don't have can't be opened: it tells you which
  mods to import.

**Mods in multiplayer.**
- The join list shows which mods a hosted world uses.
- If you join a world with mods you don't have, you're asked to **Install
  mods & join**. The host sends them to you (no files to pass around), and
  they're kept in your Workshop library afterwards.
- Effects and projectiles from mods are shown to every player.

**Console.** With the console open (playtests have it), `mod` commands put
any part of the world's mods right where you are: `mod list`, `mod give`,
`mod spawn`, `mod place`, `mod story`, `mod event`, `mod effect`, and `mod
dungeon`.

**Updating.** Worlds from 0.61 load as they were, with no mods. Mods only
go into new worlds.

## Round 63: biomes, world maps and the character screen in the Workshop

**The Workshop looks different.** It has a darker blue colour scheme and a
more retro feel: square bevelled buttons, gold title bars and chunky
scrollbars. Headings, tabs, buttons and menus use the game's own pixel
font. Emoji are gone: every icon is now pixel art.

**Fixes in the Workshop.**
- **Sliders** work properly now.
  - Click the track to jump to that point. Drag the knob to move it from
    where it is. Hold Shift for fine steps.
  - A drag keeps going even if the panel redraws under it, and a whole
    drag is one undo step.
  - When a slider is selected, the arrow keys, Page Up/Down, Home and End
    move it, and so does the mouse wheel. Double-click to reset it.
- **The pixel editor's colours.** It only adds a colour to the palette
  (and to "Lately used") once you actually draw with it, not every shade
  you pass through while picking.
- **Menus and pop-ups always show on top**, including sub-menus and lists
  opened from inside a dialog. Escape closes the topmost one first.
- **The + menu for entities**: hovering a category (Items, Creatures,
  World, Logic) now opens the list of entities in it. The arrow keys work
  in every menu too.

**Three new tools.** Each has a Quick start on the Overview.

**Biome tool** (Ctrl+8): make new biomes, or change the game's own.
- **A new biome** starts from one of the game's. You set:
  - its ground, and patches of other blocks in it;
  - its hills, ponds or pools, its shores and the beds of its water;
  - its trees: the game's own, or **any structure you built in the
    Builder** (drag it in);
  - its plants and rocks, its weather and its music;
  - what comes out in it by day and by night: added to what the game
    would put there, or only what you choose;
  - which people build there.
- **Where it grows** in new worlds:
  - a warmth-and-wetness range you drag out on a chart (on the islands you
    choose);
  - or instead of one of the game's biomes, for a share of it;
  - or only where it's painted on a world map.
- **Change one of the game's biomes** (forest, desert, swamp and the rest).
  Every world made with the mod has it your way; take the mod out and it's
  the game's own again. "As the game has it" puts everything back.
- The preview shows a stretch of the biome as the game draws it, with its
  creatures about. You can turn it, zoom in, see it by night, see a wider
  stretch from above, and see its square on the world map.
- Playtesting a biome puts you in the middle of the nearest patch of it.

**World tool** (Ctrl+9): the shape of the world.
- **Land**: the game's landmasses can be moved, resized, renamed, and made
  rougher or smoother. You can add new ones: lived-in islands (with
  realms, towns, rivers and old places) or wild isles and continents.
- **Paint** land and sea onto the map (B and O): cut bays and channels,
  join islands up, or draw a new coast.
- **Biomes**:
  - choose which ones each landmass may have, and its climate (for
    example, cold in the north and hot in the south);
  - paint biomes exactly where you want them (U), your own or the game's.
- **Towns**: paint where towns may be founded, or where they mayn't (T).
- **Set things down**:
  - structures, layouts and dungeons from the Builder, at a spot (P);
  - people, at a spot or living in a realm's capital or towns (C);
  - realms, founded with your name, people, colour and values (R);
  - where new characters begin (S).
  You can also drag things straight onto the map from the explorer.
- The map is remade as you work, so you see the realms, towns and rivers
  a world would really get. The three islands are always there, Thessa
  first.
- A place set down can be made an **origin** on the character screen
  ("Begin here"): characters who choose it start beside it.
- Playtesting a world map starts you where characters begin.

**Character tool** (Ctrl+0): the screen where new characters are made.
- **The real character screen is in the middle, live.** Click about it,
  type a name and pick things, just as a player would. Its keys work once
  you click it (Esc lets go). "Begin" shows what that character would
  start with.
- **The tabs** are along the bottom:
  - drag them into a new order;
  - click the eye to hide one (the game's own too);
  - double-click to rename one;
  - add new tabs, and right-click to delete one (or set the game's back as
    it was).
- **A tab of your own** has rows of four kinds:
  - a choice of one;
  - several to tick (up to a number you set);
  - points to spend on a few things;
  - words to write in (a motto, a vow).
- **The game's tabs** can have rows taken away (any of the looks, origin,
  starting gear) and rows of yours added. You can hide any of the game's
  origins, starting gear or traits, and add **origins, starting gear and
  traits of your own**.
- **What choosing something gives**, set for each choice:
  - things (drag items in from the explorer) and coins;
  - stats, health and traits;
  - a lasting effect (for a while, or for good);
  - **a companion** who follows them, fights at their side, and comes back
    the next morning if it falls;
  - a story that begins;
  - looks;
  - where on the world map they begin;
  - values for your graphs.
- Each choice can have a picture, shown beside the character while it's
  chosen. Drag an item, creature, effect or story onto a row's choices to
  make a choice that gives it.
- **Graphs read what was chosen**: Variable now has a "player" setting,
  kept with the player's character. Each row's choice is there by the
  row's id, along with the values its choices set.
- Playtesting from the Character tool shows your character screen first.

**In the game.** Worlds made with these mods have their biomes, their map
and their character screen. Players joining a multiplayer world see the
world's character screen, and the host gives what they chose.

**Updating.** Worlds from 0.62 load as they were. Mods made in 0.62 keep
working unchanged.

## Round 64: creatures that do as they're told, and the node editors

**Fixes.**
- **The World tool no longer lags when you zoom in.** The map's symbols
  are drawn once and kept, and the screen is only redrawn once per frame
  however many things change.
- **Blocks don't go dark when you stand above-left or above-right of
  them.** Only blocks that actually cover your character fade now, by how
  much of you they cover.
- **The World tab at the top is no longer cut off.** When the window is
  too narrow for every tab's name, the tabs shrink to icons (the open
  one keeps its name), then tighten further.
- **Clicking buttons and options no longer jumps the panel back to the
  top.** The editors keep their scroll position when a panel redraws.
- **Effect previews**: screen shake, flash and sound now play in the VFX
  tool's preview, and a looping effect plays them again each time round
  (or only the first time, if you untick "each time round"). They work
  in the game too.
- **Node boxes change with their settings.** When a node's setting
  changes what it needs, the box on the canvas changes too, not just the
  panel on the right. For example, the story If shows only the fields for
  the question picked, a World event shows the event name only for a
  custom event, a ranged weapon shows Range and Ammo instead of Reach,
  and a boss with two phases has no "On phase 3". This is done for every
  node. A wire into a field the node isn't set to use is pointed out.
- **A weapon's "On swing" now fires** (it never did), and **"Every so
  often" now works for items** that are held or worn, as its help said.
- **A mod creature's timers no longer run slow while it walks.** "Every
  tick", "Every so often" and ability cooldowns used to count down only
  between its steps.
- The "magic" sound was silent; it plays now.

**Creatures that do as they're told.** A new **Behaviour** group of
nodes gives a creature orders. Each order replaces the last one, and when
it's done the creature goes back to its usual ways.
- **Walk to** a place (walking, running or creeping), then go on by
  "Arrived" or "Couldn't".
- **Follow** someone, **Run from** someone (then "Safe"), **Wander**
  about a place, **Patrol** between up to four places (round and round or
  there and back), **Keep its distance** (backing off, closing in,
  circling), **Stand still**, **Guard a place** (going for its foes,
  players, a kind of creature, or anyone not its own kind), and **Go
  after** someone (a player, a person or another creature).
- Most orders can be set to break off for a fight.
- **Leap** at someone or to a place, **Turn to face**, **Change temper**
  (calm, hostile, or back to its nature, for a while or for good),
  **Change pace**, **Set its home**, **Join someone** as their companion
  (or leave them), and **Back to its own ways**.
- New events: **Someone comes near** (and "Goes off" again), and
  **Health falls low**.
- New questions: **What it's doing**, **Its foe**, **Its home**, **Still
  alive?**, **Kind of**.

**More nodes.**
- **Flow**: Switch (one way of several, by a value), Every so many times,
  Compare and go.
- **Actions**: Change the weather, Set the time, Fill an area with a
  block.
- **Drop item** can now drop what someone has: from their main hand, off
  hand, an armour slot, or a slot of their pack (how many, or all).
- **Who & where / World**: Worn (in a slot), Weather, Under a roof?
- **Maths**: Keep between, Maths of (size, square root, sine...), Words
  (length, capitals, "has in it", as a number), Pick a word.
- **Templates**: weapons have "On shot", shields "On a blow blocked";
  World events can happen at an hour, when a player joins or is downed,
  or when it starts to rain.
- **Story**: Says aloud, Take (from a player in the story), Thought of
  (by the town, the giver or the other), Creatures come. Set a value can
  take away, roll a random number, or keep words. Wait for can wait for
  several kills, for a value to reach something, or for an hour of the
  day.

**The story If asks much more.** As well as the old questions, it can ask
whether a player in the story holds or wears something, is hurt, is near
the giver, the other, the town or a task, has a trait (the game's or
yours), came as an origin, or is liked by the giver; whether there are at
least so many players in it; whether it's day, or the hour is between two
hours; how many days since it began; the weather; whether the town is a
village, town or city, which island it's on, and whether it's at war; how
a story value, a world value or a player value compares; how two things
compare; a percentage chance; and whether another of your stories is
going. The Story tool warns about Ifs and beats that can't work as set,
and about `{values}` in the words that nothing sets.

**Values in words and fields.** Write `{name}` in any text to put a
variable's value there: the flow's own first, then the creature's or
block's, the world's, and the player's. Or say whose: `{world:gold}`,
`{player:class}`, `{self:count}`. Names can have dashes
(`{times-met}`). A number field takes a value too (`{world:gold}`), and
fields being compared take them on either side. Stories can use
`{world:name}` and `{player:name}` as well as their own values.

**Sound previews.** Every sound picker has a play button, and choosing a
sound plays it.

**Workshop music.** The Workshop has six quiet, ambient pieces of its own,
using new instruments (vibraphone, handpan, singing bowl, breathy pads,
felt piano). They change every few minutes, and the music dips while the
editor is playing a sound.

**Other improvements in the editors.**
- An entity with no template can be turned into one straight from the
  panel (it used to say to start again).
- A new story starts with its beginning node.
- When you drop a wire on empty space and pick a node, the wire goes into
  a field the new node actually shows.
- Several nodes can be lined up in a column or a row (right-click).
- The Graph tool explains what can go in a typed field.

**Updating.** Worlds from 0.63 load as they were. Mods made in 0.63 keep
working: an older story If set to "famous" keeps its number when it's
next opened.

## Round 65: towns, other worlds, and finding things out

**Fixes.**
- **"A game item" in the art editor** listed only blocks. The game's 156
  block-items came first in its list, and the list stopped at 120 entries.
  Now items are grouped by kind (weapons, tools, armour, food and potions,
  materials and gems, other things), with blocks last. This applies to
  every item picker in the Workshop, and "A game item" leaves blocks out.
- **NPC textures.** The Pixel tool has a **Person (NPC)** size (28×42, the
  height of the game's people, with three frames tagged "walk"). You can
  start one from **A game person** of any trade. In the game, art that
  size is drawn at its real size, feet on the ground, instead of being
  squeezed into a square. A person node's "Look (art)" is now on the node
  itself, and the colour fields disappear once it has art. Art made at
  this size has "Make a person (NPC) from it" in its right-click menu.
- **Biome ponds**: a biome's ponds and pools can be filled with **water,
  lava** (in beds of basalt), **ice** (frozen over, water under it) **or
  mud** (a bog). Rivers and lakes stay water.
- **"The story begins"** can have someone of **any trade** asking (or as
  the other): barkeep, baker, scholar, noble, tailor, carpenter,
  herbalist, fisher, miner, trapper, builder, beggar, miller,
  glassblower, pearl diver and more, as well as the old choices.
- **Text no longer cuts off.** Labels on nodes and in the side panel wrap
  onto a second line instead of ending in "...", and nodes can be a
  little wider.

**Towns for mods.** New **Towns** nodes:
- **Town**: the one someone (or a place) is in, the nearest of a kind, or
  one by name. A town can be used as a place too (its square).
- **About a town**: its name, kind, island, people, coffers, tax, mood,
  wood and stone, guards, realm and ruler, whether it's at war, whether
  you're wanted there, your standing, its laws, its last feast, its
  weather.
- **Change a town**: its coffers, tax, everyone's mood, wood and stone, a
  law on or off, its name, a feast day, your standing there, being
  wanted, a line in its records (shown on its notice board), a shop
  stocked with something.
- **Someone moves in**: a new townsperson (in a trade, if the town has
  work for one), with a home and a daily routine.
- **For each of its people** (of a trade).
- **About a townsperson** and **Change a townsperson**: their name,
  trade, age, mood, coins, what they think of you, traits, home and work,
  family; give them a new trade (with its tools and clothes), coins, a
  better or worse mood or opinion of you, traits, a new name.

**Other worlds.** A mod with more than one world map can send people
between them with **Cross to another world**. Each other map is a world
of its own, made the first time anyone goes there and kept after; the
same node takes you back to the world it began as. The player goes with
everything they are and carry, and whoever's at their heel goes with
them. A creature sent alone goes on ahead and is there when someone next
arrives. **Which world** tells a graph which map it's on. (Not while
others are playing in the world.)

**Nearest, upgraded.** It can find the nearest player, foe, creature (or
creature of a kind), person of a trade, block of a kind, item lying on the
ground, one of your structures, or town. It gives where it is, how far,
and whether there was one, and can skip itself or anything out of sight.

**Target, upgraded.** It was just "who it's about". Now it can also give
its foe, who last hurt it, who it last hurt, who it's following, its owner
(for a companion), the nearest player, a player looking straight at it,
or the strongest, weakest or a random foe nearby. It gives where they
are, how far, and how hurt.

**Find out.** A new group of nodes for getting information:
- **About someone**: name, kind, place, health, speed, damage, which way
  it faces and the place ahead, the block under it, its biome and town,
  whether it's moving, hostile, a player, a person, a boss, flying, in
  water, burning; its foe, home, what it's doing, what it holds, its
  conditions, a master's tier.
- **About a player**: coins, health, stamina, what they hold, armour, how
  much they carry and how much room is left, traits, where they came
  from, fame, whether they're riding, asleep, down a dungeon, wanted
  here.
- **About an item** and **About a block**.
- **Its abilities**: how many, how many ready, the name of one ready now,
  seconds until a named one is ready, and whether it's winding one up.
- **Direction** (compass word, angle, steps east and south), **In a
  pack** (what's in a slot, where an item is), **One of your
  structures** (where the nearest is, how many, whether someone's
  there), **Someone at random**.

**Updating.** Worlds from 0.64 load as they were. Mods made in 0.64 keep
working.

## Round 66: music, sounds, rules and gear in the Workshop

**The mod's home page** is simpler. There are no quick starts. Its name,
author, version, colour, picture, tags and description are edited right
on the page, so the right side panel folds away while you're there.
**In this mod** is a bar of square segments, one colour for each kind of
thing (art, effects, songs, sounds, entities...), sized by how many there
are; hovering over a segment names the kind, and clicking it opens that
kind in the explorer.

**Side panels fold away.** Each side panel has a button at its edge to
fold it away and bring it back (the Rules tab and the home page have no
right panel at all).

**Four new tabs** (Ctrl+Shift+1 to 4):
- **Music**: songs sketched in patterns, the way the old trackers did it.
  The top shows the song: a row for each channel (an instrument, or
  drums), a square for each bar holding the pattern it plays there.
  Below is the pattern under the cursor: a piano roll (or a row for each
  drum), with the song's key and scale shown. Channels play the game's
  own instruments or one of the mod's sounds; each has its volume,
  left/right, echo and mute/solo. A song has a tempo, beats a bar, steps
  a beat, swing, a room (hall, cave, cathedral) and where it loops back
  to. Patterns can be copied, moved up or down a half-step or an octave,
  given a beat to start from (drums) or a melody made up in the key.
  Bring in a song file (.tsong) or a MIDI file; save a song as either, or
  as a .wav; or turn it into one of the mod's sounds. It can also be set
  as a biome's music from here.
- **Sound**: a sound's waveform to work on. Bring one in (.wav, .mp3,
  .ogg and anything else the browser can read), record one, or start from
  one of the game's own sounds. Choose a stretch with the mouse to cut,
  copy, paste, delete or keep only it. Effects: volume, make it as loud as
  it can be, fade in or out, backwards, speed (like a tape), speed keeping
  the pitch, pitch keeping the length, echo, room, muffle, thin out,
  telephone, distortion, bit crush, tremolo, vibrato, chorus, trim the
  quiet ends; each can be heard before it's applied. Mix other sounds in
  over it (the mod's, a file, the game's, a tone, a song of the mod's).
  It has its own undo, a quality to keep it at (11 to 32 kHz) and is kept
  small in the mod (up to three minutes); it downloads as a .wav.
- **Gear**: how a piece of armour, a weapon or a tool (the mod's, or one
  of the game's) looks on someone. Worn: one of the game's looks under it,
  tinted, and art of its own laid over the person (front, side and back).
  Held: art of its own in the hand, gripped where you click, as big and
  as slanted as you set it. It's shown on a person of your choosing,
  turned any way, standing, walking or swinging. Starred, set and tuned
  pieces made from it look the same.
- **Rules**: the game's own rules for every world the mod is turned on in
  (single player and multiplayer): how fast blocks break, what they drop,
  how fast crops grow, the hearts a player starts with, health coming
  back on its own, walking speed, stamina, the damage players deal and
  take, how much falling hurts, creatures' health and damage, how many
  creatures roam, how long a day is, what shops charge and pay. Below
  that, any item (damage, armour, block, swing time, work speed, reach,
  range, healing, stack size, worth, name), block (hardness, light, name)
  or creature (health, damage, speed, how far off it sees you, name),
  the game's or the mod's, can have its numbers changed. With several
  mods, their percentages multiply. Everything goes back as it was when
  the world is left.

**Sounds and music in nodes.** **Play sound** can play one of the mod's
sounds (they're listed first), louder or softer, higher or lower; so can
effects and triggers. **Play music** puts on one of the mod's songs, one
of its sounds round and round, or one of the game's themes, for a player
or everyone, for a while or until **Stop the music**.

**A biome's music.** In the Biome tab, a biome (new, or a change to one of
the game's) can play one of the game's themes, one of the mod's songs, or
one of its sounds looped, by day, and something else at night. Each can
be heard from there.

**Items made special by nodes.** The **Item** node can be **made
special**: stars (and modifiers with them, the ones that suit the item),
a stone or fitting set in it, its numbers changed (damage, armour,
block, swing speed, work speed, reach, range, healing, worth, strength,
agility, endurance, charisma) and a name of its own. Such an item is a
piece of its own and goes anywhere an item goes. **Change an item**
does the same to what someone holds, wears or carries, in place (or
takes the stone out, or adds or removes stars). **About an item** also
gives its modifiers, the stone set in it, the plain piece it was made
from, its key, its reach, swings a second and the stats it gives.

**More nodes** for changing the world:
- **Terrain & blocks**: Replace blocks (in a box or a ball), Ball of
  blocks (solid or a shell), Dig (a ball, a box or a tunnel; with drops
  or without), Raise or lower the ground, Line of blocks (a wall, a road,
  a bridge), Copy blocks, Grow a tree (any of the game's kinds), Plant a
  crop (as far grown as you say), Pour (water or lava), Open or shut (a
  door or a town's gate).
- **Containers & decoration**: Put in, Take from and Empty a container,
  Fill from a loot table, What's in a container, Set an item down, Take
  up what's set down, Scatter decorations (candles, cobwebs, rubble,
  flowers...), Clear decorations.
- **Find out**: The ground at (where to stand, how high, what it's made
  of), Count blocks; and About a block now says whether a door is open,
  which way it faces, how grown a crop is, whether it's a container, how
  many items are in it, and what's set down there.

**Updating.** Worlds from 0.65 load as they were. Mods made in 0.65 keep
working, and their hashes don't change (a mod with no sounds, songs,
gear looks or rules is the same mod it was).

## Round 67: fixes in the Workshop, and a world's mods from the pause menu

**Fixes.**
- **The Workshop button** on the title screen opens the Workshop's page of
  mods, not the last mod you had open. (Coming back from a playtest still
  takes you back to the mod you were trying out.)
- **A gear look took two clicks to open** when you came back to the Gear
  tab with that look still chosen: the tab came up blank. The Gear, Music
  and Sound tabs now draw what was open as soon as you come back to them.
- **Side panels widen to fit their controls.** A panel too narrow for its
  buttons, fields or switches grows until they fit (up to almost half
  the screen), and goes back to the width you set when they're gone.
  The panels' fold tabs no longer show on the page of mods, where there
  are no panels.
- **Rig tool:**
  - The animation sometimes played two or three times too fast: every
    time the rig was redrawn, another copy of its playback loop started.
    Now there's only ever one.
  - The pixel marked under the mouse could be off by a few pixels after
    the view changed size (the timeline appearing when you switch to
    Animate, a panel widening). The view now fits itself again whenever
    its size changes.
  - The view can be dragged about: with the middle or right mouse
    button, or holding Space, in any mode; and when animating, by
    dragging anywhere that isn't a bone.
  - The game's view of it (bottom right) can be hidden and shown with
    the eye button below it, and remembers which.
- **Custom mod pictures** now show in the Workshop's page of mods and in
  "Mods for this world". A small copy of each mod's picture is kept with
  the list of mods; mods saved before this get theirs the first time the
  list is shown.

**Animation length.** An animation's **Lasts** can be up to 20 seconds
(it was 6). New buttons stretch all of it at once, keyframes included:
**Slower**, **Faster**, **Twice as long**, **Half as long**. The play speed
can also be set to 2×. In the game, a rigged creature now walks and stands
at the pace its walk and idle last (they used to always take about 0.6
and 1.7 seconds whatever they were set to); the Rig tool's view of it
plays the same way.

**A world's mods from the pause menu.** **Mods** (M) on the pause menu
lists the mods in the world, with their pictures, who made them and how
much is in them, and the rest of your library below. Click a mod (or
Space) to change what becomes of it: one of the world's can be **taken
out**, or **updated** to the newer version in your library (when you have
one); one of your library's can be **added**. **Apply** saves the world
(to its slot, or one you choose) and loads it again with its mods as you
left them. Blocks of a mod taken out are left as gaps. Only whoever hosts
a world can change its mods, and not while others are in it.

**Updating.** Worlds from 0.66 load as they were.

## Round 68: the far lands, great ships, and stories that can do anything

**Each land's shape, by the seed.** In a new world, every landmass is
shaped by the world's seed: bigger or smaller than the old charts have
it, long and drawn out, broken into pieces, split by a strait (with
bridges across: plank, stone or a causeway, as wide and as long as the
strait needs), bitten by a bay, a crescent, or all bays and capes. The
world map says which. (A mod's own world map is left as it's drawn.)

**The far lands lived in.** Out past the storm, the two great continents
and the five far isles have peoples of their own now, each with its
names, dress, dishes, gods, customs, history, way of building, and the
great thing on its square:
- **Velmarch**: the **Velari**, an old empire of marble roads, red-tiled
  roofs, laurels and legions (a triumphal column on every square); and
  the **Rimeborn** of the frozen north, reindeer herders in turf-roofed
  longhouses who keep a fire of ice (the frost hearth).
- **Ostria**: the **Jade Court**, of lacquered halls, green tiles,
  lanterns and bells (the bell pagoda); and the **Keshari** of the red
  canyons, building in red adobe up the cliffs (the sun wheel).
- **Corrow**: the **Bonewrights**, whalers building with the ribs of the
  great whales (the jaw arch). **Saltmere**: the **Saltfolk**, raking
  the salt flats and building white domes (the salt obelisk).
  **Hollowmark**: the **Hollowfolk**, in burrows round great sinkholes
  under lantern trees. **The Wyrd Isle**: the **Wyrdfolk**, rune-carvers
  in stone round houses within their stone rings. **The Grey Skerries**:
  the **Skerrymen**, fishing the cold seas and keeping their beacons lit.

Their realms have villages, towns and cities, and the great continents
have **empires**: at most three in a world (two on Velmarch, one on
Ostria), each the capital of the realm it's born with, the greatest
place in the world (with a palace), always well off and well stocked. The far lands are cut off by the storm while the wall stands
(the Dagoni Islands start sailing to them once it falls), and there are
no Kavorent spires out there: so they pay far more for a **Kavorent
core** (over twice what the islands do).

**Their own ground, beasts and music.** Nine new kinds of ground: the
Olive Hills and Rimewood (Velmarch), the Bamboo Grove and Red Mesa
(Ostria), the Bone Strand (Corrow), the Salt Flats (Saltmere), the
Lantern Hollows (Hollowmark), the Rune Heath (Wyrd) and the Sea Cliffs
(the Skerries), each with its own trees and plants, and seventeen new
creatures between them (white bulls, reindeer, cranes, tigers,
rattlesnakes, flamingos, brine scorpions, puffins, frost wolves,
lantern moths...). Every land has its own music, with instruments of its
own (lyre and brass for Velmarch, erhu and koto for Ostria, pipes and
bodhran for Corrow, bouzouki for Saltmere, ocarina for Hollowmark, chant
and bells for the Wyrd Isle, reels for the Skerries), in its towns, on its
ground and in its fights.

**Their old places.** Each land has a kind of dungeon no other has, with
rooms, perils, air and music of its own: the **Imperial Catacombs**
(Velmarch), the **Terracotta Vaults** (Ostria), the **Leviathan's Gut**
(Corrow), the **Salt Cathedrals** (Saltmere), the **Deep Warrens**
(Hollowmark), the **Hollow Hills** (Wyrd) and the **Drowned Brochs**
(the Skerries); and the usual kinds, built in each land's own stone. Every
kind of dungeon in every land has **two masters** of its own (seventy in
all, each painted), and eight new creatures live down there. Gear found
in a land can have that land's **own modifier**, found nowhere else:
Legion-forged (Velmarch), Jade-set (Ostria), Whaler's (Corrow),
Brine-cured (Saltmere), Lantern-lit (Hollowmark), Rune-cut (Wyrd),
Storm-touched (the Skerries).

**Their learning.** Each far people has its own tech tree: the common
steps it never learns dropped, others moved, and steps of its own. The
four peoples of the great continents have 15 to 20 steps of their own
each (the Census, Imperial Roads, the Forum, the Legion, the Testudo...
for the Velari), the widest trees in the game.

**Great ships.** Four ships built of blocks, drawn turning freely in any
direction: the **sloop** (fast and handy), the **brigantine**, the
**galleon** (three decks, a high poop and forecastle, a hold full of
cargo) and the **frigate** (the fastest, with a gun deck below the main
deck); up to six times as fast as a raft, as well as she's sailed.
- **Getting one**: a shipwright (a carpenter by the sea) sells deeds
  (a sloop always; a brigantine, galleon or frigate as the town's
  learning allows), or make a sloop kit at a workbench. Use the deed or
  kit by the water and she's launched, with a crew. **Sailor's
  articles** sign on another hand.
- **Aboard**: **F** beside her climbs aboard. Walk her decks, and down
  the hatches into her hold (her inside is its own place, a deck or two
  below, that moves with her: it shakes when she's struck, water comes
  in where her hull's broken, and what's broken inside is broken outside
  too, and the other way about). **F** at the wheel takes it.
- **At the wheel**: A/D turn her, W/S set or take in sail (S with no sail
  backs her off), Z/X or the mouse wheel trim the sheets, R lets go or
  weighs the anchor. Her yards and sails swing with the trim; the wind
  (shown on the compass) and how well she's trimmed decide her speed:
  the gauge says when she's drawing well, luffing, aback or in irons.
- **Her guns**: **F** at a gun takes it: aim with the mouse, W/S or the
  wheel raise and lower her, click to fire (cannonballs, made at an
  anvil, or her own shot). At the wheel, a click fires the broadside on
  the side you point to (as many guns as she has hands for). Below, the
  gun deck's guns fire through their ports.
- **Damage**: shot breaks her blocks (hull, rails, masts, sails); her
  health is what's left of her. Holes below the waterline let the sea
  in; work the **pump** below (her crew do too), or she settles and
  founders. Mend her by putting planks back where blocks are gone, on
  deck or below; her carpenter mends slowly from her stores.
- **Her crew** walk her decks and go below, take the wheel, haul on the
  sheets, man the guns in a fight and the pumps when she's holed, and
  turn on anyone who strikes one of them. Hammocks below are beds.
- **Together**: ships, their damage, their crews and who's aboard are
  the same for everyone in a world.

Towns' trade ships are great ships now (a sloop for a village, a
brigantine for a town, a galleon for a city or an empire's capital),
built from the keel up beside the new pier, their merchants walking
aboard before they sail.

**The realms' fleets.** A realm that has learned to cross the sea sends
ships between the lands: merchantmen (their trade felt where they put
in), settlers, men-of-war to an enemy's coast, cargo hulks. They sail
round the storm while the wall stands (the Dagoni Islands' peoples only
once it's down), shown on the world map (⛵); near you, they're real
ships with their crews, to be watched, met, or fought.

**Stories with everything in them.** The Story tool's graphs can now
have **any node the entity graphs have** (actions, flow, values, maths,
terrain, containers, behaviour, towns...): they run with the story's
people and places (self is the giver, target the other, player a player
in it, here its town), and its values are theirs ({name}, Set variable
"local"). And forty-one new beats of its own, in groups:
- **Ways**: Which way (by a value), Round again, The first time, In
  turn (or shuffled), A mark / Go to a mark, **Wait till** (anything an
  If can ask, with a time to give up), Whichever comes first (an event,
  a kill, someone coming near, time running out), **Meanwhile** (the
  story goes two ways at once), A new chapter (its title changed, across
  the screen), End another story, Into the journal.
- **People**: Someone else comes into it (a third and a fourth, {third}
  and {fourth}), Someone goes (and stays), **Bring someone along** (they
  follow you, till they're brought somewhere, or lost), Someone turns
  (on the players, away, to follow, back to their day), Something
  befalls someone, Change someone, Find out, **A word, with conditions**
  (five answers, each able to ask for an item, coins or a value), Two of
  them talk.
- **Towns and realms**: The town changes (coffers, taxes, laws, a feast,
  a new name...), Realms (war, peace, warmer, colder), The story moves
  (to another town), Someone arrives, A dungeon (marked, the story's
  place), The weather turns, A mark on the map.
- **Players**: Coins, Befalls the players, The players are taken (with
  a blackout of words), Spoken of, A moment (shake, flash, sound, music,
  sparks, an effect), Words across the screen.
- **The sea**: A ship comes (friendly, passing, or after the players),
  The story's ship (to the town, to the players, turns on them, given to
  a player, founders...), Ships are sent (a realm's fleet).
- **Values**: Work it out, Keep a value (the world's or each player's),
  Who's in it and A story value (for any node to wire from).

The If (and Wait till) asks seventeen new things: whether the third or
fourth is alive, someone's following a player, a player's at sea or
aboard the story's ship, the ship's sunk or near the town, a player's in
a dungeon, the wall's down, the town's realm is at war with a player's,
coins, the town's coffers and mood, an event's been sent... Stories can
begin in a town on any of the far lands, past the storm, or in an
empire's capital. The story editor shows every node's inputs, and checks
the new beats (a mark that isn't there, a third nobody brings in).

**Fixes.** Says aloud didn't say anything (it looked for the giver's
record, not the one walking about).

**Updating.** Worlds from 0.67 keep their lands as they were made (their
towns were laid on them), and the far lands as they were. Ships and
fleets are in them from now on. A new world has the lands shaped by its
seed and the far lands lived in.

## Round 69: living aboard a ship

**Ships come in bottles.** Every ship item is a ship in a bottle, named
for her kind: a **Sloop in a Bottle** (750 coins), a **Brigantine in a
Bottle** (1,800), a **Galleon in a Bottle** (3,500), a **Frigate in a
Bottle** (5,000), the same price at every shipwright. Uncorked by open
water, she comes out with **no crew**: sign sailors on aboard her with
Sailor's Articles (or sail her alone). Holding one shows her **ghost** on
the water where she'd go (where you point, within 34 paces, else the
nearest open water), pale blue, or **red** where she'd be on land, rock
or another ship (the spots marked); **R** turns her. She's launched
where the ghost is, and not at all where it's red.

A **Ship Bottle** (a shipwright sells them; 6 glass, 2 planks and a
string at a workbench) puts a ship of yours back into a bottle: used
beside her or aboard her (you're set ashore, or in the sea), she shrinks
into it with her crew, whoever came aboard with you, her stores and her
damage, and comes out again just as she was. (The bottle's item shows
her name; what's in it is kept with the world.) The masters of sunken
places (a drowned crypt, a tide grotto, a drowned broch, a leviathan's
gut, a sea cave) sometimes drop a ship in a bottle.

**Getting about her.**
- Stepping **toward a hatch or a cabin door** takes you in, whichever
  way she's lying on the screen (beside its head, the way in is enough;
  no exact diagonal needed). Hatches, doors, her **wheel**, her deck
  **guns** and the capstan can be **clicked**: you're walked there and
  it's used (the wheel's spokes count, and a little round them).
- Every corner of her decks can be got back from: the galleon's castle
  stairs no longer drop you into a railed pocket at her stern, and a
  rail that boxed a corner in is opened. If you ever do end up
  somewhere with no way back (pressing on and getting nowhere), you
  clamber out over the rail.
- On her deck, whoever's beside you is beside you: **attacking** and
  **talking** (right-click) to people aboard work as anywhere.
- **Your crew take orders**: talk to a hand of yours to send them to the
  guns (they stand by them, and fire as she bears in a fight), below to
  the pump (they stay there), to carry on, or to pay them off (ashore
  they go). Your crew and any ship's hands go below and come up again.
- **Companions** (a hired escort, a friend travelling with you) come
  aboard after you, follow you about her deck, go down the hatch after
  you and come up again, and ashore when you do.
- **Mending from outside**: with planks in hand, click (or right-click)
  a hole in her side from the water or a pier; holding the button with
  planks never knocks a plank out.
- **Rafts**: a raft runs into a ship as into a bank. Your own: you make
  the raft fast and climb aboard her, the raft back in your pack.
- **Below decks the view turns with her**: the camera's quarter turns
  follow her heading, so her bow points the way it does on deck; back
  up, the view's what it was (Q and E still turn it below).
- **A blueprint table** in her captain's cabin (the galleon's) or aft in
  her hold (the others): rename her, and change her flag's colour, the
  mark on her mainsail (stripe, cross, disc, saltire, quarter, chevron)
  and her paint. Only her owner may.

**At the wheel** the view draws back to take in the whole of her and some
sea round her, centred on her middle (the gauges stay where they are);
let go of the wheel and it comes in again.

**Sailing.** She always makes way: with the sails set she keeps steerage
way on any heading, the sheets trim themselves when you aren't trimming
them (a crew trims better), and headed dead into the wind she falls off
it rather than stopping dead.

**Feedback.** Planks split and splinter as they're knocked out (chips
of what they're made of, dust, the sea spouting in at a hole low down),
cracks spread across a plank as you work at it, mending throws sawdust,
and she has her own sounds: planks breaking and being hammered home, shot
striking, her timbers creaking, her sails flapping, the sea rushing in,
the anchor chain, her bell.

**Fixes.** Some lands' ground (bamboo groves, red mesas, salt flats) and
some far lands' old places showed on the map as "?": they have their own
marks now. A ship launched by a player no longer comes with hands nobody
hired. Pointing at one of a ship's hands (or talking to one) could freeze
the game (their name is their first and last, and the box round it came
out as nothing at all); a box with nothing to say no longer stops
anything. Clicking the wheel with her crew in the way: you're walked
round them (or take it from beside it), not stopped.

**Updating.** Worlds from 0.68 keep their ships, their damage and their
stores; ships of yours that already had crews keep them. The ships'
plans are redrawn (the trapping corners opened, a blueprint table put
in), and bottled ships are kept with the world from now on.

## Round 70: fuller cities, walled bridges

**Imperial cities** (in worlds made from now) are built up: many more
houses and shops along their streets, an academy (or a college where an
empire has one), stables, and their own landmarks, each laid out on a lot
of its own by a road:
- an **arena**: an oval of two-high walls of the city's stone, its gates
  north and south, sand inside, banners, lamps, dummies and a rack, and
  people watching from its step;
- a **park**: a hedge round grass and gravel walks, a fountain, flowers,
  saplings and benches people sit and read on;
- a **training yard**: fenced gravel, dummies people practise at, weapon
  racks and archery butts;
- **beast pens**: two fenced pens, stocked with the city's livestock,
  which stay in them;
- a **market square**: flagstones, stalls under awnings, crates and
  barrels, where people come to trade;
- a **monument**: a statue on a plinth, columns with lanterns, a banner.
A world already made keeps its cities as they are.

**Bridges** have thin **walls** for parapets now, of the bridge's stone,
joining up along it as fences do (a slanted bridge's too, its corners
filled so the wall runs unbroken and the deck's no narrower); plank
bridges keep their rail. Their **lanterns are lit** from the start. The
walls come in thirteen stones (cobblestone, stone brick, mossy brick,
marble, basalt, basalt brick, lacquered planks, whalebone, blue tile,
salt brick, drystone, travertine, cob) for building with too.

**Dungeon chests** can hold a **dish** cooked from what that kind of
place keeps (a barrow's meat, mushrooms and herbs; a grotto's fish, crab
and kelp; a forge's ember pods; the far lands' own foods in theirs),
cooked any way and well or badly, and now and then the **recipe** for
one. Never in a Kavorent vault.

**Fixes.**
- A stall of a second or so, over and over, near a town with a ship:
  finding the town's ship somewhere to lie made the world out to a long
  way round. It looks only nearby, in what's already made.
- A task you take up by something you did, not by being asked (a beast
  you caught, a find), says so ("In your journal now: ...", and whose it
  is); the journal says "For" whoever it's for, rather than who asked.

## Round 71: the masters forged anew, and the ancient places

**Every master of the old places is painted anew**, one by one (all 120
of them): each its own picture, 64 pixels square (128 for the
Kavorent's and the evolved masters), lit and shaded as a pixel artist
would paint it, every stuff as what it is (fur, feather, plate, chitin,
bone, cloth, molten crust, glass). What moves on it of itself is cut
free and moved as it fights: the arm that swings the weapon, the head,
the jaw, wings, tails, tentacles, capes, chains, orbiting shards, legs
that plant each foot where it falls. Every attack has its animation
(a blow wound back and snapped through, a slam, a breath, a beam, a
working, a summoning, a throw, a charge, a blink), and so do its idle,
its phases (it rears and roars, its light strobing, rings running out
from it) and its fall (it staggers, reels and comes apart into light).
Fire, embers, smoke, sparks, glows and drips come off those that have
them.

**Four ancient places** stand deep in the great continents, two on each:
on Velmarch the **Athanor** (a furnace-vault of gilded marble and glass)
and the **Hall of the Last Champion** (a hero's barrow); on Ostria the
**Sundered Reach** (black glass split open on the void) and the **Gullet
of the World** (earth and mud and bone, and something breathing). They
are marked in red on your map once you've heard of them. Each is laid
out its own way, in its own stone, its own beasts, and with rooms that
do things to you:
- the Athanor: **transmutation circles** that flare, the ring and then
  what's inside it, fire then frost then acid; **stills** breathing
  poison by turns; **quicksilver** that drags at your legs; crucibles
  with fire let into the floor; vats things get out of;
- the Champion's hall: **trial-halls** that bar their doors behind you
  and send the dead at you in three waves (beat them and the bars go
  up); **statues** that bring their swords down across their aisles;
  rows of **pendulum blades**; armouries whose armour gets up;
- the Sundered Reach: **rifts** in pairs that take you through, one to
  the other; **void spikes** up out of the cracks in the floor; **echo
  halls** where your own steps come back for you; **wells** that drag
  you in;
- the Gullet: pools of **acid**; clutches of **eggs** that hatch as you
  pass; halls that **quake** and fall in; tunnels.
And each its own peril now and then wherever you are (a flask of the
great work bursting over you, a volley of ghost-arrows down your row, a
slice of the void across the hall, the whole gut heaving).

**The evolved masters** wait at the bottom of them: twice the size of any
other, four phases each (five for the Alinelidan), a dozen ways to kill
you and more coming out with each phase, and the first time each should
die it **rises again** instead (everyone down there sees it): healed,
burning with its own light, quicker, with a last work it held back. The
second time it dies. Their **music** is the darkest there is, climbing
with every phase and again when they rise.
- **The Divine Alchemist**: a vortex of an eye in a cage of gilded rings,
  and twelve arms, one of each element (fire, frost, acid, lightning,
  earth, water, wind, light, shadow, quicksilver, salt, aether): four
  out at first, then six, nine, all twelve. Its arms lash, slam down in
  turn, grab you (strike the hand and it lets go) to swing you about or
  throw you into a wall, take hold of the far side of the hall and haul
  the eye across, and work in pairs: steam (fire and frost), a magma
  rift (earth and fire), a flood and the storm into it (water and
  lightning), a gale of acid with a gap in it (acid and wind), the floor
  in dark squares and light (shadow and light), a cage of salt over a
  pool of quicksilver with aether poured in (salt and quicksilver), a
  lattice of beams (aether and light). Its eye gazes (a beam), draws
  everything in and bursts; it calls up homunculi; worn, it wraps itself
  in its arms. **Strike its hands** to hurt it a little and, struck
  enough, cut the arm off (a burst of its element, and it reels; they
  grow back at its next phase). Risen: its Magnum Opus, the floor made
  over ring by ring from the walls in.
- **The Rift Crawler**: four long legs, a stalk of a neck, a head crowned
  with eyes and two bladed arms out of it. It cuts **rifts** you can use
  as well as it, steps through its own to come at you, **takes you with
  an arm and throws you through a rift into the wall** on the far side,
  strikes in combinations, lunges, scissors its arms, drives void spikes
  along the floor and in rings, looses **balls of the void** that bounce
  off the walls and slow you, blinks behind you, opens rifts all over
  its hall, fractures time where you stand. It **rewinds** itself to
  where and how whole it was three seconds ago; hurt it hard as it
  gathers itself and the thread snaps. Risen: the Unmaking, the hall
  torn open at its corners and the void through all of it but beside
  them.
- **The Hero**: the greatest of them, twice a man's height in battered
  plate, cursed: every five to eight seconds part of him changes (a
  mouth in his chest, a claw, a blade of bone, a tentacle for an arm, a
  mass of tentacles for legs, stalked eyes, dragon's wings), one part at
  a time at first and more as he's worn, all of him once risen. What he
  can do is what he is just now: his sword in combinations, his shield
  driven into you, a hero's leap, his war-cry (his companions' shades);
  the mouth draws you in and bites, or spews; the claw rends and rakes;
  the blade whirls and impales; the tentacle drags you in; the tentacle
  legs hold you; the eyes burn in lines and loose a swarm; the wings
  buffet, dive and breathe fire. **The first time he would kill one of
  you, he can't**: everyone down there sees him fight the curse a breath,
  and you roll clear. Never again.
- **The Alinelidan**: the World-Worm, its maw splitting four ways, its
  tentacles writhing out, ring after ring of its body following it over
  the floor. It **learns**: whatever you hurt it with most in one stage,
  it barely feels in the next (change your arms). It bites, calls up its
  leeches, screams (the hall shakes, toxic bombs rain), dashes three
  times through where you stand, spits toxin, whips its body round,
  **burrows** and comes up under you (leaving pits of acid that shrink
  the hall, till they fill in with dirt), throws its **coils round you**
  and spits toxin that bounces about inside them (hurt it enough and it
  lets go), lashes you in with its tentacles, rains acid. It
  **infests** you: a choking cough, then one straight shot; caught, a
  worm in you (it bites, your wounds close slower, your armour's softer,
  more of them worse, till they work their way out). Risen: the
  World-Swallow, the floor heaving in waves and the maw coming up under
  you.

## Round 72: grand gates, and what the evolved masters leave

**The ways into the ancient places are made over**, each four times the
size it was, and the camera draws back as you come up to them:
- the **Athanor**: a precinct of marble thirty paces across, its floor in
  rings of blue glaze and gold; a drum of columns with lamps of glass,
  a dome of glass ribbed with copper over it, the great alembic's neck
  up out of its crown and its bulb hung burning over the doors of beaten
  gold (gold dust rising, the sign of the great work turning in the air
  before the doors), four towers at the corners, braziers down the
  avenue;
- the **Hall of the Last Champion**: a barrow as big as a hill, a
  colossus of him on its summit (shafts of light on it, his eyes lit),
  his companions' banners round it, its face a wall of mossed stone with
  his door in it, statues and triumphal columns before it, a ring of
  standing stones and broken swords, flowers the folk still leave;
- the **Sundered Reach**: no building at all, only the ground torn open:
  a rift thirty paces long across it, jagged, narrow at its ends and
  widest in the middle where it opens on a basin (the way down at the
  bottom of it), its floor fallen away to nothing (stars turning in the
  dark), its lips seamed with white fire crawling along them, the ground
  burnt black for paces round it and cracked, the cracks lit from below
  and pulsing, lightning across it now and then; and a vortex over the
  way down. (Two new blocks: the void's floor, and sundered earth.)
- the **Gullet of the World**: a crater like a mouth, sunk in terraces
  of bone-sand, mud and black peat to a throat ringed with teeth, a jaw
  of bone over its mouth (a green light beating in it like a heart), a
  ribcage of what it ate either side of the way down, skulls, flies, and
  the ground heaving as it breathes.
Each has its own sounds outside (the Athanor's hum and chime, the
Champion's march and whispers, the Reach's void, the Gullet's heartbeat
through the ground), its own music as you come near, and all of it dims
once the master's beaten.

**The evolved masters painted better**, after good pixel art: a cold rim
of light down their edges, plate with its streak of light and its dark
crease, dents, rust and moss on the Hero (and horns of gold on his helm,
a bigger helm and pauldrons in lames, tassets, a broader sword, his
shield rimmed and bossed, his cloak in folds and tatters); the Rift
Crawler's armour in lapped plates with lit lips, more of the void in its
cracks, shards of void-glass out of its abdomen, a bigger crown of
horns; the Alinelidan darker and higher in contrast, a crest of bone
plates and horns over its head and down its rings, a pale brow over the
maw, its hide creased out from the maw and bristling at its edge; the
Alchemist's white shaded cool and its gold glinting.

**What they leave**: each evolved master drops a thing of its own power,
used from your belt (F, or the right button) like the Kavorent's
gadgets:
- the **Hand of the Great Work** (the Divine Alchemist): a ring of its
  element breaks out of the ground three paces round you, fire, then
  frost, then acid (and a pool of it left), then lightning, each use the
  next (9 s to gather itself);
- the **Crawler's Needle** (the Rift Crawler): used once it marks where
  you stand; used again, elsewhere, it tears a rift between the mark and
  you for twenty seconds, that you (and anything else) can step through
  either way (6 s);
- the **Champion's Gauntlet** (the Hero): twelve seconds of his strength:
  your blows land half again as hard and rend whoever else is before
  you, and what lands on you lands lighter by a third (40 s);
- the **Alinelidan's Tooth** (the Alinelidan): you go down into the
  ground as it did and come up under where you point, up to eight paces
  off and through anything between; whoever's there is bitten and thrown
  back, and the hole is left full of acid (14 s).
And with it **three or four five-star pieces** of the best arms and
armour there are (with the land's own now and then), and an
**achievement** each, with a title: Transmuter, Sunderer, Oathkeeper,
Worm-Slayer.

**More rooms in the ancient places** (and more of their dressing):
- the Athanor: **observatories** with an orrery of brass in the floor,
  its planets turning through whoever's in their path; **salt gardens**
  whose crystals sing and leap light from one to the next; **furnaces**
  whose fire comes up through the vents in turn, all the way round;
- the Champion's hall: **tombs** of his companions, whose sarcophagi
  open as you pass (what's in them sits up, or it's only coins);
  an **arena**, a trial of one champion of the old wars, alone and
  twice the fighter; **reliquaries** of gold and chests, under the
  companions' ghosts' bows as long as you're in them;
- the Sundered Reach: **shard-storms**, splinters of the void loose off
  the walls (roll through them); **flickering floors** whose stripes go
  over to the void by turns;
- the Gullet: **leech-pools** whose leeches come up round whoever wades;
  **throats** that clench and carry you along, one way and then the
  other; **nests** of eggs that hatch in twos as you come near.

## Round 73: the QOL update

**Towns and building:**
- **Streets** in some peoples' towns curve and wander; others' still run
  rigid and square. A breach knocked in a town wall now gets a road
  through it, joined up to the streets inside.
- **Houses** come in more shapes (L-shapes, long halls, wide ones), some
  of them three storeys, and the bigger ones are split into **rooms**.
- **Weapon racks** hold three weapons, drawn on them as they hang; a
  **display stand** holds one fine piece, a **wall hanger** another.
  Click one with a weapon in hand to put it up, empty-handed to take it
  down (someone else's are theirs: taking is stealing). Towns and
  guardhouses have them out, some already filled.
- **Paintings**, small and large, each of something (a beast, a face, a
  place, a map, a thing), the same one always for the same spot. All
  four can be crafted.
- **Locked doors**: some peoples lock their front doors (behind them as
  they go out, and barred at night). Knock (whoever's home may open up),
  pick the lock, or break it down with an axe (loudly). Locked things
  say so with a sound and a short message.
- Coastal towns get a **dock** sized to the town (a jetty, a pier with
  lamps, a great T-headed quay), and once a town knows trade ships, a
  **shipwright** lays a keel and you can buy a ship there.
- Far lands start with more of the tech tree, trade ships first; their
  biomes, peoples and names vary more (a few villages of incomers among
  them), and names everywhere draw on more of each culture.

**People:**
- Rare **starborn** folk who can dash on wings of light. Only the fallen
  star's own island knows of it; elsewhere nobody's heard. More things
  to say all round, and the verbal tics (", love.", "Hey you!") are gone.
- People eat what they carry when they're hurt; guards and adventurers
  parry; freed captives fight back when they're armed; rattlesnakes only
  bite when provoked.
- Wild horses don't shy from you with food they eat held out, nor just
  after they've been fed.
- A **quest finder**: the person a quest sends you to has a marker over
  them (blinking), with an arrow at the screen's edge when they're off it.

**Below ground:**
- A **dungeon map** (M below): fog of what you've seen, floor by floor,
  kept when you come back.
- The ancient places have **their own creatures**: quicksilver homunculi
  and beads, alembic golems and sulphur imps in the Athanor; oathbound
  squires, trial sentinels and banner wraiths in the Champion's hall;
  void stalkers, shard motes and echo shades in the Reach; gut leeches,
  acid spitters and maw larvae in the Gullet.
- Acid and quicksilver pools are **liquid**: you wade, slowly, and acid
  burns. The Alinelidan's body now crawls through the Gullet's floors
  now and then (no harm in it, and nothing harms it).
- Monsters below notice you from further off; ambushes stir properly.
  Traps that could be anywhere are gone (the gongs stay).
- The Champion's and the Gullet's gates are redrawn.

**Fixes:** marble less glaring; cactus seams; glow smoothed; quicksilver
textured; the offhand torch; a merchant gone missing; quest reveals;
sitting; the hotbar (1–9 while hovering swaps); crafting in a dungeon
gave starred gear; lag in the Alchemist's fight and on a master's death;
the HUD vanishing in a fight; the Alinelidan's head and tail; the
Tooth's dig (you sink into the ground, steer under it and burst out).
Two-handed weapons hit 2–4 harder. "Too low/too high" messages and the
B key are gone.

## Round 74: shorter names, the map's list, paintings on walls, two storeys

**Fixes:**
- The game no longer **freezes on the first night** (most of all while
  you sleep through it): realms' capitals are laid out a little at a time
  rather than twenty at once to crown their rulers, ships' ledgers no
  longer lay a town out just to write a line, and only one city a day
  finds room for its Academy.
- **Old places' names** are four words at most, made without their fluff:
  "Dorrin Stonefist's Barrow", "Ashford's Silver Mine", "the Old Ones'
  Hammer". (Saved worlds' names are shortened too.)
- The **map's list**: a click on a place takes the map there and closes in
  on it; the search box can be clicked and typed in; it's narrower, slides
  out and back, and its tab shows a book.
- The **light** round you (and anyone carrying one) at night glides along
  with you, rather than jumping from pace to pace.

**Paintings** hang on walls: flat against the wall's face as you look at
it, its frame's edge when the wall runs away from you, hidden behind a
wall in front. Nothing's needed under them, pointing at a wall's face (or
its top) hangs one there, and they come down if their wall does. In worlds
made from now on, towns hang them a pace up the wall.

**Homes of two storeys** (worlds made from now on, about half the bigger
homes): a stair of three steps along a wall, a floor over the house, and a
room up there with a bed or two, a chest, a lamp and a rug.

**Academies** and research halls are walled into more rooms and fitted
out better (shelves, crates, candles, banners, rugs, a prize on a stand);
one too narrow for its four rooms is divided in two rather than left one
great room.

## Round 75: stairs

**Stairs**, one kind for each floor a people lays (oak, dark and drift
planks, cinder, bog, birch and lacquered planks, bamboo, flagstone,
cobblestone, stone brick, marble, blue and turquoise tile, travertine, salt
brick), three of the stuff making four at the workbench. A stair is a step
you can climb even with a block over your head (you stoop under it), and
walking off one onto the stair below takes you down it, not up onto the
floor over it. Each is turned the way it climbs, and drawn cut into two
steps that way however the camera's turned.

Houses of two storeys go up stairs of their own floor's stuff now: one on
the floor, one on a block, the last in the floor above, with only one
hole cut for it. (Houses already standing have their plank steps made over
into stairs when the world's brought up to date.)

## Round 76: fixes

- **Paintings** are never hung where something already stands (a wall
  between rooms, a stair, a tall piece of furniture) nor over a door, and
  never in temples, jails, guardhouses, barns, stables, mills, smithies or
  the like. (Saved worlds: such paintings already hung are taken down, and
  a wall a painting took the place of is put back.)
- **Knocking**: a door is never locked to anyone of the house, nor of its
  family from the same town. Whoever knocks waits half a minute for an
  answer; nobody comes, they say so and go on elsewhere, and don't knock at
  that door again for a couple of hours.
- The **salt flats** are toned down: a grey-white crust, not a glare.
- A carried **torch's light** no longer flickers as you walk: its glow keeps
  its own beat rather than jumping at every step, and the light's worked
  out afresh every frame while it moves (with the faster lighting setting
  too).

## Round 77: QOL, part 3

- **Menus**: no more tagline on the title screen; no key hints on menus,
  buttons or windows (minigames still say how they're played), and no key
  on the world map (its realms/land view is a button). **How to Play** is
  compact and scrolls, in sections that fold open: Controls (with your own
  keys), Mining, Crafting, Combat, Overview of Towns, Becoming a citizen,
  Jobs and Dungeon Delving.
- **Achievements** scroll like any other page; hover one for its details.
- **Multiplayer**: *Convert singleplayer save to multiplayer* makes a copy
  of a solo save as a world you can host (it needs a free world slot).
- **Settings** in tabs, each scrolling: General (autosave, frame rate,
  damage numbers, quest markers, tooltips), Visuals (brightness, lighting
  style and quality, particles, Environmental VFX (from Round 83: the
  rain, ground and water switches made one), wall outlines indoors, shake, flashes, window
  animations, CRT), Sound (music, all effects, and creatures, blocks,
  items, masters, weather, menus each), **Controls** (click an action, press
  a key: rebinds anything, swaps with whatever had that key, kept between
  games; Reset all), and Multiplayer (connection, private profile: your
  name and look only, notices when others join).
- **No more freezes** from a town being laid out all at once: every town is
  laid out in the background a few milliseconds a frame, one after
  another, those asked for first; what comes to a town not yet laid out
  (adventurers, caravans, ships home, nomads) waits a moment for it. The
  big cities' plans are worked out in small steps (the same plans as
  ever), the realms' sea routes a little at a time, and a town's search for
  a pier or an edge lot spread over frames.
- The **Alinelidan**'s head has lost the stub of neck behind it.
- **Upstairs**: beds in the room over a two-storey house are slept in
  (families grow into them; in older worlds, from now on). In worlds made
  from 0.77 on: now and then a tailor, herbalist or workshop sets up over
  another's shop, with its own stair, bench, keeper and a sign hung a storey
  up; a town's tavern has rooms upstairs where visitors from other towns
  sleep, and whoever rents the tavern's room may sleep there too.
- **Coaches and ferries**: a coach stands outside every town, its horse in
  the traces; click it for the towns along its roads (and its realm's
  neighbours), the fare and how long it takes. A ferry lies off any pier
  near the sea, crossing to other lands (never across the storm round the
  islands while it stands). The hours of the way go by as when days are
  skipped (with others playing, you're there at once).
- **Weather on the ground**: rain splashes off what it lands on and rings
  the water, and sounds different under a roof (muffled) than out in it;
  snow lies, a dusting and then deeper (roofs too), melts after, is trodden
  into paths, shovelled off (a shovel, used on it) or swept by the
  townsfolk; everything with legs leaves tracks in it a while, and wagons
  leave ruts (in mud too, after rain). (From Round 83 the rain and tracks
  always show; Environmental VFX switches off the splashes.)
- **Swimming**: water two deep can be swum across (slower, in to the
  shoulders).
- **Water**: foam along the shore, rings round whoever's wading or swimming
  (always on from Round 83; the ripples follow the particle cap).
- **Indoors**, the walls a storey up show as a faint ghost of themselves.
- **Lighting**: smooth (a torch's pool fades off round and even) or tiled
  (a pace's light, square), in Settings.
- **Dialogue** in kinds, a tab each: Right now, Business, Town & realm,
  Talk, Gifts & manners; Goodbye always in the corner.
- **Folk remember you**: a gift, a favour, a rescue, a bout won, a kind
  word; an insult, a crime they saw, a wrong done them. They bring it up
  when they greet you, and when you first speak to them in a day.
- **Idle townsfolk** sweep by their doors and in their shops (and sweep
  off the snow), lean on walls, and talk with their hands to whoever's
  stood by.

## Round 78: rides, ladders, blueprints, votes, ships of your own, pirates

- **Snow** on a roof is bright white, on the ground a little greyer, so
  heights read at a glance.
- **Workshop, Rules**: an item, block or creature you pick stays on the
  list to be set, even before you've changed anything about it.
- **Coach and ferry** carry you the whole way: the coach down the road (or
  across country), the ferry out of the harbour, across the sea and in to
  the far pier (or to an anchorage off a shore with no pier, and a boat
  rows you in). On your own, **T** hurries the hours on and T again eases
  off; with others in the world nobody's hours can be hurried and you sit
  it out. **F** gets you down off a coach on the way. At the ferry you can
  pay to ship your horse and your wagon, and to put goods in her hold: they
  are set down beside you at the far end, the goods in a chest of your own.
- **Fishing**: the rod shows as just a rod; casting is a pull back and a
  throw, the line flying out and the float landing with a splash, and a
  strike or a reel-in pulls back up. Fishers in towns cast the same way.
- **Running away**: a beast (or foe) fleeing you goes at three quarters of
  its pace.
- **Ladders**: three sticks make two by hand. Hung on a wall, nothing to
  bump into; walk into the wall to climb, away from it to go down; drawn
  for whichever way you look at them.
- **Grappling hook** (an iron ingot and four string at a workbench): right-
  click a ledge up to twelve high and nine away and you're hauled up to it.
  A blow lets you go.
- **Setting a block where you stand** hops you up onto it.
- **Chat** (multiplayer): Enter to talk; Tab changes channel: Global,
  Local (a hundred paces) or Instance (the dungeon or hold you're in); or
  start a line with /g, /l or /i.
- **The pack**: Sort (like with like, by kind), Stack to chests (your odds
  and ends into nearby chests that already hold the same), a piece of gear
  weighed against what you have on in its tooltip, and the bench draws on
  your own chests within a few paces as well as your pack.
- **Autosave** going down into a dungeon and coming out; and no "save
  first?" on quitting within five minutes of a save (or of joining).
- **The anvil** (and smith) reforges a piece of gear (its make and
  modifiers rolled again, stars kept, now and then one more) or moves a
  modifier from one piece onto another of the same kind (the first is used
  up).
- **Blueprints** (paper and ink at a workbench): right-click one to name it,
  lay it out where you point, fold it, turn it, or copy a building onto it
  with a box (click two corners, drag a side, the wheel for its top).
  In your off hand, the blocks you set go onto the plan as see-through
  ghosts instead of the world; strike one to take it off. Show it to a
  town's builder: a price for each block (more for rarer stuff; some
  things can't be built), and it joins their work.
- **Politics**: now and then a town argues a law or a mayor's seat, a vote
  on a day. Ask anyone how they lean; take a side; put your money behind a
  champion; talk people round. The result is the town's law (or its new
  mayor), and its people remember which side you were on.
- **Ships and stalls**: a brigantine carries two horses, a galleon four and
  two wagons, a frigate one: ride or drive up her side and they go below;
  step ashore beside her and they're led off after you.
- **The shipwright's bench** (planks, iron and paper at a workbench): a ship
  of your own design. Her length, beam and decks; a raised quarterdeck or a
  cabin under it (and a great cabin over that), a forecastle or a galley;
  one to three masts, each rigged its own way; guns on deck and a gun deck;
  her hold, stalls and wagon room; her paint, trim, colours, mark and sail
  cloth. You see her drawn from the side as you go, what she'd do and what
  she'd take; Build her, and she's yours in a bottle to launch.
- **War at sea**: realms at war send men-of-war and troopships against each
  other's shores. Enemy ships meeting at sea fight it out (in sight of you,
  gun for gun); a troopship puts an army ashore, which marches on the town.
- **Pirates**: their cove lies off the shore of a lonely isle (marked on
  your map once sighted), black-flagged ships at anchor that come out for
  you. Now and then a raider hunts a ship near you: guns at range, then
  grapnels to haul alongside, then over the rail with cutlasses while her
  archers shoot from her side. Beat them off and the rest strike their
  colours; her plunder and the ship are yours. Away from you, a voyage may
  be taken (word comes to port).
- **More stories that grow out of what happens**: a hand taken by pirates
  (pay the ransom, or burn out the cove), a stone for a ship lost in a sea
  fight, standing with the watch when an army comes ashore, the loser of a
  vote who won't let it lie, a neighbour who wants to draw a house like
  the one built from your plans, and a bounty on a raider off the coast.
- **Save check**: every save is looked over as it loads, and what's plainly
  out of place put right (things hung on no wall, a painting over a door or
  in a temple, half a door, a chest with no room in it, old plank steps
  made into stairs); you're told what was mended.
- **Tests**: `npm test` is now a quick set (the essentials and this round's
  tests); the whole lot is `npm run test:full`.

## Round 79: a director for the stories, scripts for mods, a land with character

- **Music in another tab** keeps time: the notes that came due while the
  tab was in the background are skipped, not crammed in together when you
  come back.
- **War banners and log walls** from a bandit camp's fortifying are never
  put inside a town (or over anything built).
- **People's idle moments**: more of them, more often (a stretch and a
  yawn, a look about, a wave of a hand, leaning on a wall), with their
  hands drawn doing it.
- **Stairs** stand out from the floor (a darker tread, a bright nosing).
- **Paintings** all have a thin wooden frame.
- **Frost logs** (the Rimeborn's) redrawn: rounded logs with bark, frost in
  patches and icicles; their floors are of bog planks, which go better.
- **Market stalls**: each people's own canopy (stripes, fringes, checks,
  curled eaves, straw mats, laced hide, gilt scallops, lacquered boards).
  A save's old stalls are given their town's style as it loads.
- **The well** is drawn round, with a roof, a windlass, rope and bucket.
- **A town's own weapon racks and stands** (in its yards and squares):
  taking from one is theft, as from a shop. A rack you put up is yours.
- **Rugs** laid side by side join into one carpet, its border round the
  whole of it.
- **Fishing line** two pixels thick, drawn whole.
- **T on the coach or ferry** opens the wait window (as when sitting down
  anywhere), with "till we're in" to sleep the way away; any key stops it.
- **Map markers of your own**: right-click the world map to put one down
  (and name it, typing); they're listed under MARKERS on the right, and an
  x there (or right-click again) takes one up.
- **Crafting**: each recipe has 1, x5 and max buttons, and "Craft all you
  can" (click twice) makes everything you have the makings for.
- **The stories' director**: what happens is weighed (a raid, a battle, a
  death, being taken weigh heavy; a festival or a peace made, light). After
  something hard, a quiet stretch of a few days; after a long quiet, more
  starts; each day's new stories come in a number drawn for the day, in a
  shuffled order, now and then a wild day. After a loss (killed, taken,
  raided, a story gone badly) an opening comes your way a day or two
  later: a cache someone tells you of, a patron's well-paid errand, or a
  trader's bargain.
- **Memories**: when a story you had a hand in ends, its town keeps it.
  Folk bring it up now and then, those it happened to most of all (warmly
  if you helped, coldly if you knew and never came).
- **Other ways out**: mediate (talk each side round), bribe, show a forged
  paper (on a sheet of paper you carry; botched and spotted, it's forgery),
  or expose who's behind it (ask round town; with two things found out, go
  to the mayor or the watch). On duels, strikes, rivalries, moneylenders,
  inheritances, witch hunts, elections, murders, thefts, smuggling, a
  pretender's claim, a sore loser, a gambler's debts and a band's grudge.
- **Trails**: something gone (an heirloom, a letter, an heir, a cure)
  leads from town to town, over to another island, and, once the storm wall
  is down, to the far lands. While the storm stands, nothing crosses it:
  the trail ends at a port this side, with what washed up from the wreck.
  At its end, buy it back or talk it out of whoever has it.
- **Failure branches**: a task you took on that runs out of time (more
  often than not) becomes a story of its own: the trouble grew and the
  town needs mending; someone blames you (say sorry or make it good); word
  gets round; or a trail goes cold, and later a new lead turns up.
- **ModScript** (Workshop, Script tab): text scripts of a mod's own, in a
  small language read and run by the game itself, reaching the game only
  through a fixed list of calls (words, sounds, effects, items, blocks,
  creatures, time, weather, kept values, events, other mods). Every run is
  counted (steps, time, depth, sizes) and stopped when it goes over; a
  script that keeps going over is switched off. Handlers: on load, tick,
  hour, day, command, event, kill, break, migrate.
- **Mod commands**: a script's `on command "name"` or a graph's On command
  node adds a console command; "help" lists them.
- **Mods together**: a mod can say which others it needs (and at what
  version) and which it can't go with (Overview). The world's mod list and
  the new world's mod picker warn of one missing, two that can't go
  together, and two changing the same thing (a rule, an item's or block's
  or creature's numbers, a game story, a game biome, a command); needed
  mods go in first.
- **Other mods from yours**: nodes for the mods that are on, another mod's
  info and kept values (to read and set), telling it an event, and running
  a command; and the same from scripts.
- **Versioned steps**: `on migrate "1.2.0"` in a mod's script runs once,
  in order, when a world last played with an older version is opened.
- **The story debugger** (F4, or "debugger"): every story under way as a
  tree of its nodes (where it is, where it's been) with what it holds; the
  world's mods' graphs (each node and how often it's run), scripts and
  commands; the director's mood; and a log of what fired and why.
- **The land** (worlds made from now on, world gen 7): landforms over and
  above the biome (mesas in terraces, canyons with streams and falls,
  escarpments with boulders at their feet, sinkholes, stone pillars, dunes,
  glacial valleys with moraines and meltwater falls, volcanic cones);
  rivers with braided stretches, rapids, frozen reaches in the cold, deltas
  at the sea and oxbow lakes; biome edges dappled together; rare landmarks
  (a giant fallen tree, old bones, a crater, a stone arch, a hot spring),
  named on the map when found, with tales told of them in the towns near,
  a task from someone there, and now and then a cache buried by one; and
  small things in the country: cave mouths, burrows, animal trails,
  abandoned farms and old roads.
- **Ambience**: mist in the valleys at dawn and dusk, wind streaming past
  on high ground (with its sound), and the air shimmering over sand and
  salt flats in the heat of the day.

## Round 80: a lighter game, great rooms below

- **A master's hall**: while its master's fought with all of you down there
  in the hall, the rest of the old place holds still (its beasts elsewhere
  on the floor, its traps and machines, the notes left about, adventurers
  coming back up from it) till the fight's won or lost. One of you still
  out on the floor, and it all goes on as ever.
- **Playing in someone else's world**: your machine never lays out a town,
  brings a save up a version, or runs anything of the host's world; it
  only shows what the host sends and carries it on between words.
- **Towns built off the game's thread**: a town laid out in the background
  is laid out whole on a Web Worker (a copy of the world made from its
  seed, brought up to date: the towns as they've grown, a lava flow, the
  storm wall) and taken in at once when it's done; the very same town as
  laid out here (checked, block for block). Wanted at once, or with mods in
  play, it's laid out here as before. The builder's own lot test now works
  from running counts over the town's plan (four looks a test, not one at
  every tile): about 40% quicker, towns unchanged.
- **The screen**: with the CRT effect off, the frame goes to the page as
  it is, scaled by the browser, pixel-sharp, and WebGL isn't used at all.
  With it on, the blurred copies the glow is drawn from are only made when
  there's a glow, and the drawn-back world is sent only when it's been
  drawn again.
- **The world map** keeps a picture of its still parts (the land's squares,
  roads and bridges), drawn again only when the zoom, what you've seen, the
  roads or the realms change, or you've panned past it; panning just moves
  it. Close in, several times quicker.
- **The ground below you**: the ground below your level is drawn from kept
  pictures, a row's layer at a time, made again only when a block there
  changes (or the camera turns, or the ground's loaded); water, plants,
  doors, snow and tracks are drawn over it each frame as before. The same
  picture to the pixel, about a third less drawing a frame.
- **Light**: worked out again only when a light, the view or the blocks
  change (a light carried, or a door, no longer marks it all to be done
  again), and softened at half the size.
- **Sounds**: the game's own sounds play on a set of voices kept and used
  again (put away after a quiet spell), and the music's notes reuse their
  volumes and filters once they've rung out, instead of making new ones
  every time.
- **Particles and effects** (a frame): a cap on how many new sparks, puffs
  and effects anything can make in a frame, and how many can be about at
  once (Settings, Visuals: Few, Some or Many; from Round 83, Very Many and
  So Very Many too).
- **The guild strip**: a line each (face, name, health), and only those of
  your guild playing now who've been within a hundred paces of you in the
  last half a minute.
- **Great rooms**: one or two rooms on each floor of an old place (two or
  three in a Kavorent ruin) much bigger, walled into rooms within, each
  kind of place its own way: a barrow's inner tomb ringed round, a mine's
  cavern timbered off into galleries, a crypt's hall with chapels down each
  side, a holdout's caves walled into quarters, a Kavorent hall with pods
  in its corners (the islands' and far lands' places each one of these).
  Each has a chest in it now and then, and more about. Floors you'd been
  down before are laid out afresh with them.
- **An arena's trial in a small hall**: its champion now always steps out
  (on the free tile farthest from you, if nowhere three paces off is
  free); before, now and then it couldn't, and the trial was won with no
  fight at all.

## Round 81: Tessera on the desktop

- **Tessera.exe**: the game as a Windows app, with an installer of its
  own (see Running). It's the same game in a window of its own (F11 or
  Alt+Enter for the whole screen), with the game's server running inside
  it, so hosting for friends on your network, finding their worlds, and
  their joining from a browser all work as with `npm start`. Its title
  screen has a **Quit**; closing its window with play not yet saved asks
  first (save, don't, or back), as leaving for the title does, and a world
  you're hosting is saved as it closes. Music plays from the start.
- **Its icon**: a gold-framed tile of the title's night, the logo's T in
  amber and gold over snowy peaks, a forest and water that catches its
  light; drawn as pixel art for every size Windows asks for (16 to 256),
  with the installer's side picture to match.
- **Saves in its own folder**: in the app, nothing is kept in a browser's
  storage or by the game's server any more. Each world is a gzipped file
  in `%APPDATA%\Tessera\saves`, with the slot list beside them; mods in
  `mods`; the account, settings, keys and achievements in `storage.json`.
  Each is written whole beside the old one and then put in its place, so a
  crash part-way leaves the last good one (the slot list and storage.json
  keep the one before them as `.bak` too).
- **Your worlds come along, once**: the first time the app's opened it
  looks for the browser version's worlds (the copy `npm start` kept of
  them, in the game folder's `saves\local`: in the app's own folder, home,
  Desktop, Documents, Downloads and where code's usually kept) and offers
  to bring them in, with your account. Or pick that folder yourself, or a
  file the browser version saved: its Settings, General, has *Save it all
  to a file*, which takes everything (mods and settings too). Each world
  goes into its own slot, or into the first free one of its kind if that
  slot already holds another world here (the worlds crossed into from it go
  with it); the same world kept here already is left as it is, unless the
  one brought is newer. Not now: it's not asked again, and Settings,
  General, *Bring them in...* does it any time.
- **A seed typed in the game**: *New game from seed* (and a hosted world
  from a seed) asks in a window of the game's own, in place of the
  browser's little box (which the app hasn't got).

## Round 82: Coaches on the roads, steeds in the round

- **Coaches keep to the roads**: a coach now goes down its own town's
  streets from the stand and out (through the gate, in a walled town),
  along the road if one's finished (or the way the caravans take across
  country, round lakes and the other towns), and in by the far town's
  streets to its stand: never over the houses or straight across the
  water. A long way is worked out while it waits at the stand ("setting
  off"). Its stand is on the street by the town's sign, not in a house
  beside it.
- **The coach's map**: talking to a coach opens a map with the towns it
  runs to ringed in gold (with a line to each, and the ones you've not
  been to as "an unknown town": the driver knows the way), listed down the
  side too. Click one, and it asks: *Take the coach to ...? how long, the
  fare*, **Yes, climb in** (Enter) or **No** (Esc).
- **Horses and wagons in the round**: they're little models now, drawn
  turned to whatever way they're heading (lit from the upper left, so
  their sides darken and brighten as they come round): a horse's legs
  stepping, a wagon's spoked wheels turning, its canvas, bench and
  shafts, the horse in them. The town's and the traders' turn smoothly
  into the way they're going; the coach leans round its corners.
- **Tank controls, riding or driving**: **A** and **D** turn your horse
  or wagon (on the spot, or as it goes; a horse quicker than a wagon),
  **W** drives it on the way it's heading, **S** backs it up, slower. It
  goes along the line it's heading (a slant a square across now and then,
  never across a wall's corner), drawn going evenly along it. Get down
  and it stands the way you left it.
- **Doors and chests open and shut**: a door swings on its hinge, and a
  chest's lid lifts and drops, for you and for anyone else (a villager at
  their chest at home, a thief at a chest).
- **Snow no longer lies**: the settling snow (and its tracks and
  sweeping) is gone; with it the stutter when it began to fall. Rain
  still rings the puddles, and wagons still cut ruts in the mud.
- **Talk that fits**: what people say over their heads wraps to a few
  short lines (cut short with "…" if it's long), kept on the screen.
- **A broom put away properly**: someone sweeping puts what's in their
  hands away first, and only takes the broom out once they're at it.
- **Guards' trust**: a guard only refuses to guard you if they actually
  dislike you (Disliked or worse); a Neutral opinion, however it leans,
  will do.
- **Iron bars that join up**: jail bars are a grille now, running on into
  the bars (or wall) beside them whichever way you look, with a post at
  each corner and end, a rail along the top and foot.
- **Carpets that stay one carpet**: rugs side by side join up whichever
  way the camera's turned, their fringe kept at the same ends.
- **As many saves as you like**: the save and load list shows every slot
  you've used and always one more empty one past them, scrolled with the
  wheel, the arrows (or Page Up and Down), or the bar down its side. As
  many worlds to host as you like, too (scrolled the same way in
  Multiplayer, and when converting a save).
- **Waiting**: how long to wait is a slider (an hour a notch, 1 to 24):
  click along it or drag it.
- **Settings' squares**: clicking a square on a bar (music, brightness...)
  sets it right there; clicking the first when it's the only one lit sets
  none. The *Particles and effects* line isn't cut off any more.
- **Landmarks found quietly**: coming across a landmark no longer names
  it in your messages or pins it on your map: mark it yourself if you
  like. One you're told of is still pinned for you. (Worlds brought up to
  0.82 have the pins for found ones taken off.)
- **Modding: the game's stories, on or off**: the Workshop's **Rules** tab
  has a section listing every story the game starts with, by family, each
  with a tick (and the whole family's): untick one and it never begins in
  a world the mod is on in (one already under way plays out). Kept in the
  mod as `rules.stories.off`.

## Round 83: Lessons at the Academy, and the town's work on the board

- **Heat haze, all the way down**: the shimmer over hot sand and salt flats
  covers the whole screen now (it faded out half way before), and it's
  half as strong.
- **Environmental VFX**: one setting (Visuals) for the ambience (valley
  fog, ridge wind, heat haze) and rain splashes, in place of the old
  weather, ground and water switches. The rain itself, tracks and the
  shore's foam always show; the ripples on water and puddles go by the
  particle cap. (Off before, in the old switches, and it's off now.)
- **Rain that stays rain**: as a shower dies away it eases off as rain (it
  used to turn to snow for a moment, in the desert too). Rain shows
  properly now: brighter, longer drops, splashes where it lands, and
  puddles here and there on the ground that ring as it falls.
- **Particle caps**: Very Many (600) and So Very Many (1200) besides Few,
  Some and Many, and the setting steps through them smallest to largest.
- **Water while walking up the screen**: water in front of you no longer
  fades out with what's between you and the camera.
- **Windmills and signs**: a mill's sails are drawn in front of the signs
  by its door, and they're hidden once you're inside the mill.
- **Lights behind walls**: a lantern or torch carried by someone round
  the corner or below a roof no longer glows over the tiles in front of
  it.
- **Chairs pushed in**: a chair at a table sits pushed in under it, out of
  the way. Sit on it and you pull it out; Shift and right-click pushes it in
  or pulls it out without sitting. Townsfolk pull theirs out as they come to
  sit, and push it back in when they get up and go.
- **The work board**: odd jobs of more kinds (stocking a shop with what its
  trade runs on, gathering for a household, a lost thing found outside
  town, a parcel carried, beasts cleared from the fields or thinned out
  after dark), each day's own, and how many and how risky goes with how
  the story director judges things stand (quiet days, quieter work).
  Under them, **Positions**: the shops taking someone on (the job, pay a
  task, the shift, who to ask), the watch taking on guards (citizens), and
  the trades the mayor licenses, with what each costs you.
- **The Academy**: built bigger (17 across) in cities that raise one from
  now on, with roomier classrooms (more ovens, dummies, desks, a second
  bench, chairs at the tables) and a room for the registrar behind the
  desk. The **registrar** keeps hours: at the desk by day, off to eat at
  noon and in the evening, and to bed at night (in that room, or home
  through the door where there isn't one, back in the morning). The
  masters and the students walk in through the front door to class and
  out again after: nobody appears in their place.
- **Classes are lessons**: three hours each. The master greets the class,
  shows a thing or two at the room's own oven, dummies, desk or bench
  (how it's really done: the keys, the timing, what the stones do), puts a
  question to the room (a window comes up for each of you in the room:
  answer 1 to 3, or go up and say it), sets work done the real way (cook
  something in the kitchen; a few blows on the dummies and a heavy one; a
  problem worked through at the lecture room's desk; a stone set at the
  bench, with a practice stone lent if you've none: the desk and bench are
  yours to use for the lesson, licence or not), puts a second question to
  one of you by name, and ends it. The students answer too, right or
  wrong, and go to the stations and work. What you put in counts:
  practice in the craft, and a better showing at the term's end. With
  others playing, each of you gets the question; the first right answer
  gets the most.
- **Masters as people**: each has their own way of teaching (warm, dry,
  quiet, restless, curious, plain, a storyteller), a past of their own (a
  swordmaster who learnt it as a dance, a cook who fed a ship's crew),
  what they do when they're not teaching, and a habit you notice in class.
  Ask them how they came to it, what they do of an evening, or to show you
  something useful.
- **No monsters in the new houses**: nothing hostile spawns in or right
  by a town's buildings put up past where it began, or on the lots it's
  spread onto.
- **Doors barred at night**: most peoples bar their front doors at night
  now (a few lock them whenever they're out, as before); knock, or pick
  the lock.
- **On foot, a quarter slower** (horses and wagons as quick as ever).
- **Running away**: a monster or an outlaw backing off from you stops a
  moment on each tile before the next, and never cuts across on the
  slant.
- **Curfew**: a guard warns you twice before a fine. Someone not from
  round here (no citizen, nowhere to sleep in town) is told to leave town
  till morning, then told again more firmly, and then offered a choice:
  be walked out of town on a rope (let go past the edge, to come back
  after six), or resist and be arrested. Back in the same night, and it's
  the cells.
- **No surrendering from a cell**: "I surrender" isn't offered to a guard
  while you're in a cell or already on a guard's rope.
- **Selling fixed**: selling ordinary things to a trader works again (a
  slip in the count turned down every sale but old coin's, with "I've got
  more of those than I can use").
- **Why they won't buy**: the trade window says why under your coins (not
  what they trade in, they've all they can use, they can't afford it), and
  their purse shakes and flashes red when it's the money.

## Round 84: Storms, provinces, and a ship's decks all one

- **Storms**: thunderstorms (lightning striking where you can see it, the
  thunder after), hail storms (hail stings anyone out in it with nothing
  on their head and no roof or tree over them), blizzards in the cold,
  sandstorms in the deserts and salt flats under a clear sky, and gales.
  Each comes on and passes over a couple of hours, more often where the
  land is stormy, and says so as it starts and ends. The wind gusts
  through them: leaves rustle, and plants, bushes and crops sway with
  each gust. Townsfolk talk about it and head home from work sooner, and
  fewer people come to market. `weather <kind> [hours]` calls one down
  (or `off` to let the weather be).
- **Provinces** (worlds made from 0.84 on): Velmarch and Ostria are each
  split into large regions with their own ground. Velmarch has a frozen
  rimewood in the north, pine forest and grey moors in the middle, and
  olive hills and dry grassland along its warm south. Ostria has bamboo
  groves and jungle where it's wet, mangroves along its shores, and red
  mesas, desert and salt flats in its dry heart. Borders between them
  wander, some have a mountain range along them, and each region is
  named: you're told as you cross into one, and the world map shows its
  name when you hover over it or zoom in.
- **A ship's lower decks are part of her**: going down a hatch's stairs
  (real stair blocks now) takes you below on the ship herself, not to a
  separate space. While you're below, the decks above you are hidden so
  you can see where you are, and they come back as you climb up again.
  The view doesn't shift as you go down. The pump, stores, chests, beds,
  guns, blueprint table and stove below all work there, and the crew,
  companions, the flooding, holes, repairs, sleeping aboard, sounds and
  multiplayer all work with it. Anyone saved below in an older world is
  put back on the ship at the same spot.
- **Each people's own look**: signs, hanging signs, notice boards,
  posters, lanterns, banners, wedding arches and aisle rugs, awnings,
  wagons and chimneys are drawn in the style of the people where they
  stand (Valeborn, Mistfolk, Tidefolk, Jadeborn, the desert peoples, the
  northern peoples, the Velari and the Ashborn each have their own).
- **Graveyards**: cities have a second graveyard and empire capitals
  have three (in worlds made from 0.84 on). Burials, mourners and the
  music use all of them.
- **Empire market**: the stall pile under one canopy (tables, crates and
  barrels) is replaced with two rows of proper stalls facing each other
  across an aisle, each with its posts, cloth, counters and goods.
- **Empty houses in empires**: an empire capital had more houses than
  people, and many showed "empty" signs. A household now moves into each
  empty one (in old worlds too).
- **The Ashborn square** on Kharos: the clashing red and black sun is
  replaced with black basalt brick framed in red kiln brick, a kiln-tile
  sun at the centre and lines of brick quartering it (old squares are
  re-laid).
- **Locked doors stay shut**: walking into a locked door no longer opens
  it; it says it's locked.
- **Ancient Technology button**: clicking it in the tech tree works (the
  click was taken as the start of a drag).
- **The vote**: only a town's citizens are asked about its vote or can
  take a side in it.
- **Bunting**: no longer strung over plots where a building is planned
  but not built yet.
- **Leaning**: townsfolk only lean on full blocks (not gravestones,
  fences or torches), and only while they're still where they started
  leaning.
- **The arch**: you only hear of the arch's secret from someone who
  tells you, not by finding it, and it happens at dusk.
- **Save check**: no longer "fixes" unopened chests, which emptied them
  (they're filled when first opened).

## Round 85: Quests that point the way, and ships that fight back

- **Quests say what to do and where**: every task in the quest log (O)
  now has a **To do** line, one plain sentence of what to actually do
  (who to talk to, what to bring and to whom, where to go and what to do
  there), and a **Where** line (in which town, or how far and which way
  from the nearest one, or at sea). When you take on a task that's done
  somewhere else, it's marked on your map and you're told so; the mark
  moves to whoever asked once it's done ("go back to ..."), and goes when
  the task is over. Quests you'd already taken on are marked the first
  time you load. **Mark on map** uses the same place.
- **The pirates who took someone's family**: the story only starts when
  there's a real pirates' cove to sail to. The task names it and says
  where it is (at sea, off which shore), and it's marked on your map when
  you take it on. You'll need a ship: sail in close and beat the pirate
  ships at anchor there, and the one they took is found in a hold. The
  cove fills up again while it still holds anyone's family, even if
  you've cleared it before.
- **Quests that couldn't be finished**: the old person's lost heirloom
  is now really somewhere: in the strongbox of an outlaw camp nearby
  (marked), or with a trader in a nearby town who'll sell it to you. Any
  outlaw camp holding something stolen (a saint's relic, a merchant's
  goods, a stolen treasure) always has its strongbox to take it from.
- **Plainer words throughout**: the murder investigation names who might
  have seen something; the lost child, the injured traveller, the
  runaway, the White Stag, the shipwreck, the beacons, the trail, the
  wedding, the will, the feud, the festival, the herbs and the rest each
  say exactly what to do.
- **No lights on boats**: a torch or lantern carried aboard a ship no
  longer lights up the water around the hull (yours or anyone else's).
- **Flooding keeps time**: a holed ship takes on water while you sleep or
  wait, not just in real seconds; her crew keep mending and pumping as
  long. If you're asleep aboard when the water gets high, you wake up.
- **Patching with any solid block**: a hole in a ship's hull or deck can
  be stopped with cobblestone, stone or any solid block, not only
  planks; the water stops coming in. (Masts and guns still need planks.)
- **Ships you fire on react**: a warship, a troopship, a pirate, or any
  ship with guns enough to match yours runs out her guns, comes about and
  fights; an unarmed merchantman or one that's outgunned crowds on sail
  and runs, away from you and never straight into the wind. A chase is
  given up once you're far off.

## Round 86: Anchors, colours, pirates and the spyglass

- **Pointing at a ship**: the block under your pointer on a ship is now
  outlined (yellow in reach, grey out of it), and the tooltip names it,
  the ship, and what you can do with it (go up the stairs, take the
  wheel, turn the capstan, patch a hole, knock it out).
- **Stairs aboard**: a stair you point at lights up. Walking a ship's
  stairs with WASD or the arrow keys now holds you on them even when
  she's turned at an angle: you go up or down the flight instead of
  stepping off its side.
- **Holes below decks**: below decks (or holding a block near a ship),
  her holes are outlined, red and tinted blue when they're under the
  waterline, so you can find them and patch them.
- **No false flooding**: the inside of a ship no longer looks flooded
  where it's only the sea's surface showing through. Water is only drawn
  where she's really taken it on.
- **Out of your depth**: in water too deep to swim in (thrown off a ship
  going down, say) you can still swim to water no deeper than where you
  are, and so make for the shallows. You can't swim out into deeper.
- **The anchor and the capstan**: every ship has a capstan on her deck
  now. Right-click it (or press R at the wheel) to drop the anchor at
  once. Weighing it takes hands at the capstan bars: stand next to it
  (your crew come to help). A sloop wants one hand and about 5 seconds,
  a brigantine 2 hands and 10 seconds, a frigate 3 hands and 14, a
  galleon 4 hands and 18. Fewer hands work slower. The helm panel shows
  **WEIGHING n%**.
- **The blueprint table**: redone, larger. It sets her name, hull paint
  and trim, sail cloth, the mark on her mainsail and its colour, and her
  flag. **Flags are built in layers** now: a field colour, then up to
  five shapes on top, each with its own colour. You can pick, reorder and
  remove layers, and start from presets (jolly roger, red jack, sun,
  union). There are 24 shapes now (border, pale, bend, stripes, checks,
  triangle, diamond, ring, crescent, wave, star, skull, crossed swords
  and more), for sails as well. Her ensign at the stern flies the layered
  flag. On the shipwright's bench the mainsail mark is chosen with ◄ ►.
- **Piracy**: sink a ship that never fired on you and that's piracy.
  Her realm hears of it: its towns think worse of you, its warships come
  about to take you on sight, and its merchantmen run. Fighting back
  against a ship that fired first doesn't count. After 3 such sinkings
  you're known as a pirate (shown under the ship's panel).
- **Your crew and escorts**: some of the hands you've hired are rogues
  who cheer you on. Honest ones warn you after the first ship you sink,
  then mutiny after the next. Mutineers fight you, and the loyal hands
  fight them; a beaten mutineer yields and goes over the side. A hired
  escort with a conscience warns you once too, then turns on you (or,
  if they're timid, leaves).
- **The pirate guilds**: there are three now, the Black Gull Brethren,
  the Red Hand Company and the Free Tide. Each has its own cove on a
  different land and flies its own layered colours. Once you're known as
  a pirate, their coves don't fire on you: they hail you instead. Talk
  to a pirate captain (F) to swear to their guild. That guild's ships
  never attack you, but the other guilds' raiders and coves still will.
  Sink a ship of your own guild and you're cast out.
- **The spyglass**: sold in ports, or made at a workbench (gold ingot,
  iron ingot, 2 glass). Right-click with it to look through it. The view
  runs out ahead of you. Move the mouse around the middle of the screen
  to turn it, with you as the pivot, and scroll to look further out (up
  to 84 tiles) or nearer. Right-click again, or put it away, to lower it.

## Round 87: Bridges, wagons, doors and the curfew watch

- **Bridges you can cross**: on bridges built at an angle, the railing
  could close the way over to a diagonal squeeze between two posts that
  you couldn't get through. Every bridge now has a clear path a pace wide
  (three on a causeway) from end to end at any angle, with no gaps in its
  railing. Bridges in parts of the world kept in an older save are cleared
  the first time you go near them.
- **Wagons and horses drawn in the right order**: a wagon (or a horse)
  is longer than a tile, but it used to be drawn as if it stood on one
  row. That painted it over taller things behind it and under things on
  the same level in front of it. Now each part is drawn with the row it
  stands on, so what's in front hides it and it hides only what's behind.
- **Coaches stay on the ground**: a coach's way through trees no longer
  lifts it up onto a trunk or the leaves; it rolls along the ground
  under them.
- **The wait slider** fills with solid blocks instead of "?" (the
  character it used isn't in the game's font). The blueprint table's
  arrows and hull ends show properly too.
- **No seeing into houses from behind them**: standing on the far side
  of a house from the camera used to fade its roof and walls to show you,
  which showed the rooms inside as well. Buildings now stay solid and you
  show as a faint ghost over them. Trees and rock still fade as before.
- **Answering the door**: whoever comes to a knock now calls out, walks
  over to the door from inside, opens it, and stands there a moment
  facing you, instead of the door just opening on its own.
- **Gates after curfew**: in a town with a curfew, the watch won't open
  the gate between ten at night and five in the morning, to let you in or
  out, and won't let you lift the bar yourself under their nose. If
  something's chasing you (a beast on the hunt, someone fighting you),
  they hurry you through.
- **The curfew guard waits for your answer**: when you're asked to be led
  out of town or resist, the guard stays where they are, facing you,
  until you choose. They no longer wander off and then snap back to your
  side.
- **Guards remember warning you**: each guard remembers warning you about
  the curfew, and when. If they warned you earlier the same night, they're
  shorter with you and quicker to move on to a final warning. If they
  warned you on another night, they say they remember you. A different
  guard doesn't know either way.

## Round 88: Asking around, beds, and quieter weather

- **"Heard of any trouble round here?"** now passes on what the person
  has heard and sends you to whoever is asking (or to the notice board).
  Before, they offered you the task as if it were their own, so you could
  take on anyone's quest from anyone. Only the one asking hands out their
  task. A task that nobody in particular is asking for can still be taken
  on from whoever tells you about it.
- **Nobody sleeps where there's no bed**: someone sent to bed only lies
  down if there's actually a bed (or a tent) there, so nobody ends up
  asleep in the grass by a house that isn't finished or whose bed is
  gone. Anyone whose bed disappears from under them gets up.
- **Breaking someone's bed while they're in it** wakes them at once, and
  they're angry about it (a child cries out for their parents). It counts
  against you with them.
- **No weather messages**: the "It starts to rain", "The snow stops
  falling" and storm messages are gone. You can see and hear the weather
  change.

## Round 89: Chairs tucked in, and music everyone can hear

- **Chairs tucked right in**: a chair at a table now slides all the way
  in under it when nobody's using it. With the table nearer you, the
  table covers it. With the table beside it, only the part sticking out
  past the table's edge shows. With the table further away, its back
  stands at the table's edge. Pull one out and it slides back out.
- **Chairs easier to click**: anywhere on a chair's square counts, tucked
  in or not. The table drawn over it doesn't take the click.
  Right-click to pull it out and sit; Shift+right-click pulls it out or
  pushes it in without sitting.
- **Music in multiplayer**: a note played on an instrument is now heard
  by everyone nearby, fainter the further away they are, and not at all
  beyond about 24 paces. That includes a guest hearing their own
  playing, which never reached them before, and the host hearing guests.

## Round 90: Riding in another player's wagon

- **Only a wagon's owner takes the reins.** Anyone else who climbs onto the bench sits beside the driver; anyone in the back rides in the back. Wagons placed before this version have no owner, so anyone can drive them.
- **Passengers are carried along.** When the owner drives off, everyone sitting in the wagon moves with it and is drawn on the driver's wagon: on the bench beside them, or in the back. When it stops, they're back in the standing wagon where they were.
- **Never two at the reins.** Trying to drive a wagon someone's already driving says "Someone's driving it." A horse anyone is riding counts as busy for every player, and so does a wagon being driven, so no duplicates appear in the world.
- If the wagon is taken away entirely, anyone left in it is put down.

## Round 91: The map below ground, for guests

- **Guests can open the dungeon map.** Pressing M below ground on a guest's screen now opens the dungeon map (it used to always open the world map). The guest's copy of the dungeon now gets the floor's layout too. The host sends where the dungeon sits and how many times it's been restored, so the guest lays out each floor exactly as the host's.
- **Shared fog.** What every player down there has seen is noted on the dungeon's record, not just what the host has seen, so it's kept in the save. Each guest's map gets that shared fog whenever it changes, on top of what they've seen themselves.
- What's been seen is now kept separately for each world's copy of a dungeon, so another world loaded in the same session never shares it.

## Round 92: A time crystal, seen by everyone

- **Everyone near sees it.** When a time crystal is used at a dungeon entrance, every player within 48 tiles of it (and not below ground or already in a scene) gets the scene too. That includes the slow-down, the clock, the rings and the snap. Their camera drifts over to the entrance and back, and they're told who held the crystal up. The sparks rise from the holder's hand, not the watcher's.
- **On guests' screens.** The scene is now sent to guests, so a guest who uses a crystal (or watches one being used) sees the whole thing. Before, a guest saw nothing of it.
- **Turned back once.** Only the player who held the crystal up restores the place, on the host. The copies watchers and guests see only show it. On the host, the scene's particles and sounds aren't also relayed to guests, since each screen plays its own copy, so nothing doubles up.

## Round 93: Fallen packs, time crystals over a pack, and boss sounds

- **Fallen packs burst.** Clicking a pack someone dropped when they died below ground breaks it open and spills everything it held onto the floor. It's no longer marked on the map or waiting for anyone. The message says whose pack it was ("Your pack…" or "Wren's pack…").
- **A time crystal over a pack's warning goes ahead.** The first use at an entrance with a pack still below gives the warning (it now says that using the crystal again loses the pack). Using it again within 30 seconds, at the same place, by the same player, skips the warning and turns the place back, and the pack is lost to time.
- **No boss attack starts in silence.** Many bosses (most of those on Kharos, Myrrow, in the grove and in the far lands) started some or all of their attacks without a sound. Every far-land move now has a sound for its kind (a roar for a breath, thunder for lightning, a rumble for a quake, and so on). For any other boss, an attack that starts without a sound gets a wind-up that suits it: a growl or bite for beasts, a swing for armed fighters, a roar or stomp for great things, wingbeats for flyers, magic for casters.
- **Sounds the synth never had now play.** Some sounds were asked for by names the synth never had (`fire`, `zap`, `steam`, `lava` and a few more), so they were silent. Each is now mapped to the nearest real sound. Fire hazards, for one, now crackle when they land.

## Round 94: The stairs wait for everyone, and roomier Kavorent halls

- **No one's pulled across the floor.** Everyone in a dungeon shares one floor at a time. Before, when one player took the stairs (or a lift), everyone else on that floor, wherever they were, was teleported along with them. Now, if anyone else is more than 5 tiles from the player taking the stairs, that player waits by the stairs instead. They're told the others are still about, and everyone else is told who's waiting by which stairs. Once everyone's gathered within 5 tiles, the floor changes and they all go together. Walking away from the stairs cancels the wait. A floor that gives way under someone still takes everyone, since that can't be put off.
- **Roomier Kavorent halls.** Some Kavorent floors, the Archives and the rooms full of rubble most of all, had rooms with a third to a half of their floor taken up by solid decorations. Now, once a floor's laid out, each of its rooms is thinned until no more than 15% of its floor is solid. The most crowded clumps go first. Only show pieces are taken up (debris, monoliths, conduits, holograms, husks, statues, glow lamps, vents, and fallen walls in rubble rooms); never consoles, caches, nodes, chests, lifts, the stairs or anything a puzzle uses. Boss halls, vaults and hidden rooms are left as they are.

## Round 95: The barrow, made over

The first of the dungeon overhauls: one kind of old place at a time, its
rooms, its dead and its masters all made again. The barrow is a chieftain's
grave-mound, cramped, low and old: turf and drystone, the dead laid out
with their things about them, and the cold still keeping it.

- **Rooms with something to tell.** Barrow floors are now laid out by the
  barrow's own architect (see `src/world/deeps/barrow.js`), out of rooms
  only a barrow has:
  - **The feast hall.** The chief's sworn men sit at the benches where they
    were laid. Open the grave-goods chest at its head and they get up.
  - **The ship burial.** A boat buried whole, its prow carved. The carving
    can be read.
  - **The kerb ring.** Four spiral stones about a cairn, one at each
    quarter, each showing one of four sigils (the sun, the serpent, the eye,
    the spiral). Click a stone to turn it. Set all four in the chief's name
    and a hoard-door grinds open somewhere in the wall. The name is cut on a
    name-stone in another room of the floor.
  - **The vigil.** A bier on a raised step, with someone lying on it.
    Touch it and it wakes, and so does its watch.
  - **The offering pit.** Bowls of old coins left at the lip of a sunken
    floor. Take them if you like; what they were left for comes up out of
    the pit after them.
  - Bone charnels, and a **robbers' tunnel** dug in from outside, with what
    the last robber wrote before the dark got him.
- **Up and down.** Barrow floors have raised daises and biers and sunken
  pits now. You step up one and drop down two, and the dead do the same.
- **Snare-runes** cut in some floors hold you a moment, and wake the dead
  near them.
- **The old hound.** Sometimes the chief's hound is still there, a ghost
  nothing can touch. It trots ahead of you to its master's things, waits if
  you fall behind, and when you get there it lies down and is gone.
- **Lore from the world about it.** What's written on a barrow's stones
  (the chief, their deeds, the door stone, the hearth, the name-stone, the
  robber's page) is made from the mound's own history: who it was raised
  for and when, names in the style of the people who raised it, and the
  town nearest it. Click a cold hearth or a carved prow to read it.
- **Each land's barrows look their own.** Kharos's are ash and cinder,
  Myrrow's and Hollowmark's peat-dark, and Velmarch's and Saltmere's
  rimed with frost, down to the dead in them.
- **The barrow's dead, made to fight together:**
  - **Hearthguard**: the chief's sworn guard, spear and shield. A shield
    turns most blows from in front. Two shoulder to shoulder make a
    shield-wall that turns nearly all of them, so get round them or at
    them from the side. Set across a doorway, they hold it. Cut one down
    and the other comes at you in grief, faster and harder.
  - **Bone thralls**: weak and slow on their own. Near a corpse-light they
    get up again when they fall.
  - **Corpse-lights**: cold flames that keep out of reach, raise a thrall
    from any heap of bones near them, and quicken the dead about them. Get
    too close and one flares, and the cold slows you. Put it out and
    everything it raised falls down again.
  - **Tomb rats**: one alone skulks away. Three or more swarm, and any of
    them goes for someone already bleeding.
- **The Barrow King** now calls two hearthguard and a thrall to him ("TO
  ME, MY HEARTH!").
- **Every barrow master redrawn by hand, all 22 of them.** Each one was
  painted pixel by pixel, from silhouette to palette, shading, outline and
  highlights. Each moves as before: arms and weapons swing, heads turn,
  capes and wings move, and what they give off stays where it was. That
  covers the Barrow King, the Mound Witch, the Cinder King, the Urn Mother,
  the Smoke Herald, the Bog King, the Moth-Mother, the Willow Wight, the
  Barrow Mammoth, the Skinwalker, the Mole King, the Brine Crab King, the
  Carrion Roc, the Frost Jarl, the Jade Corpse Lord, the Bone Thane, the
  Salt Mummy, the Root Witch, the Raven Queen, the Antlered One, the Trow
  King and the Finnman.
- **Older barrow floors are made afresh.** A barrow floor saved before this
  version is laid out the new way the next time anyone goes down to it, so
  its dead and its grave goods are back. (Its old layout no longer matches
  the new plan of the floor, its stairs included, so it can't be kept.)
  Other kinds of old place keep their floors as they were.

## Round 96: The mine, made over

The second of the dungeon overhauls. The mine is a working that fell in
with its last shift still down it: timbered drifts and cut benches, rails
along the main way, lamps where the miners hung them, and the bad air
pooled in the dead ends. It's narrow and dark, with drops and ledges, and
the dead in it are still at work.

- **Rooms a mine has.** Mine floors are laid out by the mine's own
  architect (see `src/world/deeps/mine.js`):
  - **The old workings.** A hall worked out room-and-pillar, the pillars
    left standing to hold the roof, ore heaped, a cart left where it
    stood, and the shift still wandering it.
  - **The stope.** The face being worked, cut back in benches with steps
    up them. A rich seam shows in the rock. The shift is still at it: you
    hear their picks before you see them.
  - **The sump.** A flooded pit with boards laid over it and a strongbox at
    the bottom. Work the pump at its edge and the water drains, and
    whatever was down in it comes up.
  - **The powder store.** Kegs, a nest of blast beetles, a chest of
    dynamite, and a cracked prop holding the roof up over all of it.
  - **The bunkroom.** Bunks, a cold stove, miners resting where they lay
    down, and a letter on a bunk that was never sent.
  - **The foreman's office** (first floor). The survey table with the
    foreman's ledger, the pay chest, the company's notice.
  - **The shaft.** A ledge two high up the rock with a ladder to it, and
    something left on the ledge.
  - **The gas drift.** A drift full of firedamp.
  - **The cave-in.** Half the room under a fall of rock, cracked props
    round its edge, the trapped shift's note scratched on a lamp-tin. What's
    under the fall digs out when you come near.
  - **The breakthrough** (bottom floor). The cave the deep drift broke
    into, that nobody dug: glowing caps, and crawlers' eggs in rows.
- **The pithead.** The headframe over the shaft, the tally board with the
  tags of the ones who never came up, the shaft bell, a rack of tools.
- **Firedamp.** The gas pools in dead-end drifts. Breathing it doesn't
  hurt you, but any open flame lights it, and then the whole pocket goes up
  at once, the flame running through it from where it caught. A torch in
  your hand lights it. A **lantern** doesn't: it's a safety lamp, and its
  flame only burns tall and blue in the gas. You get a warning the first
  time you come near it. Fire, a blast, dynamite, a blast beetle and a lost
  miner's lamp all light it too.
- **Cracked props.** A blast or a heavy blow near one, or an axe taken to
  it, and the roof round it comes down after a creak and a fall of dust.
- **The cart run.** A drift choked with fall, rails leading from it to an
  ore cart, and points halfway along with a spur off to one side. Push the
  cart. If the points are thrown right it runs down the line, hits
  anything in its way, and smashes through the fall to what the trapped
  shift left behind. If they're thrown wrong it runs off down the spur, and
  you have to haul it back. Which way they should go is in the surveyor's
  notes.
- **The chalk cross.** Somewhere on a floor the miners sealed up their
  richest pocket behind a thin face of rock and chalked a cross on it.
  Break it open.
- **The shaft bell.** Ring it and every lost miner on the floor comes to
  it, which can draw them out of your way. They ring it too.
- **Lore from the world about it.** What's written in a mine is made from
  its own history: what it was dug for, the company that owned it, the
  foreman, the town that sent its people down, the year it fell in and how
  many it kept, and what the deep shift broke into (which matches the
  master waiting at the bottom). Read the tally board, the headframe's
  plate, the ledger, the letter, the notice, the survey and the lamp-tins.
- **The mine's own, made to fight together, and against each other:**
  - **Lost Miners**: the shift that never came up, with pick and lamp.
    When one sees you, it knocks on the rock for its shift and all of them
    near it come, or it runs for the shaft bell and brings the whole floor.
    Its lamp lights any firedamp it walks into, with you in it or not.
    When it falls, the lamp sets the floor alight where it lies.
  - **Blast Beetles**: fat black beetles full of the blasting powder
    they've been eating. Close to you, one lights itself and goes off.
    Strike one and it curls up and rolls away from the blow with its fuse
    lit, so knock it into the others. Anything caught in a beetle's blast
    sets off the next. They come for a naked flame from further off.
  - **Firedamp**: the gas, drifting of itself. It leaves a trail of
    firedamp behind it, and its touch chokes you (slowed and out of
    breath). Burst it and it leaves a cloud of gas; bring a flame near it
    and it goes off, lighting its trail.
  - **Knockers**: the little grey folk who were friends of the miners.
    They aren't hostile. They knock where the rock is hollow, where the
    roof is bad and where the air is wrong. Hurt one and the roof comes
    down on you.
  - Crawlers hatch from the eggs at the breakthrough when you come near.
- **Every mine master redrawn by hand, all 23 of them.** Each one was
  painted pixel by pixel, from silhouette to palette, shading, outline and
  highlights. The wyrms now have curved ring segments and lipped mouths, the
  golems are built of bevelled, fitted stones, and the crabs have jointed
  claws. Each moves as before: necks sway, jaws open, arms and claws swing,
  and what they give off stays where it was. That covers the Deep Worm, the
  Glass Wyrm, the Lamprey Queen, the Silver Wyrm, the Great Centipede, the
  Salt Wyrm, the Glowworm Queen, the Ninth Wyrm, the Deep Golem, the
  Turquoise Golem, the Rune Golem, the Storm Giant, the Crystal Matriarch,
  the Stack Crab, Foreman Gask, the Iron Legate, the Brood Mother, the Gas
  Bloat, the Oil Bloat, the Magma Tender, the Bellows Golem, the Spore
  Colossus and the Scrimshaw Horror.
- **Older mine floors are made afresh.** A mine floor saved before this
  version is laid out the new way the next time anyone goes down to it.

## Round 97: The crypt, made over

The third of the dungeon overhauls. The crypt is the undercroft of a
temple, raised over a saint's bones. For generations an order of keepers
buried the town's dead in it and kept the **vigil**: candles that never
went out, so that the dead would sleep. Then the water came up through the
floor, the candles guttered, and the dead woke. It's built of pale dressed
stone in courses, with carved pilasters, ledger slabs over graves, marble
down the nave and the niches of the dead in every wall. The halls are
large, with many smaller rooms opening off them, and there is little up
and down: a chancel a step up, the drowned undercroft a step down.

- **The vigil.** Vigil candles stand by the tombs and among the dead.
  While a candle burns, the dead near it sleep: they won't wake as you walk
  past, only if you're right on them or you strike them. When a candle goes
  out, the dead near it get up and its tombs open. The risen in a burning
  candle's light are **hushed**: slow, and their blows weak. Hold a torch
  or a lantern and use a snuffed candle to light it again.
- **Rooms a crypt has.** Crypt floors are laid out by the crypt's own
  architect (see `src/world/deeps/crypt.js`):
  - **The nave.** The great hall: two rows of pillars, marble down the
    middle with vigil candles along it, tombs in the aisles, and at its end
    the chancel a step up, with the altar, the choir stalls and the cantor.
  - **The chapels.** An altar against the back wall with candles either
    side, a prayer desk before it, and a saint in stone, someone's tomb, or
    both. A great chapel is walled into smaller chapels down each side,
    each with its own tomb, saint or altar.
  - **The donors' chapel.** The benefactors' tombs in a row, each effigy
    laid its own way (with a sword, with a book, hands joined, with a
    crozier). One of them was buried with the altar's gilt chalice. The
    Register says how that donor lies. Open the right tomb and the chalice
    is yours; open a wrong one and its knight climbs out.
  - **The loculi.** A long gallery with the dead shelved in niches up both
    walls, two tiers of them, some sealed with lettered slabs. Candles burn
    down the middle and skeletons lie in the niches. Here and there a flag
    is cracked over the void.
  - **The ossuary.** Walls of stacked bones and skulls, heaps of them down
    the middle, the dead stirring in them, and the sexton who keeps them.
  - **The undercroft.** The lower crypt, drowned: black water a step down,
    a causeway of grave slabs through it with candles along it, tombs
    standing in the water, the drowned in it, and a chest gone under.
  - **The cells.** The keepers' dormitory: a walk down the middle, cells
    off it either side, a cot in each. A letter that was never sent lies on
    one cot, the vigil rota on another.
  - **The scriptorium** (first floor). The Register of the dead on its
    lectern, shelves of the order's books, a desk.
  - **The vigil chapel.** Candles round its walls, every one of them out,
    a saint in the middle, and an iron grille in one wall. Light every
    candle and the grille lifts. The Register says how many lights it keeps.
  - **The light well.** Daylight down a grate from the churchyard above,
    ferns growing in it, and the paupers buried in its earth under their
    grave-boards. The dead won't stand in daylight: knocked into it, they
    burn.
  - **The sacristy.** Vestment presses and the plate chest.
  - **The reliquary** (bottom floor). The saint's bones in a gilt casket on
    a dais, candles at its four corners, and the tombs of those who asked
    to lie near the saint. Take the bones (a **Saint's Relic**, worth a
    great deal to any temple) and the vigil goes with them: every candle
    on the floor goes out, one after another out from where you stand.
- **The penitent's walk.** On most floors a pale ghost goes from chapel to
  chapel, kneeling at each, and waits for you to follow. Where it kneels
  last there's a loose flag. Lift it: there's a hollow under it, and a
  casket. Strike the penitent and it's gone with a wail, and the candles
  near you go out.
- **Cracked flags.** A cracked flag gives way under you, or under anything
  heavy, into the water under the floor. An entombed knight lured onto one
  goes through and is stuck a while.
- **Lore from the world about it.** What's written in a crypt is made from
  its own history: the god its temple was raised to (the one the town near
  it keeps), the saint whose bones it was built over, the order that kept
  the vigil, its prior, the year the water came, and the names of the
  town's dead in the Register. Read the altars, the saints, the Register,
  the keepers' letters and rota, the grave-boards, the reliquary and the
  last page left in the master's hall.
- **The crypt's own, made to fight together:**
  - **The Entombed**: a knight out of their tomb, in mail, with the
    order's lamp on a heater shield. Slow and heavy, and the shield turns
    most of what comes at them from the front.
  - **The Mourner**: a tall shade veiled in black crepe. It wants no fight:
    it slips past you to the vigil candles and pinches them out, and
    wherever it's been the dead get up. Its touch is cold and slows you.
  - **The Sexton**: the gravedigger, with spade and sack. Where one of the
    crypt's dead falls its bones lie a while, and the sexton goes and
    gathers them and they get up again (not in a burning candle's light).
  - **The Cantor**: still at the office. While it sings, the dead near it
    take half the hurt; with two singing, their wounds close too. Strike
    the cantor and the hymn breaks off for a while.
  - **The Penitent**: the pale ghost of the walk. It never fights.
- **The crypt's masters, painted by hand.** All twenty-three of them, every
  pixel placed: the Drowned Priest swollen in his dripping hood with the
  reliquary's flail; the Hollow Saint with the light where her face was;
  the Obsidian Abbess with her panes of black glass turning round her; the
  Kiln Priest and his censer of coals; the Pale Vestal's fire-bowl; the
  Whale Priest in his whale-skull mask; the Salt Bride weeping in her lace;
  the Selkie Widow with her sealskin found again; the Rune Witch and her
  burning runestone; the Lantern Lord under his toadstool cap, his lantern
  swinging from his crook; the Hollow King's empty armour, mist at every
  joint; the Lamplighter with his pole and lantern; the Ossuary Horror and
  its beating heart; the Vitrified Horror's eyes in the glass; the Drowned
  Choir, whose mouths glow when they sing; the gold-mended Marble
  Colossus; the Nine-Tailed Fox and its fan of tails; the Hungry Ghost and
  the Banshee; the six-winged Flamingo Seraph; the Moth Queen; the Kraken's
  Spawn; and the Drowned Bell with weed swaying off its lip.
- **Older crypt floors are made afresh.** A crypt floor saved before this
  version is laid out the new way the next time anyone goes down to it.

## Round 98: The holdout, made over

The fourth of the dungeon overhauls. A holdout is a set of caves a band of
outlaws took for a hold when the watch drove them off the road, and has
lived in ever since. It isn't a ruin: it's lived in, and loud with it.
There's smoke under the roof, the spit turning, dice, dogs and a cask on
the go. Rooms are walled off out of the cave with palisade logs and boards
torn off the wagons they robbed, and almost everything in them is stolen.
It's cramped and up-and-down: archers above you on their scaffolds, a
crack in the floor with a rope bridge over it, pits under hides.

- **The alarm.** The gang wake as one when they're roused: a lookout's
  horn, a gong struck, tin bells on a tripwire, or a plunder crate prised
  open nearby. Everyone of the gang in earshot comes for you at once. Go
  quietly and you can take them a room at a time.
- **Rooms a holdout has.** Holdout floors are laid out by the holdout's
  own architect (see `src/world/deeps/holdout.js`):
  - **The way in.** A roomy cave, the WANTED bill for the chief nailed up
    on the first floor (someone has drawn on it).
  - **The mess.** One long table down the middle (or two, end to end),
    benches either side, the spit turning over its fire at the end, casks,
    dice on a barrel, and the gang's articles nailed to the wall. The gang
    sit at their ease: one brawl the moment they're up.
  - **The bunks.** Bunks against the walls, bedrolls and straw between, a
    footlocker with a letter home in it that was never sent, and most of
    the gang asleep. Sometimes a gong. With room enough the bunks are a
    great hall walled into quarters.
  - **The watch.** A scaffold two high along the back wall with a ladder
    up to it; the lookout on it with the archers; a barricade across the
    room with a gap in it, caltrops strewn in front, the gong, and the
    watch rota.
  - **The kennel.** Pens of fence along the back wall, straw, gnawed bones,
    meat on the hooks; the dogs, and their master.
  - **The armory.** Racks of stolen arms, stands of stolen armour, the
    grindstone, a keg or two by the door, and the bruiser who keeps it.
  - **The cells** (first floor). Barred cells along the back wall, each
    with its own door; captives in some, bones in the others; the jailer,
    who has the keys; a ransom letter on the jailer's locker.
  - **The store** (first floor). Crates of plunder stacked about the walls,
    each branded with its merchant house's mark (a star, a wheel, a fish, a
    tree), with cloth, sacks and a smashed wagon. The quartermaster's
    ledger says which brand the strongbox money went into. There is only
    one crate with that brand: open it and the take is yours. Prise a
    wrong one open and the lid shrieks off its nails and wakes whoever is
    dozing near. Behind a **false wall** of painted canvas is the gang's
    stash; a draught gives it away.
  - **The kitchen.** The cauldron on its fire, the butcher's block, the
    meat, a cask, and the cook; a dog after the scraps.
  - **The powder hole.** Kegs against the walls in twos and threes and a
    trail of black powder spilt from them toward the door. Hold a torch or
    a lantern and use the trail to light it: it burns all the way back and
    the kegs go up, with whoever is standing by them.
  - **The crack** (deeper down). A cleft across the cave floor, a step
    down and staked at its foot, a rope bridge over it, archers on the far
    side, and deeper down a bruiser at the bridge.
  - **The chief's hall** (bottom floor). The throne of loot at the far end
    with a rug laid to it, the raid map, the chief's own book, banners,
    kegs and lanterns.
- **Traps of the gang's own.** Tripwires strung with tin bells across the
  passages outside the rooms; hides pegged over staked pits (anything
  heavy chasing you goes in too); caltrops at the chokes, which hurt and
  slow you. Landing on stakes, or being thrown onto them, hurts every time.
- **The captives.** Open a cell with the jailer's keys (kill the jailer
  for them) or a lockpick and the captive follows you. The gang go for
  them before you. Bring them back to the way you came in and they're
  away up the tunnel, pressing a few coins on you, and they tell you
  where the stash is: after that its false wall gleams.
- **Lore from the world about it.** What's written in a holdout is made
  from its own history and the towns it robs: the band that took the caves
  (its founder, the year), the gang it is now and its chief (the master
  below), the town that wants them hanged and the road between it and the
  next, the merchant houses they've robbed, the captives they hold and
  where they're from. Read the wanted bill, the articles, the watch rota,
  the letters home, the ransom letter, the ledger, the raid map and the
  chief's book.
- **The holdout's own, made to fight together:**
  - **The Lookout**: up on the scaffold with a spyglass. It sees you far
    off and **marks** you (a red tick over your head). While you're marked
    the archers shoot from further off and their arrows follow you
    wherever you step. The first time it sees you it sounds its horn and
    the whole holdout hears. Kill it and the mark goes.
  - **The Houndmaster**: keeps behind his dogs. His whistle sends them in
    to latch on; struck, he whips them into a frenzy. Killed, his dogs go
    wild and turn on whatever is nearest, his gang included.
  - **The War Hound**: a mastiff, fast. Set on by its master it lunges and
    latches on, holding you a moment for the knives.
  - **The Bruiser**: huge, with a caravan's door for a shield that turns
    most of what comes at it from the front. It charges in a straight line
    and throws you back (into the crack, onto the stakes, into the
    caltrops), and it kicks the powder kegs about the place rolling at
    you; a keg bursts on whatever it meets, the gang's own included.
  - **The Captive**: shackled in the cells. Never fights, and your blows
    never touch them.
- **The holdout's chiefs, painted by hand.** All twenty-three of them
  (the Twins are two), every pixel placed: the Warlord, black-bearded
  under his spiked helm, a red tabard with the gang's black hand over
  stolen plate, his great axe raised; the Twins, red-haired and alike as
  two coins, one in plate with a war-hammer, one in studded leather with
  his knives; Mother Nettle the Poisoner, bent in her green hood, her
  phials across her, her knife dripping; the Ash Reaver's crest of red
  horsehair and three-headed flail; the Bombard Queen's goggles, bandana
  and bomb-tipped crossbow; the Chained Drake on its chain, fire in its
  jaw; Sharktooth's tricorn, tarred beard and harpoon; the Pearl Queen's
  shell crown; the Smugglers' Kraken under a snagged net; the Deserter
  General in dented bronze with his old wound; the legion's War Eagle,
  still collared in gilt; the Bandit Khan's fox-fur hat, scale coat and
  horse-tail standard; the Thunderbird with lightning in its wings; the
  Harpoon Queen in oiled hide; the Bull Walrus and its chipped tusks; the
  Salt Doge with his ledger; the Lagoon Hydra's three heads; the Burrow
  Baron's plum velvet and gilt mattock; the Cave Bear; the Fey Reaver,
  pale silver, her cold-iron blade edged with frost; the White Hart's
  glowing antlers; the Wrecker with his lantern and hook; and the Storm
  Petrel.
- **Fixes along the way.** The ladders up to the ledges in a mine's shafts
  were being cleared away when the floor was finished (they are kept now),
  and a ledge split by a doorway is never left with half of it out of
  reach. A holdout's floor no longer repeats a little bone every fourth
  pace.

## Round 99: The Kavorent, made over

The fifth of the dungeon overhauls. A Kavorent ruin is the deep a precise,
vanished people built to leave their bodies in: they lay down in pods in
its cradle halls and went up the conduits into the Choir, to wait out the
long count together. It isn't a ruin, mostly. It's still running:
polished alloy seamed with cold light, inlaid floors, a hum under
everything, halls far bigger than they need to be, sentinels twice your
height, and constructs keeping it all exactly as it was. Its floors are
wide and many-roomed with little up and down: daises two steps up, a
gallery along a hall's side, channels sunk in the floor.

- **Drawn afresh.** Every Kavorent tile and thing is painted by hand,
  around cyan, so each floor's own ruin-light (cyan, violet, amber,
  verdant, crimson, pale) still turns it:
  - **The walls.** A precise panel with its cap bevelled, a recessed
    panel, and a seam of cold light at the same height all round a room;
    faces with a column of glyphs, a vent, or failed and cracked. There is
    a wall of the sleepers' names, and viewports onto the works behind.
  - **The floors.** Polished plates with a single seam, some halved, some
    with their fixings showing. There is the hall's inlay (a runner of
    framed medallions), a grate over a channel, the dais and its steps, a
    bed of live cables, the lift's pad, and fallen alloy.
  - **The things set about.** The sleepers' pods (sealed, open and empty,
    or broken from inside), a construct's cradle, the orrery, glyph
    pillars, the memory well, a railing, a coolant tank, the sentinel
    lens, sealed crates and the Choir's crystal. The old sentinels,
    monoliths, light-screens, consoles, caches, lamps, pylons, mending
    springs, conduits, husks, vents and power nodes are all repainted.
- **Rooms a Kavorent floor has.** Its floors are laid out by its own
  architect (see `src/world/deeps/kavorent.js`), beside its old rooms (the
  pillared halls, labs, archives, hangars, the reactor's node ring, the
  console and its plates, the sequence of plates, the emitters' gallery,
  the fallen rooms, the foundry and its Prime, the vaults), and more of
  what each floor was for:
  - **The cradle.** The sleepers' hall, on every floor but its master's.
    Rows of pods stand on a dais along the back wall, most of them sealed,
    some open and empty, one broken from inside. The wall behind them is
    the wall of their names, and a runner of inlay leads up to the steps.
    A conductor and its drones keep the choir.
  - **The concourse.** A long hall with a gallery a step up along its back
    wall behind a rail. What's up there shoots down at you. A sentinel
    stands at its end.
  - **The orrery.** The great model of the rings round the spire, turning,
    with a ring of inlay round it and consoles about it.
  - **The repair bay.** Construct cradles along the wall, a construct
    stood dormant before each one (they wake as one when you come close).
    There are crates of parts, a tank, the work log, and a reclaimer at
    its scrap.
  - **The conduit spine.** A channel sunk down the hall's length, full of
    live cables, with grates across it every few paces and viewports onto
    the works. Conductors keep it.
  - **The memory well.** A shaft of light out of the floor with three
    glyph pillars before it. Turn each pillar to the glyph its console
    shows. Set right, the well gives back what it keeps. Set all wrong, it
    pulses and wakes what's near.
- **Its works.**
  - **Sentinel lenses** stand by the doors. Walk into a lens's sight and
    its eye burns red, and every construct near wakes and comes for you.
    A while later it goes back to watching. Break it and it's blind.
  - **The live cables.** Step down among them and they bite.
  - **The well's console** is dark until the archivist comes by on its
    round (or falls), and then shows the three glyphs in order.
- **What's written there.** Every ruin is one Cadence of the Kavorent,
  with its own name, its founder, and how many lie sleeping in it, and
  every one has gone wrong its own way: the count stalled, a sleeper woke,
  the blight got into the conduits, people from above dug in, or the
  Choir went quiet. The town above remembers it as something else ("the
  humming hill"). Its papers come from all of that (see
  `src/world/deeps/kavlore.js`): each sleeper's plate, the wall of names,
  the orrery's plaque, a construct's work log, the warnings on the
  consoles, a digger from above who got as far as the way in, the one who
  woke, the well's glyphs, and the master's hall.
- **Its new constructs**, each painted by hand and made to work with the
  old ones:
  - **The Conductor**: a floating pylon that draws an arc between itself
    and the nearest of its kind and holds it. Whoever crosses the line is
    shocked and held a moment. Strung between two wardens it walls a
    doorway; strung to a golem, the line sweeps the hall as the golem
    walks. Over the live cables it burns hotter.
  - **The Prism**: a crystal of the Choir turning in a cage. A drone's
    light sent into it comes out of it at you, from somewhere you weren't
    watching. A shot that strikes it (an arrow, a bolt, a spell) is turned
    back on whoever loosed it. Only a blade up close will do.
  - **The Reclaimer**: a low scavenger with a hopper of scrap on its back.
    It goes to the wreck of whatever construct you've broken (or an old
    husk lying about) and builds an arc mite out of it, and with its hopper
    full it shrugs off blows. Kill it first, or the fight never ends.
  - **The Archivist**: walks from console to console keeping the record,
    and never fights. Strike it and it sounds the alarm and flees.
- **Its four masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Overseer.** A great banded sphere: an outer band of riveted
    armour, a ring of polished plates, and a dark bezel where its red eye
    burns. Eight seams of light run out from the eye, lit two at a time,
    and a ring of lights chases round it. It has a crest of fins tipped
    with light and an emitter slung beneath. The shards of its shield
    still wheel round it.
  - **The Crucible.** A squat engine on four piston legs, the back pair
    in shadow. A banded drum sits in its housing, open on molten metal
    whose crust drifts, with a spout to pour by. Fire burns behind the
    bars in its belly, gauges sit on its flanks, and two sooted stacks
    stand behind it. As it heats, the drum's foot goes red; then the
    whole drum glows and the gauges' needles climb. Spent, it stands
    frosted with rime. Its hammers glow or frost along with it.
  - **The Condenser.** A coil tapering to a point, hanging in the air and
    bobbing. Its bands carry a chasing light, rime crusts them and
    icicles hang beneath. A crown of storm cloud churns over it, and
    lightning forks inside the cloud. Its lens blazes as it winds up a
    blow. Its three vanes turn round it.
  - **The Prime.** Great facets of violet stone, chipped at the corners,
    over a core of fire held in a ring of alloy. Cold light runs in the
    seams between the plates, and Kavorent glyphs are cut in its flanks.
    Its visor slit burns, and turns white as it winds up a blow. It walks
    on legs of stone. Its fists are anvils, and its shoulder-stones float
    off it on their own.

## Round 100: The Wildwood Hollow, made over

The sixth of the dungeon overhauls. Every other deep was dug or built; a
Wildwood Hollow was grown. It is the hollow under the oldest trees near a
town on Thessa, and it belongs to someone (the Green Lady, the
Oak-Father, the Antlered One, the Briar Maid, Old Hob of the Wood). The
town stopped going in long ago, because what goes in is kept. It should
be the most beautiful place you go under the ground: soft moss, ferns,
glowcaps lighting the dark green and gold, pollen drifting, a shaft of
real daylight falling through the roots. Then it's wrong. The roots have
faces. There are people in the walls. There's milk in a bowl, and a ring
of toadstools nobody should step in. Its floors are cramped and layered:
round hollows joined by root tunnels, banks a step or two up held by
roots, dells sunk a step.

- **Drawn afresh.** Every Hollow tile and thing is painted by hand:
  - **The walls.** Living root over dark earth, the strands fine and many,
    with dim roots across the tops. Faces with shelves of glowing fungus,
    bare earth, a knot, the Green Man cut in the root, one of the Kept
    grown into the bark, and a door of living roots.
  - **The floors.** Soft moss, leaf litter, a path worn through the moss,
    the Keepers' mossy flags, sunk leaf-mould, a bank of earth and its
    root-steps, and a bed of turned earth in the daylight. Roots and snare
    roots lie across the floor.
  - **The things set about.** Glowcaps, toadstools, ferns, bluebells,
    hanging root curtains, the rag-root, the offering stone and its bowl,
    antler-posts hung with bone chimes, the rule-stone, the Kept, puffballs,
    a hornets' nest, fallen logs, a notched stump, a dead camp, the shaft
    of daylight, the sun-seed's pod and its sprout, roots grown up a bank
    as a ladder, and mossy boulders.
- **Rooms a Hollow has.** Its floors are laid out by its own architect
  (see `src/world/deeps/grove.js`), beside its old rooms (the glade, the
  thicket, the burrow, the spring, the collapsed room, the shrine, the
  trapped and treasure rooms, which are now set about with the Hollow's
  own things):
  - **The hollow.** The inside of a great trunk, with a bank round its
    back half climbed by root-steps, root pillars, and things kept up on
    the bank.
  - **The rootway.** A long passage under hanging roots, with snare roots
    across it and a delver under the floor. The wolves hunt it.
  - **The dell.** A sunk bowl of leaf-mould with water at its heart, a
    drowsebloom on its rim, thornlings in it, and a delver under it.
  - **The keepers' shrine.** The Keepers' flags, the Green Man, the
    rule-stone, antler-posts, and the offering stone with its hob. Behind
    a door of living roots, what they keep.
  - **The hall of the Kept.** The people of the town grown into its walls,
    each named. Some stand out from the wall, and one or two of those are
    awake.
  - **The sunwell.** A shaft of daylight falls onto a bed of earth in
    front of a bank two high, with a chest on top that you can't reach.
  - **The woodcutters' camp.** A notched stump, a dead fire and bedroll, a
    fallen log, a hornets' nest overhead, and thornlings.
  - **The ring's glade.** A glade with an old ring of toadstools has a
    glade of its own, sealed off from the rest of the floor, with a chest,
    glowcaps and bluebells in it.
- **Its works.**
  - **The ring.** Step inside a ring of toadstools and the light goes
    green and strange, and you're in its sealed glade. Step on its
    toadstools there and you're put back. Break a toadstool of a ring and
    the wood takes it ill: thorns come up round you.
  - **The offering stone.** Leave it something to eat (whatever food
    you've got) and the hob nods to you, and the roots in the wall draw
    back from what they keep.
  - **The hob.** The Hollow's little housekeeper, in a cap of bark. It
    never fights. Strike it, and the whole wood turns on you: everything
    on the floor wakes and comes.
  - **The sun-seed.** Its pod lies somewhere else on the floor. Plant it
    in the shaft of daylight and it grows, in a few seconds, into roots
    that climb the bank like a ladder.
  - **Snare roots** catch whoever steps on them for a moment, and whatever
    is sleeping near comes to see.
  - **Puffballs** burst in a cloud of drowsy spores when trodden on or
    struck. In it you're slow.
  - **The hornets' nest.** Break it and the swarm goes after whoever is
    nearest: you, or whatever you led under it.
  - What's been done (the bowl filled, the seed grown, the pod taken, the
    puffballs burst) stays done when you come back to the floor.
- **What's written there.** Every Hollow has its owner, the rule the town
  broke (the milk stopped being left, a child stepped in the ring, a
  woodcutter's axe bit a living root, someone answered when it called
  their name, someone brought fire in), the Keepers' rules cut in stone
  (the broken one always among them), and the town above. Its papers come
  from all of that (see `src/world/deeps/grovelore.js`): the rule-stone,
  each of the Kept by name and year, the first of the Kept that the town
  remembers, the rag-root's wishes, the Green Man, the woodcutter's stump
  notched in sevens, a dead camp, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the thornlings, wolves, moths and wisps stay):
  - **The Woodwose**: one of the Kept, woken: a hunched figure of bark and
    moss, with twig antlers and a light of fungus in its chest. Some step
    out of the wall as you pass. Slow and heavy, it mends on the moss.
    Badly hurt, it roots: feet planted, blows landing a third as hard,
    briars bursting up round it, mending.
  - **The Drowsebloom**: a great drooping flower, rooted. It opens to puff
    a cloud of drowsy pollen round it, then shuts up tight (half as hard
    to hurt). The wood's own don't mind the pollen.
  - **The Glimmer**: a mote of gold with a tail. It never fights. It rides
    whichever of the wood is hurt worst, mending it and making it quick.
    Struck, it blinks away to another. Two blows and it's out, so kill
    the glimmers first or the fight runs on.
  - **The Delver**: blind, part mole and part root. It goes under the
    floor (a heave of earth the only sign) and bursts up under you,
    throwing you aside: into the pollen, the briars, a snare (which
    catches you). Up, it's slow and soft, and goes back under before long.
  - **The Hob** (see above).
  - Together: a delver throws you into the drowsebloom's cloud while the
    thornlings snag you; a glimmer makes a rooted woodwose quick and
    mends it; a woodwose rooted in a doorway is a wall the thornlings
    fight from behind; and the wolves run you down while the pollen has
    you.
- **Its three masters, painted by hand.** Each was painted one pixel at
  a time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Thorn Queen.** She was a girl from the town who stepped in the
    ring. Tall now, and still: her skin the pale green of new bark,
    cracked at the cheek; her hair a fall of dark leaves to her waist; a
    crown of thorns with three roses in it; rose-red eyes. Her gown is the
    rose itself: a crimson velvet bodice, and a skirt of petals tier over
    tier, each curling at its edge, briars climbing it with roses open on
    them. At her wrist is a ribbon, blue once, faded nearly grey. Her
    staff is a twisted briar that flowers in a great red rose.
  - **The Elder Stag.** The wood's own king, grey with age: a hump of
    muscle at the withers, a pale ruff, shag at the belly, long dark legs
    and pale split hooves. A mantle of moss grows on its back with ferns
    and glowcaps in it. It has a long grey face, green eyes under a heavy
    brow, and antlers like a dead tree, with moss hanging off them in
    strands.
  - **The Hollow Oak.** The oldest tree, walking on its roots. Its bark
    is deep-furrowed, with moss on its shoulders, ivy up one side and
    shelves of fungus on the other. Its face is the hollow age has made in
    it: knotholes for eyes with a green light in each, gold as it winds
    up, under a heavy brow; a burl for a nose; and the hollow itself for a
    mouth, roots across it like teeth, a bone and a coin in the dark
    behind. Its arms are great boughs, the near one ending in a hand of
    twigs. Its crown turns with the seasons: blossom in spring, green
    with hanging moss in summer, fire in autumn, and in winter bare boughs
    under snow, with frost on its bark, icicles from its brow, and its
    eyes gone ice-blue.
- **Fixes.** The sun-seed's shaft of daylight was cleared off most floors
  as they were finished; it stays now, and the leaf litter no longer
  covers its bed of earth. A snare or a puffball now catches you even if
  you walk straight over it. The key-holder of a Hollow is a woodwose now,
  not a skeleton captain.
- **Version 1.0.0.** Worlds from 0.99 load as before. Hollow floors you
  have already been on are laid out afresh the next time you go down.

## Round 101: The Kiln-Deep, made over

The seventh of the dungeon overhauls. A Kiln-Deep is the great forge the
Kiln-Kings of Kharos dug into the mountain. At the last they sealed it
with their smiths still inside, so no lesser hand would ever work its
fires, and the town above still hears the hammers. It should feel
monumental and built: straight lines, hard right angles, halls far bigger
than a person, doors twice your height. It is old but still burning: soot-black
basalt and fired brick, banded iron and dull brass, floors of iron
plate, worn flagstone, and grating over fire. It is lit from below, by the glow of
channels, grates and crucibles, with the roof lost in smoke. Its floors
are large and terraced: big halls with rooms off them, pits sunk a step
into the floor, iron gantries raised along a hall's side, and a flue with
a ladder up it.

- **Drawn afresh.** Every Kiln-Deep tile and thing is painted by hand:
  - **The walls.** Soot-black basalt in courses, with a flue, a band of
    riveted iron, the forge-song cut in relief, the smiths' tally, the
    guild-roll, a banded kiln-door, the stone guild-door with the guild's
    mark in bronze, and fired brick lining every pit.
  - **The floors.** Riveted iron plate, worn flags, grates over fire, coal,
    ash, brick, the iron gantry and its steps, and the casting mould (and
    the key mould in it).
  - **The things set about.** Anvils and the three singing anvils, the
    crucible and its lever, great bellows, trip-hammers, braziers, blade
    racks and stacks of ingots, coal heaps and a coal cart, steam vents,
    plinths for the masterworks, hanging chains, banners, the guild's
    tables and benches, a king's statue, slag, and the flue's ladder.
- **Rooms a Kiln-Deep has.** Its floors are laid out by its own architect
  (see `src/world/deeps/forge.js`), beside its old rooms (the smelter, the
  anvils, the slag heap and the rest, now set about with its own things):
  - **The great forge.** A hearth of grates over fire, bellows round it,
    anvils with ash-smiths at work, trip-hammers, and an iron gantry along
    the north wall with steps up to it.
  - **The casting pit.** A pouring platform raised over the floor with the
    crucible and its lever, a channel sunk in the floor, and the mould at
    its end.
  - **The quench hall.** Water troughs, steam vents, blade racks, and the
    quench-law on the wall. Iron wardens.
  - **The bellows room.** Great bellows, hot grates, coal, a bellowsback
    and the cinderlings it fans.
  - **The guild-hall.** Brick floor, the tally, the guild-roll, the song
    plaque, banners, long tables and benches with ash-smiths at rest, the
    three singing anvils, and the guild-door with its cache behind.
  - **The king's gallery.** Masterworks on plinths, the Great Work's
    pieces, the king's statue, behind a kiln-door. A warden keeps it.
  - **The coal store**, and **the flue**: a ladder up to a soot-ledge two
    high, with a chest on it.
- **Its works.**
  - **Trip-hammers** rise and fall on a beat and slam the tile in front of
    them, whoever's there. Time your crossing.
  - **Steam vents** hiss, then burst scalding steam on their rhythm.
  - **Hot grates** flare up every so often, and when a bellowsback breathes
    on them.
  - **The casting pit.** Haul the lever and the crucible tips: white
    metal runs down the channel (don't stand in it), floods the mould, and
    sets. In the mould is the kiln-key, which opens the gallery's
    kiln-door. (A floor with no casting pit has its kiln-door open.)
  - **The singing anvils.** Each rings its own note. Strike them in the
    order of the forge-song cut on the plaque and the guild-door opens on
    its cache. Strike them wrong and the ash-smiths look up from their
    work.
  - **The work.** The racks and stacks are the ash-smiths'. Break one and
    they turn on you.
  - What's been done (the metal poured, the key taken, the doors opened,
    the song sung) stays done when you come back to the floor.
- **What's written there.** Every Kiln-Deep has its founder and the year
  they sealed it, what went wrong (the sealing itself, the smiths'
  revolt, the great melt, the mountain's heart chained to feed it, the
  Great Work cursed), the Great Work it was making (a crown, a blade, a
  bell, a gate, a man of iron), its forge-song, and the town above. Its
  papers come from all of that (see `src/world/deeps/forgelore.js`): the
  sealing, the song plaque, the tally and where it stops, the guild-roll,
  the quench-law, a smith's last letter home, the Great Work and the
  masterworks, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the slag crabs, cinderlings, magma slugs, glasshides and forge
  hounds stay):
  - **The Ash-Smith**: one of the sealed smiths, burnt to ash in the shape
    of a man, with a leather apron and a hammer. It pays you no mind
    unless you strike it or rob its racks. At an anvil, every blow of its
    hammer mends the iron near it: wardens, hounds, bellowsbacks. It
    falls in a cloud of choking ash.
  - **The Bellowsback**: a squat construct with a great bellows on its
    back. Lined up with you, it draws in and breathes a gust down the line
    that throws you back, and fans the fire: a cinderling in it is
    stoked (its fire hotter and wider), and a grate flares.
  - **The Iron Warden**: riveted plate, slow. Cold iron: blows land a
    third as hard. Through fire it goes red-hot: it burns you when it
    strikes, but blows land true. Quenched while hot (in a trough, in the
    steam), it goes brittle and blows land double.
  - Together: a bellowsback stokes the cinderlings, then throws you
    through their fire, or under a trip-hammer; an ash-smith at its anvil
    mends the wardens and hounds you're fighting; and a magma slug's trail
    heats a warden red, while the steam vent beside it can make it brittle.
- **Its three masters, painted by hand.** Each was painted one pixel at
  a time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Kiln-King.** The king who sealed the forge, come down at the last
    to finish the Great Work himself. He is broad as a door, in black plate he forged
    himself, under a scorched leather apron burnt through at the hem, with a
    gold-buckled belt. His mane and great forked beard are the colour of flame,
    braided, with iron rings in the braids. His eyes are coals under a brow like an
    anvil's heel, and his gold crown has a coal for its jewel. His forge
    hammer's striking faces still glow from the fire.
  - **The Slag Titan.** Everything the forge ever threw away, risen up
    and walking: a hunched ape of dross and clinker, glassy where it
    cooled fast, rust-stained where the iron in it bled, and shaded in broken facets
    like split stone. Its head is sunk low between its shoulders, with coals for
    eyes, a slab of underjaw, and molten drool. It goes on its knuckles,
    with a shackle still on one wrist. A broken blade juts from its hump, a
    chain is slung over its back, and a chimney of clinker smokes on its
    shoulders. Molten seams run through all of it. In its side the slag has
    split open on a fire, and in the fire is a dark lodestone. When the
    lodestone draws, it wakes blue-white, and every seam in the titan goes
    blue with it.
  - **The Molten Heart.** The mountain's own heart: fire under a crust
    cooled to plates of black-red rock, fire in every crack between them.
    Its great vessels are torn off short, open, with fire welling in them,
    and a band of iron is hammered round its middle, with rings where its
    chains are fast. It bleeds fire from its apex. It beats twice and rests: each beat
    swells it and turns its cracks white-hot, then it eases and dims.
- **Fixes.** Ash-smiths no longer flee as if hunted: a creature that's
  peaceful until provoked can now go about its own work (`calm` in its
  species). An ash-smith set at an anvil keeps to it. A Kiln-Deep's
  key-holder is an iron warden now, not a skeleton captain.
- **Version 1.1.0.** Worlds from 1.0 load as before. Kiln-Deep floors you
  have already been on are laid out afresh the next time you go down.

## Round 102: The Tide Grotto, made over

The eighth of the dungeon overhauls. A Tide Grotto is a sea-cave on
Myrrow. The stilt folk dived it for pearls, and prayed to the Tide-Mother
for the tide's mercy, leaving her the first pearl of every dive, until
something went wrong. It should feel full of wonder at first and then
full of dread as the sea comes back: wet black volcanic rock, the
high-water mark drawn along every wall in glowing algae, shell sand,
pools, coral and kelp, and the divers' boardwalks and nets left where
they were. The tide is what the place is about. It comes in over the
flats on a clock and goes out again, and what lives there lives by it.

- **Drawn afresh.** Every Tide Grotto tile and thing is painted by hand:
  - **The walls.** Black volcanic rock in strata, dry and salted above the
    tide line, glowing algae at it, and barnacles, mussels and weed below.
    Also mussel beds, coral grown up the rock, glowing algae, the divers'
    tide-marks, the shrine's wall of set shells, the sea-door, a moray's
    hole, and the stilt folk's carving of the Tide-Mother.
  - **The floors.** Shell sand, the wet sand of the flats, wet rock
    shelves, shingle, the sea-shrine's mosaic (shell laid in black rock
    in overlapping scales, with no seam between tiles), boardwalk planks
    on their stilts, and urchin beds.
  - **The things set about.** Kelp, red branching coral, an orange sea
    fan, brain coral and tube coral, glowing anemones, giant clams (shut,
    open, and open with a pearl), the shrine's scallops, nets, baskets, a
    tide-pole, the divers' bell, rope ladders, diving weights, an upturned
    hull, shell lanterns, blowholes, bones, cairns, driftwood, a fire ring
    and boulders.
- **Rooms a Tide Grotto has.** Its floors are laid out by its own
  architect (see `src/world/deeps/grotto.js`), beside its old rooms (the
  tidepool, the reef, the wreck and the rest, now set about with its own
  things, the coral thinned where they crowded it):
  - **The tidal flat.** Wet sand that floods, a channel sunk through it,
    rock shelves raised above it, drowned divers lying face down, jellies.
  - **The clam bed.** Giant clams, urchins between them, shrimpkin.
  - **The divers' camp.** A boardwalk with nets, baskets and weights, the
    tide-pole and the tide-marks (the divers' count, and where it stops),
    the carving and its law, a fire ring, and the bell.
  - **The sea-shrine.** The mosaic floor, the shell wall and its prayer,
    three scallops, lanterns, a cairn, and the sea-door.
  - **The blowhole.** A rock ledge two high with a chest on it, and the
    blowhole below it that throws you up there when the tide is in.
  - **The eel-run.** A long low way with kelp spaced along it, moray
    holes in its walls, and urchins underfoot.
  - **The glow-pool.** A deep pool lit by glowing algae and anemones,
    jellies drifting in it, and the bones of someone who stayed too long.
- **The tide.** It runs on a clock: low water, flood, high water, ebb.
  - At the flood the water comes in over the flats, tile by tile, deepest
    first. You wade slowly, and in the deep places you swim.
  - At high water the drowned divers rise and the blowholes spout. At low
    water the clams open and the jellies are left stranded on the sand.
  - The bells ring as the flood starts. Ring one yourself and it tells you
    how long you have.
  - **The clams.** Open at low water. Take the pearl off one, but sometimes
    it snaps shut on you and holds you.
  - **The sea-door.** Lay a pearl in each of the shrine's three scallops
    and the sea-door opens on its cache.
  - **Urchins** sting and slow whoever steps on them.
  - What's been done (the pearls taken, the pearls laid, the door opened)
    stays done when you come back to the floor.
- **What's written there.** Every Tide Grotto has its stilt folk, their
  town, what went wrong (the bell that stopped ringing, the Mother
  forgotten, the storm, greed for the great pearl, the sea-door opened),
  the law they kept, and its master. Its papers come from all of that
  (see `src/world/deeps/grottolore.js`): the carving and its law, the
  tide-marks, the tide-pole, the shell wall's prayer, a diver's log, the
  cairns, and the last word at the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the reef crabs and bog lurkers stay):
  - **The Drowned Diver.** One of the stilt folk's pearl divers, drowned
    and diving still. At low water it lies face down in the sand like the
    dead thing it is. The tide coming in raises it, and so does a blow. In
    the water it is quick, and its grab holds you under for a moment.
  - **The Moray.** It lives in a hole in the wall. Step into its line and
    it lunges out, bites, and drags you a step toward the wall (onto the
    urchins, into the channel). In its hole it's hard to hurt. Out and
    lunging, it's open.
  - **The Lantern Jelly.** It drifts and glows, and its sting stuns you
    for a moment. The tide carries it out over the flats; when the tide
    goes it is stranded where it lies, stinging whoever steps by. Burst,
    it leaves its stinging threads.
  - **The Shrimpkin.** Little cleaner shrimp, peaceful. They mend whatever
    is most hurt near them: the drowned you're fighting, or you. Struck,
    they scatter.
  - Together: a moray drags you into the channel just as the tide comes
    in, and the divers there are quick; a stranded jelly lies in the gap
    you'd step back into; and the shrimpkin keep mending the diver you
    almost had, unless you deal with them first (or let them mend you).
- **Its three masters, painted by hand.** Each was painted one pixel at
  a time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Tide-Mother.** A sea turtle as old as the reef. Her shell is a
    hill of plates: the ridge along her back, the great plates down her
    side, the little ones round the rim, ragged behind. They are dark
    olive with amber tortoiseshell, each ringed with its years and lit as
    a raised facet. The reef has grown on her: a red coral standing up off
    her back like a tree on a hill, an orange fan behind it, a glowing
    anemone, crusts of barnacles, weed, and kelp trailing off the back of
    her shell, swaying. Her head is heavy and hook-beaked, its scales
    dark, each rimmed in pale gold. Her eye is huge, old and gold, and
    weeps salt. Her flippers are great scaled paddles with a claw on the
    leading edge. The light of the water plays along her undersides. When
    she spins across the grotto she is drawn into her shell.
  - **The Abyssal Clam.** A giant clam the size of a boat, half sunk in
    the sand. Its two valves are chalk-white and thrown into great folds,
    frilled along each crest, stained rust in the grooves and crusted with
    pink coralline and weed. Their lips meet in deep interlocking teeth
    like a jaw, with dark flesh showing in the gaps. Prised open, its
    upper valve lifts on its hinge, and its mantle bulges out between:
    blue going to violet, iridescent, frilled, with glowing green-gold
    eye-spots, and the great pearl glowing on it.
  - **The Coral Colossus.** The reef grew over the drowned and their
    boats until one day it stood up. It is a hunched hulk of blue-black
    reef rock, shaded in broken facets, its head sunk low with two
    coral-red eyes in a crevice (white when it winds up). Red coral
    branches off its shoulders like antlers, with an orange fan and purple
    tube coral on its back, brain coral on its flanks, and barnacles and
    weed. In its chest the reef never closed: in the hollow are the ribs
    of a drowned diver, with glowing anemones grown in them. A boat's
    planks are sunk in its belly, and its near arm has grown round a
    ship's anchor, the flukes hooked out under its fist.
- **Fixes.**
  - The Abyssal Clam's upper shell opened downward into its own lower
    shell. It now lifts on its hinge.
  - A creature can be laid out lying down (a drowned diver face down in
    the sand), or in a hole in the wall (a moray).
  - The tide water is drained before a floor is saved, so a saved floor
    never keeps the sea in it.
  - The grove's wasps were silent: their buzz has a voice now (and the
    moray's snap).
- **Version 1.2.0.** Worlds from 1.1 load as before. Tide Grotto floors
  you have already been on are laid out afresh the next time you go down.

## Round 103: The Imperial Catacomb, made over

The ninth of the dungeon overhauls. An Imperial Catacomb lies under the
Velmarch hills. An emperor was laid there, and his legion swore to guard
him past death. Walking in should feel like walking into a cathedral:
hushed, ordered, vast, built by people who believed they would last
forever. Then you notice the dead are standing in lines, and the lines
are straight. Its galleries are cut in soft brown tufa, faced in a net
of little stones under travertine cornices. Its halls are marble and
porphyry. It is lit by oil lamps that someone keeps lighting.

- **Drawn afresh.** Every Imperial Catacomb tile and thing is painted by
  hand:
  - **The walls.** Tufa faced in a stone net (*opus reticulatum*) under a
    travertine cornice, one kind keeping its red plaster. Also:
    - shelf-graves sealed with tiles or a slab, broken open, or broken in
      from inside;
    - a columbarium of little urn niches;
    - frescoes of a garden and of a dove;
    - the ossuary's stacked skulls;
    - an inscription, the family tree, and the relief of the Triumph;
    - an arched tomb (*arcosolium*) and the family tomb's marble doors;
    - the faces of the portico and the tribunal.
  - **The floors.** Inlaid marble (*opus sectile*: porphyry discs ringed in
    serpentine, laid so the pattern runs across the tiles with no seam),
    two black-and-white mosaics (interlaced circles and a diamond net),
    travertine flags, trodden tufa, the ossuary's bones, and polished
    porphyry for the tribunal.
  - **The things set about.**
    - Tall bronze lamp stands and little clay lamps, lit or out.
    - Urns, a marble sarcophagus, the four busts of the house (their gold
      fillets shine when honoured), a statue, the legion's eagle, columns
      and a trophy of arms.
    - An altar, bones and skull piles, an amphora of lamp oil, a fossor's
      tools, an inscribed slab, rubble, ladders and banners.
- **Rooms an Imperial Catacomb has.** Its floors are laid out by its own
  architect (see `src/world/deeps/catacomb.js`), beside its old rooms.
  Those are now set about with its own things: the legion's flagged
  halls, the mosaic room laid as a carpet, and the pillared hall with
  marble columns.
  - **The galleria.** A long gallery between walls of shelf-graves, lamps
    in niches, epitaphs on the slabs, a dead hand or two, and the fossors
    at work.
  - **The columbarium.** Walls of urn niches over the mosaic net, an
    altar, a ring of urns.
  - **The basilica.** The legion's hall:
    - a nave of inlaid marble down its travertine;
    - a portico raised a step along either side, with its columns on it;
    - the tribunal raised at its head, with the eagle on it, the
      emperor's decree cut in the wall behind and the aquilifer standing
      on it;
    - the shades ranked down the nave.
  - **The cubiculum.** A family's chamber: the four busts on their
    pillars, the family tree on the wall, arched tombs with their
    epitaphs, a sarcophagus, and the family tomb behind its marble doors.
  - **The ossuary.** Skull walls, a loft along the back reached by a
    ladder (a chest and a sarcophagus up there), and a bone pit sunk in
    the floor with arms reaching up out of it.
  - **The Triumph.** A hall for the emperor's victories: the relief of
    each, statues, the trophy of arms, banners, and a parade of the dead.
- **What's at work there.**
  - **The lamps.** They light the halls. Where they're out, the lemures
    can't be touched, so keep them lit (you can light one again yourself).
  - **The graves.** Break a shelf-grave open for its grave goods: old
    coins, and sometimes a gem or a little gold. But a hand may close on
    your wrist. The first time, the fossors stop work to stare at you.
    Rob another and they come for you with their picks.
  - **The busts of the house.** Honour them in the order of descent (the
    family tree on the wall says it) and the family tomb opens on its
    chest. Out of turn, the fillets go dark and the dead of the house come
    to see who dares.
  - What's been done (the graves robbed, the busts honoured, the tomb
    opened) stays done when you come back to the floor.
- **What's written there.** Every Imperial Catacomb has its emperor, its
  legion and its victories (one fought in the fields below the town
  above), the house of the cubiculum and its four generations, and why
  the legion still stands its post: an oath, a plague, a mutiny, a
  triumph never held, or an usurper. Its papers come from all of that
  (see `src/world/deeps/catalore.js`):
  - the dedication over the gate;
  - epitaphs, the fossors' ledger and a fossor's tools;
  - the Triumph's reliefs and the family tree;
  - graffiti, the emperor's decree and a sarcophagus;
  - the last word at the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the legion shades stay):
  - **The Aquilifer.** The legion's skeleton standard-bearer, in a lion's
    pelt with the gilt eagle on its pole. While it stands, the shades
    near it dress their ranks: their shields lock with a comrade two
    paces off, not just one, and they come on quicker. It keeps behind
    the line. Bring the eagle down and the shades waver.
  - **The Grasping Hand.** A dead arm out of a broken shelf-grave, or up
    out of the ossuary's bones. Pass by and it grabs you and holds you
    for a moment.
  - **The Lemur.** A restless grey shade of the unburied. It snuffs every
    lamp it passes, and in the dark blows go through it. In lamplight it
    can be hurt. Its touch chills you.
  - **The Fossor.** A gravedigger's ghost with his pick and his lamp, still
    at work and peaceful. He relights the lamps the lemures put out.
  - Together:
    - the lemures put the lamps out ahead of the shades, so you fight the
      line in the dark;
    - a hand holds you in front of the spears;
    - kill a fossor and his fellows come for you, and nobody lights the
      lamps again.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Last Emperor.** Gaunt, his skin the grey-blue of the long dead,
    his eyes two coals of gold, the gold laurel on his bald head with its
    ribbons down his neck. He wears:
    - a gilt cuirass sculpted with the muscles he no longer has, the
      Gorgon on its breast;
    - leather strips tipped with gold at its waist;
    - the purple toga slung over his far shoulder, its gold-embroidered
      edge across him, rotted to rags at its hem;
    - the general's purple cloak lined with gold.
    In his hand is the eagle sceptre of ivory and gold, the eagle spread
    on its globe.
  - **The Bronze Wolf.** The she-wolf of the founding, cast in bronze and
    risen. She is lean, her ribs standing out and her belly drawn up, the
    mane of her neck cast in rows of tight curls. She is green with
    verdigris in the hollows and rubbed gold at her brow, muzzle and
    shoulder. Her eyes are fire under a heavy brow and her lip is drawn
    back from her fangs. There is a crack down her flank with the fire
    showing through it. She strides.
- **Changes.**
  - A legion shade's shield wall now needs a comrade within one pace, or
    two while an aquilifer dresses the ranks.
  - The catacomb's amphora was redrawn so it reads as a jar.
- **Version 1.3.0.** Worlds from 1.2 load as before. Catacomb floors you
  have already been on are laid out afresh the next time you go down.

## Round 104: The Terracotta Vault, made over

The tenth of the dungeon overhauls. A Terracotta Vault is an emperor's
tomb in Ostria. He was sealed into his hill with an army of clay to guard
him, eight thousand strong and every face different. The first feeling
should be scale and stillness: long earthen trenches with the army
standing in them rank on rank, all facing the way you came in. The
second is suspicion: some of them aren't clay, and you can't tell which.
Deeper in is the palace, kept as it was: red and black lacquer, gold,
bronze and jade, and the whole empire laid out in little with its rivers
running in quicksilver. It was built by craftsmen who were sealed in with
it so its secrets would die with them. Their ghosts are still there.

- **Drawn afresh.** Every Terracotta Vault tile and thing is painted by
  hand:
  - **The walls.** Rammed earth beaten down in layers (each layer's top
    paler where the tamper packed it, the tampers' dimples in it), some with
    a timber post against it or a crack down it. Also:
    - black lacquer with red cloud scrolls edged in gold, and with a gold
      roundel;
    - the four beasts of the directions painted on silk: the Azure Dragon,
      the Vermilion Bird, the White Tiger and the Black Tortoise;
    - a bronze door with its monster mask, and a crossbow's slot in the
      wall;
    - a stone stele, the artisans' tally of their days, the workshop's
      shelves of clay heads, and a kiln's mouth.
  - **The floors.** Grey brick, trodden loess, polished black stone, red
    lacquer boards, quicksilver, jade laid in black stone in a key pattern
    (it runs from tile to tile with no seam), and a bronze bridge.
  - **The things set about.**
    - The clay soldiers (infantry in armour and in tunics, a kneeling
      crossbowman, an officer), each with a face of its own and flakes of
      the paint they were finished in, and one broken into shards.
    - A clay horse, red columns, a bronze crane lamp, paper lanterns, a
      bronze cauldron, the bells, the war drum, a lacquer screen and the
      throne.
    - Bronze mountains of the empire, and the jade discs of the five
      directions on their pedestals.
    - A soldier half made, clay and a potter's wheel, the bones of one of
      the artisans, stone armour, a rack of halberds, a fallen roof-beam,
      storage jars.
- **Rooms a Terracotta Vault has.** Its floors are laid out by its own
  architect (see `src/world/deeps/vault.js`), beside its old rooms. Those
  are now set about with its own things: the old soldiers' hall's statues
  are statues that wake, the lantern hall is lacquered, and the pillared
  hall has red columns.
  - **The pit.** The army in its trenches, sunk a step: the soldiers in the
    far row, an aisle before them, earth ridges between at the floor's
    height to walk along looking down on them. The front trench is
    kneeling crossbowmen. The war drum and its drummer stand at the head,
    with the muster on a stele and fallen roof-beams.
  - **The stable.** The chariot pit: a team of four clay horses, their
    officer, crossbowmen kneeling in rows behind.
  - **The hall.** The palace's court: black lacquer walls, the decree on a
    stele, red columns in two rows, a dais at its head with the throne and
    screens, bronze cauldrons, lamps, lanterns, the bells, and the court's
    jade dead.
  - **The rivers.** The empire in little: rivers of quicksilver in
    bronze-lined channels winding across black stone, bronze bridges over
    them, bronze mountains, and beads of the quicksilver rolling about.
  - **The workshop.** The artisans': the kiln, shelves of clay heads,
    soldiers half made, finished ones waiting for their paint, broken ones
    waiting to be mended, and the artisans still at work.
  - **The directions.** The shrine of the five directions: jade laid in
    black stone in a cross, the four beasts on the wall, and five jade
    discs on pedestals in a cross.
  - **The gallery.** The crossbow gallery: stone armour and racks of arms,
    crossbows set in the north wall, and plates in the floor.
- **What's at work there.**
  - **The statues.** Some of the clay army isn't clay. Come close to one of
    those and it steps down at you. They look exactly like the rest.
  - **The crossbows.** Step on a plate in the gallery floor (its bricks
    laid square across the course: look for it) and the crossbow in the
    wall over its line looses a bolt down the line.
  - **The quicksilver.** Wading it poisons you and slows you. Cross by the
    bronze bridges.
  - **The bells and the drum.** Strike the palace's bells and every clay
    soldier within earshot halts. Strike the war drum and the army
    answers it: any statue near it that isn't clay steps down.
  - **The five directions.** Turn each jade disc through the five colours
    until each quarter has its own (east green, south red, west white,
    north black) and the centre has the emperor's yellow. Then the bronze
    doors open on the chamber behind them. The beasts on the wall and the
    stele tell the colours, and each pedestal tells its quarter.
  - **The tunnel.** Beside the artisans' tally is a crack in the wall. Push
    it and the earth gives onto the tunnel they dug, their letter, one of
    them, and a chest.
  - What's been done (the statues woken, the tunnel opened, the discs
    set) stays done when you come back to the floor. A clay soldier you
    woke and left standing goes back to its place and waits again.
- **What's written there.** Every Terracotta Vault has its emperor, his
  army (its general, its count, its order of battle) and the artisans who
  made it (their master potter and his crew, how many days they worked).
  It also has the reason the army still stands guard: the artisans sealed
  in alive, the elixir of quicksilver the emperor drank to live forever,
  the dragon's pearl taken, the quicksilver rising, or the rebel who broke
  in and burned the pits. Its papers come from all of that (see
  `src/world/deeps/vaultlore.js`):
  - the stele at the way in and the muster;
  - a potter's mark inside a broken soldier and the artisans' tally;
  - the map of the empire, the four beasts and the stele of the
    directions;
  - the inscription inside a cauldron, a crossbowman's verse, and the
    decree of sealing;
  - the throne, the bones of an artisan, the artisans' letter, and the
    last word at the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the clay soldiers, crossbowmen and jade dead stay):
  - **The Clay Drummer.** An officer of the clay army with a war drum at
    his hip and a bronze bell. The old armies advanced to the drum and
    halted at the bell. At the drum every clay soldier near him comes on
    at you quick, and a statue near him may step down. At the bell they
    halt and stand as clay: blows glance off them, while the crossbowmen
    (who don't halt) keep shooting. He keeps behind the line. Strike the
    soldiers while they march.
  - **Quicksilver.** Living mercury out of the rivers, a fist of it,
    rolling. Struck, it splits into two beads; two beads that touch run
    together again. Its touch poisons. A bead that rolls up to a statue
    runs into its cracks, and the statue moves (clay or not), quickened.
  - **The Sealed Artisan.** A potter's ghost, peaceful, still at his work.
    Wherever a clay soldier lies broken, he goes to its shards and mends
    it, and it stands again in its rank, and it isn't clay. Struck, he
    flees, wailing. Near you, he murmurs about the crack.
  - Together:
    - the drummer's bell halts the soldiers just as the crossbowmen loose;
    - the beads wake the statues you thought were safe;
    - every soldier you break in the workshop the artisans put back on
      its feet, unless you deal with them first.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Terracotta General.** The emperor's own general, made in clay a
    head taller than any man of the army, in the same grey-buff clay as
    his soldiers, the paint he was finished in flaking off him. He wears:
    - the general's long coat of plates, its upper breast plain with a
      brocaded border, knots of rank in red ribbon at his breast and
      shoulders, the kiln's crack across his chest;
    - a belt with a bronze hook, the green hem of his robe below the coat,
      and bound leggings;
    - the general's black cap with its two tails swept back.
    His face is broad and calm, his moustache curled up at its ends. He
    carries his ji: a spear-point and the crescent blade of a dagger-axe
    on a long red-lacquered haft, a red tassel under them. He strides.
  - **The Jade Dragon.** Carved from one stone of jade to keep the
    emperor's pearl, coiled in a pool of quicksilver. Its body lies in two
    loops, every scale carved, green going to pale celadon in the light,
    plated in gold beneath. A ridge of gold fins runs down its back, a
    foreleg and a hind leg grip the coils with ivory claws, and its tail
    ends in a tuft of flame. Its neck rises out of the coils to its head:
    a long muzzle, a heavy brow over a gold eye, antlers of ivory, long
    gold whiskers, a gold mane, and a jaw of teeth.
- **Fixes.**
  - A prop whose turn says which one it is rather than which way it
    faces (a catacomb bust's ancestor, an urn's kind, a clay soldier's
    face) no longer changes into another when you turn the view. In the
    Imperial Catacomb the busts could swap faces as the view turned,
    which made their puzzle hard to read.
  - The clay soldiers and crossbowmen are now the grey-buff of fired clay,
    as the statues are, not flat orange.
- **Version 1.4.0.** Worlds from 1.3 load as before. Vault floors you have
  already been on are laid out afresh the next time you go down.

## Round 105: The Leviathan's Gut, made over

The eleventh of the dungeon overhauls. The Leviathan's Gut is the inside
of a whale the size of a hill, cast up on Corrow so long ago that the
island grew round it. It is not as dead as it looks. The first feeling
should be wrongness: nothing here was built, the walls are wet flesh in
folds, and they move. The second is the heartbeat under everything,
slow and enormous, that the whole place keeps time to. Scale swings from
cramped winding gut, low and close, to great chambers under the ribs
arching up like a cathedral's vault. A whaling crew came in after
ambergris and never came out, and their camp, their ship and their
dead are still here.

- **Drawn afresh.** Every Leviathan's Gut tile and thing is painted by
  hand:
  - **The walls.** Dark red flesh in folds, each fold's crease wandering,
    wet, veined, with mucus dripping down it. Also:
    - the throat's pale ridged cartilage, the ribs' bone set in the flesh,
      and old grey hide;
    - a gutworm's hole, a vessel throbbing in the wall (it glows), and
      eggs clustered on the flesh;
    - a sphincter valve, clenched shut, and a scar the whalers stitched up.
  - **The floors.** Ridged floor (rugae) in both grains, plain flesh, bone
    sand, bile sunk in the floor (it glows), amber-grey ground where the
    ambergris lies, and the swallowed ship's deck.
  - **The things set about.**
    - Ribs in pairs, a whaler's skeleton in his oilskins, the whalers'
      lean-to, their try-pot (lit while it burns), harpoons, casks of oil,
      a lantern, a rope ladder, the captain's log.
    - Lumps of ambergris, a clutch of eggs, glowing cysts, polyps.
    - The swallowed ship's hull, mast, hook and anchor.
- **Rooms a Leviathan's Gut has.** Its floors are laid out by its own
  architect (see `src/world/deeps/gut.js`), beside its old rooms (the
  ribcage, the bile pool, the wreck, the fall, the traps, the treasure).
  The bile pool's water is now bile sunk in the floor.
  - **The gullet.** A long low tunnel lined with cartilage, its floor
    ridged along its length, gutworms in holes in its walls. One on every
    floor.
  - **The ribs.** The great hall under the ribcage, the ribs in pairs down
    its sides on bone sand. The whalers' camp is under them: lean-to,
    try-pot, harpoons, casks, lanterns and the captain's log. A ledge of
    bone runs up along the back with a rope ladder to it and the whalers'
    stash on top. Their bones still walk.
  - **The stomach.** Bile sunk in its floor in pools, the swallowed ship
    on its side (hull, mast, deck, and the manifest), bile blisters.
  - **The valve.** A sphincter in the wall with a cache behind it. The
    floor before it pushes toward it.
  - **The nest.** The gutworms' nest: holes in every wall, eggs on the
    walls and the floor.
  - **The ambergris.** The pocket where it lies, grey lumps of it, the
    hermits that wear it, and the whalers' scar in the wall.
  - **The artery.** Near the heart, on the master's floor: great vessels
    along the walls, bile, blisters, the beat loud.
- **What's at work there.**
  - **The heartbeat.** Under everything, and you feel it in your teeth. It
    beats faster the deeper you go.
  - **The valves.** On each beat a sphincter valve slackens for a moment.
    Go through it then, or wait for the next. It never shuts on whoever's
    standing in it.
  - **The ridged floor.** Every third beat it heaves and carries whoever
    stands on it a tile along its grain, sometimes into the bile. Gutworms
    and blisters hold fast; you don't.
  - **The bile.** Wading it burns and slows you. The bone crabs' shells
    don't mind it, and nor do the blisters, the slimes or the worms.
  - **The blisters.** Anything that comes by one, or strikes it, bursts it:
    bile over everyone near, and a puddle that burns for a while. The
    blisters next to it burst too.
  - **The scar.** The whalers cut a cache into the wall of the ambergris
    pocket and stitched it shut. Cut along the stitches and it opens. The
    captain's log tells you to look for it.
  - Scars you've cut open stay open when you come back to the floor.
- **What's written there.** Every Leviathan's Gut has its whale (the Great
  Whale, the Leviathan, Old Bones, the Whale-Mother, the Drowned King),
  the town above that won't fish the bay now, and the whaling ship that
  went in (her name, her captain, her crew by name and by trade). It also
  has what went wrong: the whale woke under their knives, the captain went
  deeper for more, the ship was swallowed whole, the worms came out of the
  walls, or they put a harpoon in its heart. Its papers come from all of
  that (see `src/world/deeps/gutlore.js`):
  - the captain's log, the manifest, and the try-master's notes;
  - a harpooner's tally cut in the bone, a letter home, and the cook's
    complaint scratched on a cask;
  - a prayer, farewells scratched in the bone, a dead whaler, and the
    master's hall.
- **A new item.** Ambergris: grey, waxy, smelling of the sea. It's worth a
  great deal to perfumers. The whalers' stash and cache hold it, its lumps
  break into it, and the hermits carry it.
- **Its new creatures**, each painted by hand and made to work with the
  others (the bone crabs, bone whalers and slimes stay):
  - **The Gutworm.** A pale parasite in a hole in the wall, its mouth a
    ring of hooked teeth. Pass its hole and it lunges and latches on. It
    holds you fast and drinks from you until you strike it off (a hard
    enough blow does it) or it's had its fill. In its hole, blows mostly
    glance off; latched on, it's out and open.
  - **The Bile Blister.** A swollen sac grown on the gut floor, yellow-green
    and veined. It bursts on anything that comes by (except a crab) or on a
    blow.
  - **The Ambergris Hermit.** A peaceful hermit crab wearing a lump of
    ambergris for its shell. Still, it looks like another lump. Come near
    and it gets up and runs. Catch it and the ambergris is yours.
  - Together:
    - a gutworm holds you while the ridged floor would have carried you
      clear, or while the bile you're standing in burns;
    - the crabs walk through the bile and the bursting blisters without a
      care, and come at you while you're in it;
    - the ridged floor carries you into a line of blisters, and they go up
      one after another.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Leviathan's Heart.** The great whale's heart, as big as a cart,
    beating still in the bottom of the gut. It's dark red wet muscle: two
    great chambers side by side, the apex below. The coronary vessels run
    purple-blue in its grooves with yellowed fat along them. The great
    vessels rise out of its top, the aorta arching red and the veins blue.
    The whalers' harpoons are still stuck in it with their lines trailing,
    over a pool of blood and bile. It beats: at rest, clenched dark, swelled.
  - **The Gut Wyrm.** Something that came in with something the whale
    swallowed a hundred years ago, and has been eating its way through it
    ever since. It is a worm as thick as a barrel and the grey-pink of a
    thing that's never seen the sun, in rings each lit on its crest and
    creased dark between, bristled and slick. Its coils heap up out of a
    crater it tore in the gut floor, with bile pooled in it. Its neck rises
    to a blunt, eyeless head that is all mouth in front: a round pit ringed
    with hooked teeth in rows, red inside, its lower lip dropping open.
- **Version 1.5.0.** Worlds from 1.4 load as before. Gut floors you have
  already been on are laid out afresh the next time you go down.

## Round 106: The Salt Cathedral, made over

The twelfth of the dungeon overhauls. A Salt Cathedral is one of
Saltmere's oldest salt workings. The miners dug it down and down for the
Salt Mother until they were carving chapels instead of cutting salt, and
then the brine came up through the floor. The first feeling should be awe
and quiet: white and grey rock salt carved into a church, with reliefs in
the walls, pews and an altar of salt, chandeliers of crystal and votive
candles in niches. The second is thirst and stillness: everything is dry,
the dead are preserved white, and the brine crusts you over if you wade
it. Under the holiness it is still a mine, with timber holding the roof
up, carts of cut salt and the pans where brine was boiled. It is large and
high: the chapel's dais is up carved steps, the workings' gallery up salt
stairs, the shaft's loft up a ladder, and the brine lake is sunk below.

- **Drawn afresh.** Every Salt Cathedral tile and thing is painted by
  hand:
  - **The walls.** Rock salt in its bands (grey, white, a pink band, a seam
    of clay), pick marks where the miners cut it and smooth where they
    carved it. Also:
    - reliefs cut in the salt (the Salt Mother, veiled, arms open; the
      miners at work), and an arched niche with a votive burning in it;
    - timber cribbing greyed by the salt, a vein of pink crystal, brine
      seeping down the wall, and the miners' tally;
    - salt bricks where a chapel was walled up, an iron ring with a
      chandelier's rope tied off, the sluice gate, and an arch flooded to
      its roof.
  - **The floors.** Carved salt, the chapel's slabs laid in a diamond, the
    salt crust in its polygons, brine, salt-greyed planks, pink crystal,
    brick, and the drained lake's wet bed.
  - **The things set about.**
    - The crystal chandeliers (they cast a faint shadow far below), pews,
      the altar, the Salt Mother carved, and votive candles.
    - Timber posts, carts of cut salt, cut blocks, sacks, picks and rakes,
      a treadwheel, miners' lamps, a ladder and the tally-book.
    - The miners white with salt where they sat down, the brine pans on
      their hearths, the miners' boat, the singing crystals, and the
      crystal the blooms grow.
- **Rooms a Salt Cathedral has.** Its floors are laid out by its own
  architect (see `src/world/deeps/saltworks.js`), beside its old rooms.
  The old brine pools are now brine sunk in the floor, and the old
  crystals, candles, carts and statues are the cathedral's own.
  - **The chapel.** The miners' church. A dais at its head up a carved
    step, with the altar and the Mother's statue on it; pews in short rows
    either side of the aisle; reliefs and niches in the walls; and
    chandeliers over the aisles, each on a rope tied off at the wall. The
    dead are at prayer, and a raker stands at the back. On every first
    floor.
  - **The lake.** Brine sunk across the room with a bank round it, and a
    walkway of planks across the middle. The miners' boat is drawn up on
    the bank, with the treadwheel, the sluice in the wall beside it, and
    the brine-reeve's notes. At its end is an arch flooded to its roof.
    Pale flamingos stand by the water.
  - **The workings.** The salt face: timber posts in rows, cribbing on the
    walls, cut blocks, carts, sacks and tools. A gallery runs along the
    back up salt stairs, with the gang's stash at its far end. The
    tally-book is here, and the rakers are at work.
  - **The shaft.** Where the salt went up: the hoist's wheel, a loft of
    cribbing along the back up a ladder with the miners' stash on it,
    lamps, and the Salt Office's decree.
  - **The pans.** Where brine was boiled for salt: the pans lit on their
    hearths, a channel of brine sunk along the floor, and sacks. Scorpions
    and a bloom.
  - **The singing hall.** A floor of crystal, great singing crystals,
    growth and veins of crystal, and the chapel the miners bricked up.
- **What's at work there.**
  - **The brine.** Wading it, the salt crusts on you, slower and slower,
    and a few seconds in you're set fast for a moment. Out of it the
    crust flakes off. The salt wights and rakers mend standing in it. The
    scorpions, the flamingos and the blooms don't mind it.
  - **The chandeliers.** Slip a chandelier's rope at its iron ring and it
    comes down on whatever is under it: it hurts and stuns, worst of all
    for anything made of salt, and shatters. There are chandeliers in the
    master's hall too.
  - **The singing crystals.** Strike one and it rings. Everything made of
    salt near it shakes still, and the blooms' growth shatters. But
    everything that hears it wakes, and the flamingos take fright. It
    won't ring again for a few seconds. A true note shakes the Mirage
    Lion's haze off it for a moment.
  - **The sluice.** Walk the treadwheel by the lake and the sluice opens.
    The lake drains (its bed will bear you), and the flooded arch comes
    clear onto the drowned chapel and its chest. What lay drowned on the
    lake bed gets up. The brine-reeve's notes tell you how.
  - **The bricked chapel.** One wall in the singing hall is bricks, not
    carved rock; look for the courses. Strike it down: behind it are the
    walled-up chapel, its dead, and its chest. The tally-book hints at it.
  - What's been done (the lake drained, the chandeliers down, the bricks
    struck down) stays done when you come back to the floor.
- **What's written there.** Every Salt Cathedral has its saint, the
  brotherhood that worked it (its rake-master, its miners by name and
  trade), the Doge's Salt Office and its quota, and the town above. It
  also has what went wrong: they dug through into the old sea, the
  rake-master heard the Mother singing and would not stop, the Salt Office
  doubled the quota and they cut out the pillars, they walled up the sick
  in a chapel, or the salt began to sing and they followed it down. Its
  papers come from all of that (see `src/world/deeps/saltlore.js`):
  - the miners' hymn on the altar and the words cut under the Mother;
  - the tally-book, the Salt Office's decree, and the brine-reeve's notes;
  - a votive, a letter home, a prayer, a dead miner, what's scratched in
    the bricked chapel, and the master's hall.
- **A new item.** A Mother's Tear: a drop of brine set as hard and clear as
  glass, pink at its heart. It is found in the drowned and bricked
  chapels, and sometimes on a bloom.
- **Its new creatures**, each painted by hand and made to work with the
  others (the salt wights and brine scorpions stay):
  - **The Salt Raker.** One of the dead rakers, hunched in a cowled smock
    gone stiff with salt, with its long rake. It holds at the rake's
    length, two paces off, and its blow drags you a pace toward it.
  - **The Salt Bloom.** Crystal grown round a heart of brine, rooted in
    the floor. It grows crystal on the tiles round it, faster beside the
    brine, walling you in, and its touch crusts you. Break it and all its
    growth crumbles.
  - **The Pale Flamingo.** A peaceful, blind white flamingo of the brine
    lakes. Come near one, strike one, or ring a crystal by them, and the
    flock takes fright honking: everything near wakes and comes for you.
  - Together:
    - the raker drags you into the brine, where you set fast, while the
      wights wade in after you and mend;
    - the blooms close off your way out while you fight;
    - the flamingos raise the alarm in the middle of a careful fight;
    - the crystal that stuns the wights wakes the rest.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Salt Mother.** The statue the miners carved to be their saint,
    out of the living rock salt; the salt round her listened to their
    prayers so long that it began to answer. She is:
    - veiled, the veil carved in long folds to her shoulders, a crown of
      crystal points over it and a carved halo of crystal behind;
    - downcast, her eyes shut, brine running from under her lids;
    - robed in rock salt going pink toward the hem where the brine has
      soaked into her, with a cord at her waist and old cracks;
    - open-armed, palms up, brine dripping from her fingers;
    - footless: her robe has crusted into the floor in a mound of salt
      with crystals growing out of it, in a pool of brine.
    She mends in the brine like her children.
  - **The Mirage Lion.** The Doge's winged lion, carved over the brine
    well and gilded, until the salt sang to it and it moved. It has:
    - gilt going to bronze in the shadows, with salt crusted white along
      its back and brow;
    - a mane in heavy curled locks, and pale shining eyes;
    - the saint's nimbus, a ring of gold, behind its head;
    - gilt wings raised over its shoulders, white-tipped;
    - a long tufted tail.
    It walks.
- **Fixes.**
  - Rope ladders and other ladders of a place's own are no longer cleared
    away when a floor is finished. The Leviathan's Gut's rope ladders up
    to the whalers' ledges were missing, so the ledge and its stash
    couldn't be reached. Gut floors you have already been on are laid out
    afresh so they get their ladders.
- **Version 1.6.0.** Worlds from 1.5 load as before. Salt Cathedral floors
  you have already been on are laid out afresh the next time you go down.

## Round 107: The Deep Warren, made over

The thirteenth of the dungeon overhauls. A Deep Warren is under
Hollowmark. A delve of the Hollowfolk dug down into a burrow far older than
any of theirs: round tunnels going down further than anyone has dared
follow. The Hollowfolk stopped it up again in a hurry. The first feeling
should be cosy, then wrong. The Hollowfolk's home comes first: round doors,
wattle, boards and rag rugs, a hearth, shelves of jars, and warm amber
light from the lantern pods. But it was abandoned mid-supper, and one door
is scored from the inside. Deeper is the old burrow: clay scraped in rings
by claws, round as a pipe, scree underfoot, no light but glowworms, and
the sound of digging under the floor. It is cramped and deep: a sleeping
loft up a ladder, the moot's tiers stepped up round its hall, and pits
where the floor has given way.

- **Drawn afresh.** Every Deep Warren tile and thing is painted by hand:
  - **The walls.** Loam in its strata, with pebbles and pale roots
    threading it. Also:
    - the Hollowfolk's work: wattle and daub in a timber frame, a round
      green door with a brass knob (and one scored deep from the inside),
      shelves of jars, and a stone hearth with its fire;
    - the old burrow's clay scraped in rings by claws, and glowworms in
      the dark;
    - the pantry's little round door, and the stopper: earth heaped in the
      way with a warning board nailed over it.
  - **The floors.** Loam, moss, a braided rag rug, scree, floorboards,
    cracked earth, mushroom beds, roots, and the fallen earth of a pit.
  - **The things set about.**
    - Lantern pods hung from roots, glowing amber (or gone dark), and
      glowcaps.
    - The delve's round table with supper on it, stools, a dresser of
      crockery, a bed with a patchwork quilt, and books on stands.
    - Casks of mushroom ale, a rack of hams and onions, and root bins.
    - Pillars of twisted roots, hanging roots, the speaking-stone, the
      moot's benches, the dead delvers, a ladder, the tunnelers' nest,
      spades and a barrow, the huge bones of an old digger, and clods.
- **Rooms a Deep Warren has.** Its floors are laid out by its own architect
  (see `src/world/deeps/warren.js`), beside its old rooms. Those are now
  set about with its own things: the old lanterns are lantern pods, the
  glowshrooms are glowcaps, and the root walls are pillars of roots.
  - **The delve.** A Hollowfolk home, on every first floor. It has boards
    and a rug, round doors, shelves and wattle in the walls, the hearth,
    the table laid for supper, and a sleeping loft up a ladder with the
    bed and a child's drawing on it. A dresser stands across the pantry's
    little door. The family's diary is here.
  - **The stores.** The delve's larder: shelves of jars, casks, hams and
    onions hung, root bins, the recipe, and the grubs in the bins.
  - **The moot.** The Moot-hall, dug round. Its tiers are stepped up all
    round the walls (two steps), with benches on them and the ways in kept
    level. The speaking-stone is in the middle with pods hung round it. The
    rootbound are here.
  - **The tunnel.** The old round tunnel, on every floor: scree loud
    underfoot with a quiet run of loam down its middle, ring-scraped walls,
    glowworms, the tunnelers' nest with the tunnelers asleep in it, the old
    bones, and the stopper in its wall.
  - **The root hall.** Roots down out of the roof in pillars and
    curtains, a floor of roots, loam and moss, cracked where it's hollow
    underneath, and the rootbound.
  - **The garden.** The Hollowfolk's mushroom beds in rows with moss paths
    between, glowcaps, pods on their vines, and the gloom moths.
- **What's at work there.**
  - **Noise.** The tunnelers are blind and hunt by your footfalls. Scree
    and floorboards are loud: step on them and everything that listens a
    long way off hears you and comes up after you. Moss, loam and rugs are
    quiet.
  - **The lantern pods.** They give the warren its light. The gloom moths
    smother them. Rub a dark pod and it glows again.
  - **The hollow floor.** Cracked earth gives way a moment after you step
    on it, dropping you into the pit below, hurt. The noise wakes what's
    under the floor. Now and then the old diggers left something in the
    pit.
  - **The pantry.** Push the dresser along the wall and the pantry's
    little round door is behind it, with the family's best stores. The
    diary tells you where.
  - **The stopper.** Read the Hollowfolk's warning board, then dig the
    earth out. Behind it is the old cell they stopped up, with its dead
    and its chest. Everything under the floor hears you do it.
  - What's been done (the pods as you left them, the floors fallen in,
    the dressers pushed, the pantries and stoppers opened) stays done when
    you come back to the floor.
- **What's written there.** Every Deep Warren has its old digger (the
  First Digger, the Old Mole, the Root-King, the Deep Sleeper, the Lantern
  Mother), the Hollowfolk family who dug the delve (its delve-master, its
  lamplighter, its youngest), the Moot that sent them down, and the town
  above. It also has what went wrong: they broke through into the round
  tunnels, the lamps went out one by one, the floor of the Moot gave way,
  the Moot voted to dig on for the glow-seeds, or they heard digging under
  them and dug toward it. Its papers come from all of that (see
  `src/world/deeps/warrenlore.js`):
  - the family's diary, a child's drawing, and a letter;
  - the moot-book, the lamplighter's rounds, a recipe for cave-root stew,
    and what's scratched on a cask;
  - a prayer, a dead delver, the old bones, what's scratched in the
    stopped-up cell, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the tunnelers, badgers, rats and cave moths stay):
  - **The Gloom Moth.** A great dun moth come up out of the old tunnels,
    drawn to light. It flies to the nearest lit pod, settles on it and puts
    it out. It doesn't fight; struck, it bursts in a cloud of dust that
    blinds whoever is next to it.
  - **The Larder Grub.** A fat, pale, peaceful grub of the stores. A
    tunneler that comes by one stops to eat it, and is healed by it (and
    busy a moment).
  - **The Rootbound.** One of the delvers, taken by the roots and wrapped
    in them. It creeps, and sends roots along the floor that come up where
    you stand and hold you fast.
  - Together:
    - the moths put out the light, and the dark is nothing to the blind
      tunnelers;
    - the rootbound holds you still while the tunnelers come up under you;
    - running from them over the scree calls more;
    - a wounded tunneler heals itself on the larder's grubs, unless you use
      the grubs to keep it busy.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The First Digger.** The tunnelers' first mother, older than the
    island's trees, who dug the round tunnels when there was nothing on
    Hollowmark to dig them for. It is:
    - vast, low and long, hairless, its pink-grey hide wrinkled in deep
      folds along its body;
    - bristled, scarred, earth caked on its back and roots grown over it;
    - blind but for slits, with a star of fleshy pink feelers round the
      end of its long muzzle;
    - armed with yellow incisors long as spades and forefeet like great
      shovels with long ivory claws;
    - short-tailed and naked.
    It digs its way forward.
  - **The Thing Below.** What everything down here was digging away from.
    It has risen up out of a hole it tore in the floor, the earth heaved up
    in a broken rim round it, roots snapped:
    - a mass of dark root-flesh, knotted and fibrous;
    - pale tendrils feeling about;
    - a slit of a mouth down its front ringed with teeth, opening as it
      breathes;
    - amber eyes in clusters, opening and shutting;
    - up over it on long bending stalks, lures that glow like lantern
      pods. The Hollowfolk's lantern trees are its children.
- **Version 1.7.0.** Worlds from 1.6 load as before. Deep Warren floors you
  have already been on are laid out afresh the next time you go down.

## Round 108: The Hollow Hill, made over

The fourteenth of the dungeon overhauls. A Hollow Hill is a court of the
fair folk under one of the Wyrd Isle's mounds. Everyone there knows the
story: a piper of the town followed music into the hill and came out the
next morning, he said; but it was a hundred years later. The feeling
should be beautiful first, then uneasy. It is always twilight in there,
and the light comes from nowhere. Drystone and turf, the heath growing
through the floor, spirals pecked in the kerbstones, ogham on the
standing stones, silver birches growing indoors, a feast laid that
nobody eats. Nothing stays where it was put, you included: every door
in the hill comes out somewhere else.

- **Drawn afresh.** Every Hollow Hill tile and thing is painted by hand:
  - **The walls.** Drystone with lichen, turf tufts along its top. Also:
    - kerbstones pecked with a great spiral, and ogham stones;
    - the hill-doors: little round doors of turf and stone, a light in
      them;
    - the cairn's slab, niches with candles in them, and woven hangings.
  - **The floors.** Heath grass and heather, pale flagstones, the court's
    floor of dark stone with stars in it and petals strewn on it, the
    fairy ring's band of dark lush grass with its little pale caps, moss,
    birch-leaf litter, and the pool of stars.
  - **The things set about.**
    - The five standing stones, one for each tree of the ogham's first
      five, dark or woken and glowing.
    - The throne of living wood with antlers growing out of it, fey
      lanterns (lit, or drunk dark), the golden harp, birch benches.
    - The feast: honeycomb, roast apples, bread, cream in a silver jug.
    - Birches and hazels, toadstools, the ring's toadstools (standing, or
      kicked over), cairns, stone basins, candle-trees, offerings, the
      bones of the taken in garlands, and the piper, asleep.
- **Rooms a Hollow Hill has.** Its floors are laid out by its own
  architect (see `src/world/deeps/mound.js`), beside its old rooms. Those
  are now set about with its own things: the old standing stones are
  cairns, the glowshrooms toadstools, the bone throne the throne of living
  wood.
  - **The hall.** The court, on every first floor and often after. A
    starlit floor, the dais up at its head with the throne on it, birches
    in two rows down the hall, lanterns, the harp, a hill-door; the
    knights at court, and the hob.
  - **The feast.** The long table laid, benches down both sides,
    candle-trees, the piper asleep against the wall; the knights asleep at
    the table, and a child crying by the wall.
  - **The dance.** A ring in the heath, its toadstools standing round it,
    the wisps dancing in it, a knight watching, the bones of one who
    danced.
  - **The stones.** A mound in the middle with the five standing stones
    on it, in an order of the hill's own. In the wall, the cairn's slab,
    with its chamber and its chest behind. The seer's verse is at the
    offering; the witch-hares keep the stones.
  - **The passage.** The passage tomb, on every floor: long, its kerbstones
    carved, basins, cairns, a hill-door, and the ravens.
  - **The birchwood.** A wood under the hill: birches, hazels, toadstools,
    heath through the leaf-litter, and a pool of stars. Behind it is the
    queen's bower, whose only door is a hill-door: its twin is somewhere
    else on the floor.
- **What's at work there** (see `src/game/moundwork.js`).
  - **The hill-doors.** Every door has its twin somewhere else in the
    hill. Go in at one and you come out of the other.
  - **The stones.** Touch them in the trees' order (birch, rowan, alder,
    willow, ash) and each wakes and glows. When all five are awake the
    cairn's slab grinds back. Touch one out of order and they all go
    dark, a shock runs up your arm, and the witch-hares come. The seer's
    verse tells the order.
  - **The ring.** Step in it and the music has you: you're danced round
    and round it, then thrown out dizzy (slowed). Kick over all its
    toadstools and it's only grass. The ring's own don't like that.
  - **The feast.** Use it once and you're warned. Use it again to eat: it
    heals every hurt you have, then you can't stop eating, and when you
    look up the court is awake and looking at you.
  - **The golden harp.** Pluck it and it plays itself after. Every fair
    one in earshot stops, listens, and forgets what it was doing for a
    while (not the master). Then the strings need a while to settle.
  - **The lanterns.** The wisps settle on the fey lanterns and drink them
    dark, healing themselves. The hob goes about lighting them again.
  - **The offering.** Use one with food in your hand and you leave it for
    the good neighbours. If the hob is about it leaves you a gift, and its
    luck is on you: the witch-hares' hexes won't mark you.
  - **The hob, struck.** The hill remembers. Everything on the floor wakes
    and comes for you, and you are marked.
  - What's been done (toadstools kicked, rings broken, stones woken, slabs
    rolled back, feasts eaten, lanterns as you left them, offerings
    given) stays done when you come back to the floor.
- **What's written there.** Every Hollow Hill has its court (the Fair
  King, the Antlered One, the Raven Queen, the Sleeper Under the Hill, the
  Fey Court), its piper, the seer who knew the stones' order, and the
  town below. It also has what went wrong: the piper followed the music
  in, the town stopped leaving the bread and milk, the fair folk took a
  child and left one of theirs, a smith brought iron in, or one night in
  the hill was a hundred years outside. Its papers come from all of that
  (see `src/world/deeps/moundlore.js`):
  - the Wyrdfolk's rules for going under the hill, and the seer's verse;
  - an offering, the piper asleep, the bones of the taken, the basins'
    word on the doors, and a mother's note about her changeling;
  - the throne's word, what's cut in the cairn, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the fey knights, wisps and ravens stay):
  - **The Changeling.** One of theirs left in a cradle: a child's size, a
    shawl drawn over its head, its eyes huge and black and old. It doesn't
    fight. It sits and cries; come close and it's into your pack and away
    with something of yours, laughing, to the nearest hill-door and
    through it. Catch it first: struck down, it's only a carved log, and
    what it took lies beside it.
  - **The Witch-Hare.** A great grey-brown hare with a red thread round
    its neck and a violet eye. It keeps its distance, bounding off when
    you come close, and from there it rears up, thumps, and hexes you:
    slowed, and marked.
  - **The Hob** (the grove's, here too). Peaceful; it lights the lanterns
    and answers an offering.
  - Together:
    - the hares mark you, and the knights' blows land harder on the
      marked;
    - the wisps drink the light, and the hob puts it back;
    - the changeling uses the doors you're still learning;
    - the harp, the hob's luck and a broken ring all turn the hill's own
      against it.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Fair King.** Lord of the Hollow Hills: tall, slender and
    ageless. He has:
    - moon-pale skin, a sharp face, a long pointed ear, silver hair down
      his back, and eyes of moonlight;
    - a stag's antlers growing out of a silver circlet, with ivy and white
      flowers at their roots;
    - a mantle of autumn leaves laid like shingles, russet, gold and the
      last green, falling to the floor behind him;
    - a forest-green robe worked with silver, open on a pale gown, and a
      belt of silver leaves;
    - the moonlight blade: long, slender, leaf-shaped and glowing, with a
      guard of two silver leaves and a moonstone at its pommel.
  - **The Hill Sleeper.** The hill itself, which got up. It is:
    - a hulk of drystone and boulder, hunched like an ape, its head low
      between its shoulders;
    - turfed over its back and shoulders with heath and heather, the earth
      torn where it pulled loose;
    - pierced at the shoulder by a leaning standing stone, cut with ogham
      and spotted with lichen, with a birch sapling growing out of its
      back;
    - lit by two will-o'-the-wisp eyes in a crevice of a face, with a
      beard of hanging roots;
    - opened in the chest by a passage-tomb's door, lintel and spiral
      kerbstone, with the court's light inside;
    - armed with boulder fists.
    When it winds up, its eyes and its door blaze.
- **Version 1.8.0.** Worlds from 1.7 load as before. Hollow Hill floors
  you have already been on are laid out afresh the next time you go down.

## Round 109: The Drowned Broch, made over

The fifteenth of the dungeon overhauls. A Drowned Broch is one of the
broken sea towers of the Skerries: a hollow round tower of dry-laid
flagstone, double-walled, with its stairs and galleries inside the
thickness of the wall. The great storm broke it and the sea came into its
stair. The feeling is cold, wet, wind-battered and watched, and tight and
tall rather than wide: ledges up round the walls, a gallery that climbs
over itself, wall-cells, and below, the drowned stair going down into
black water. The gale comes in at the slits in gusts you can hear coming.
The lamps gutter. Grey stone, slate, wrack, barnacles, driftwood patching,
fish-oil; and the wreckers' work, plunder from ships and false lights on
poles.

- **Drawn afresh.** Every Drowned Broch tile and thing is painted by hand:
  - **The walls.** Flagstone laid dry in long thin courses, blue-grey,
    each slab lit along its top. Also:
    - wrack hung on the lower courses, with barnacles;
    - a breach patched with driftwood, and a slit window with the grey
      sea-light and the spray through it;
    - the low lintelled door of a wall-cell, and a cruisie lamp in its
      niche;
    - Pictish symbol stones (the crescent and V-rod, or the salmon);
    - a door of ship's planks, barred and padlocked;
    - the scarcement ledge's face and a step's.
  - **The floors.** Flagstones worn pale, wet flags with pools and wrack,
    slate, shingle, the hearth's peat-ash, and driftwood planks.
  - **The things set about.**
    - The beacon (an iron fire-basket on its stand, cold or roaring), the
      wreckers' false lights (a lantern on a pole, lit or smashed), and
      cruisie lamps on their stands (lit or out).
    - Oil casks (full or broached), peat stacks, a quern, sea-kists and
      the keeper's own kist, the keeper's box-bed.
    - Creels, nets drying, a rack of fish, a coil of tarred rope, an
      anchor.
    - A wreck's ribs, a figurehead, a whale's jawbones, plunder, a
      fulmar's nest, kelp, and a drowned sailor's bones.
- **Rooms a Drowned Broch has.** Its floors are laid out by its own
  architect (see `src/world/deeps/broch.js`), beside its old rooms. Those
  are now set about with its own things: the old braziers and candles
  are cruisie lamps, the kelp and bones the broch's own, the rubble peat.
  - **The court.** The broch's round court, on every first floor and
    often after: the hearth in its middle and the quern, and the
    scarcement ledge up along its back wall with a step onto it and the
    fulmars nesting on it. Slits over the ledge, wall-cells, lamps, a
    symbol stone; the drowned; a trowie by its cell.
  - **The wheelhouse.** A round house with four stone piers out from its
    walls making bays, each bay its own use (a box-bed, peat, creels, a
    kist, nets, a fish rack, a quern, plunder). The trowies are in the
    bays.
  - **The gallery.** The passage in the wall's thickness, on every floor.
    It climbs up a step, along a raised stretch and down again; a slit at
    its far end sends the gale down the whole of it. Cells off it to
    shelter in, a drowned sailor in one and a kist in another. Trowies.
  - **The stair.** The drowned stair: its far side gone down into the
    black water, shallow at the edge and deep in the middle, a shingle
    bank down one side with kelp and the seals on it. The drowned asleep
    in the shallows; a wrecker's false light at the water's edge with its
    bearer.
  - **The den.** The wreckers' den: planks, plunder, kists (their tally
    on one), the casks of fish-oil they took off the keeper, a false light
    ready to carry out. Behind its wall, the strongroom, barred and
    padlocked; one of the wreckers carries the key.
  - **The beacon.** The beacon up on its dais, cold. The keeper's box-bed
    with his log, his kist (locked till the light's lit), his empty casks,
    peat.
  - **The noust.** The boat-shed: shingle and planks, the slip of water
    along its foot, a wreck's ribs standing, a figurehead, an anchor,
    creels, nets, a rack of fish, the whale's jawbones, oil casks, and the
    seals on the shingle.
- **What's at work there** (see `src/game/brochwork.js`).
  - **The gale.** Every few seconds the wind comes in at a slit. There's
    a whistle and spray first, then the gust down its line: everyone in
    it is knocked two paces along (off the scarcement if you're on it, and
    hurt by the fall), and every lamp it passes is blown out. Step out of
    its line, or into a cell.
  - **The lamps.** Light a cruisie again by hand.
  - **The beacon.** Draw a jar of fish-oil off a full cask (one jar a
    cask) and bring it up to the beacon: it goes up with a roar. Every
    false light on the floor dies, the drowned near it are scorched and
    shrink back, and the keeper's kist comes unlocked. The keeper's log
    says where the oil is kept.
  - **The false lights.** While one burns near the water, the drowned
    rise out of it every so often to come to it. Smash the light and they
    stop.
  - **The strongroom.** Kill the wrecker with the key and it drops it;
    the door opens with it.
  - **The wall-cells.** Put your hand into one and you get the trowies'
    hoard, or, if a trowie lives in it, a bite and a trowie (then the
    hoard).
  - What's been done (lamps as you left them, beacons lit, casks
    broached, false lights smashed, strongrooms opened, cells searched and
    what the trowies put back in them) stays done when you come back to
    the floor.
- **What's written there.** Every Drowned Broch has its keeper (the
  Beacon-Keeper Erling, the Storm Giant, the Wreckers, Old Finnman, the
  Selkie Mother), its last keeper by name, the wreckers' captain, a ship
  that broke on the rocks below and her master, and the town. It also has
  what went wrong: the keeper let the light go out, the wreckers showed a
  false light, the keeper took the wreckers' silver, the trows came up out
  of the walls, or the sea took the stair in the great storm. Its papers
  come from all of that (see `src/world/deeps/brochlore.js`):
  - the keeper's log, the keeper's notice by the door, and what's
    scratched in his box-bed;
  - the wreckers' tally, a sailor's letter never sent, a drowned sailor,
    what's in a sea-kist, the figurehead, the symbol stones;
  - what's scratched by the strongroom's bar, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others (the drowned, wreckers, crawlers and grey seals stay):
  - **The Trowie.** A little grey trow up out of the wall-cells, all
    knees and nose and long fingers. It won't come within two paces of a
    lit lamp, nor go for you while you stand by one. When the gale blows
    the lamps out, it comes. Its bite takes coin from your purse, and off
    it goes to its cell and into the wall with it; the coin's in its
    hoard, to be got back.
  - **The Lantern-Bearer.** A wrecker's boy with a false light on a pole.
    He won't fight. He keeps out of your reach holding the light up, and
    the drowned near him are quickened and more of them rise out of the
    water to it. Kill him and the light falls and goes out.
  - **The Fulmar.** A grey sea-bird nesting on the ledges, harmless till
    you come near its nest: then it spits stinking oil at you. Oiled,
    you're slowed, and the first fire you come near (a wrecker's lantern,
    a false light, a lamp, the beacon) sets you alight.
  - Together:
    - the gale blows the lamps out, and the trowies come;
    - the seals bark at you, and the drowned asleep in the shallows wake;
    - the bearers and the false lights quicken the drowned and call more
      up;
    - the fulmars' oil and the wreckers' lanterns set you burning;
    - the beacon, lit, turns all of it back.
- **Its two masters, painted by hand.** Each was painted one pixel at a
  time: silhouette first, then palette, texture, shade, and last its
  outline and highlights. The moving parts of each are separate pictures.
  - **The Beacon-Keeper.** The keeper of the skerry light, drowned when
    the storm took the broch, who would not let the light go. He is:
    - tall, gaunt and stooped, his skin the blue-grey of the deep, his
      eyes white and lit from inside;
    - bearded with kelp, long and streaming;
    - in his keeper's oilskins gone to old mustard, sodden and streaming,
      the sou'wester's brim down his neck, barnacles crusting the hem and
      the brim, a rope belt, and sea-boots;
    - carrying the beacon's great iron lantern on its pole, its glass
      blazing amber.
  - **The Sea Trow.** The trows' big cousin out of the sea, up the
    flooded stair, hoarding what the sea brings it. It is:
    - hulking and hunched, its hide grey-green and warty, paler on its
      pot-belly, limpets and barnacles crusting its shoulders;
    - low-headed, with a nose like a drooping gourd, little pale eyes
      under a heavy brow, tusks up over its lip, ragged fin ears, and wrack
      for hair;
    - hung with a necklace of fish-bones, in a loincloth of torn sail;
    - swinging a ship's anchor by its ring for a club, its chain
      dangling.
- **Version 1.9.0.** Worlds from 1.8 load as before. Drowned Broch floors
  you have already been on are laid out afresh the next time you go down.

## Round 110: The Athanor, made over

The sixteenth of the dungeon overhauls, and the first of the ancient
places. The Athanor is the furnace-vault of the Divine Alchemist under the
hills of Velmarch: a temple-laboratory older than the empire, and still
working. The feeling is awe and unease: white and gold marble, glass and
brass, the great work bubbling, everything faintly luminous and humming,
and something enormous looking at you from below. It is wide rather than
tall: great halls opening into many small rooms (alcoves, cells,
side-chapels of the art). It goes down through the stages of the Work, one
floor each: the nigredo (black marble and ash), the albedo (white and
silver) and the rubedo (red porphyry and gold).

- **Drawn afresh.** Every Athanor tile and thing is painted by hand:
  - **The walls.** White marble in great dressed blocks, grey veins
    running through them, a string-course of gold. Also:
    - a fluted pilaster with its gilt capital and base;
    - an arched niche with a flask of the Work glowing in it;
    - shelves of jars and phials, and the Emerald Tablet in its gold
      frame, its writing lit;
    - a rose window of stained glass, and the mouth of a wall-furnace;
    - the sanctum's seal, a gold disc of the planets round the sun;
    - the dais's gold-edged face.
  - **The floors.** A chequer of black marble and ash (the nigredo), of
    white marble flecked with silver (the albedo), slabs of red porphyry
    with gold let into the joints (the rubedo), and the ouroboros in
    mosaic. The tops of the walls are grey marble, so the rooms stand out
    from the stone round them.
  - **The things set about.**
    - The great athanor (a tower-furnace of brick and brass, its egg
      dark or glowing), alembics bubbling, workbenches, the transmutation
      table (its circle dark or gold), and vats with something curled in
      them (or smashed).
    - Mirrors on turning stands (each turned one of two ways, lit when
      the beam is on them), the sun-lamp, lecterns, armillary spheres.
    - Silver trees of Diana, the shepherds turned to salt where they
      stood, marble columns, the quicksilver fountain, candelabra, heaps
      of coal and sulphur, and jars.
  - **The floors inlaid.** Rooms get a band of the other marble a pace
    in from the walls, a cross of it through the middle, or a medallion
    with the serpent at its heart, chosen room by room.
- **Rooms an Athanor has.** Its floors are laid out by its own architect
  (see `src/world/deeps/athanor.js`), beside its old rooms. Every floor
  keeps at least one of the old works (an orrery, a salt garden, a
  circle, a still, a quicksilver pool), and the old rooms are set about
  with its own things.
  - **The laboratorium.** On every floor: a long hall with workbenches
    and alembics down its middle and the transmutation table at its end.
    Shelves, niches and the Emerald Tablet are in its walls, and three
    alcoves are dug off it: one with an alembic and jars, one with an
    adept's diary, one with a letter or the ingredients list. Adepts and
    homunculi at the Work.
  - **The furnace.** The great athanor up on its three-by-three dais,
    coal and sulphur heaped by it, wall-furnaces, the rule of the furnace
    on a lectern. Imps, sometimes a golem.
  - **The cloister.** A colonnade round a court, the quicksilver fountain
    in its middle and its pool, trees of Diana, a salt man with his name
    at his feet. Homunculi in the quicksilver; a leaden sentinel.
  - **The speculum.** The sun-lamp, three mirrors and the sanctum's seal
    in one of the walls, the sanctum behind it (a chest with the Red
    Tincture in it, and the last page of the Book of the Work). An adept
    keeps watch.
  - **The vat-hall.** The vats in rows with what's growing in them, the
    vat-tender going among them, homunculi and a golem.
  - **The garden of metals.** Salt underfoot, silver trees, crystals, and
    the shepherds the Work turned to salt.
- **What's at work there** (see `src/game/athanorwork.js`).
  - **The speculum.** The sun-lamp throws a beam of light across the
    floor; it is drawn as a bright line from tile to tile. Each mirror
    turns two ways, `/` or `\`; turn them so the beam goes from one to
    the next and onto the seal, and the sanctum opens. The beam scorches
    whatever stands in it, adepts included.
  - **The transmutation table.** Lay lead (two gold ingots) or iron (one)
    in its circle and it comes up gold, once. But the Work sees what is
    done in its name, and two adepts come out of the shadows.
  - **The athanor.** Feed it coal or sulphur and it burns. Stay by it and
    its egg ripens over about half a minute; the imps come to its fire,
    and every one that gets to the furnace eats the heat out of it and
    sets the egg back. Ripe, the egg cracks and gives up the **Red
    Tincture**, a draught worth half again a Draught of Vigor.
  - **The vats.** Look into one, then smash it, and what was in it climbs
    out. Kill the vat-tender and every vat in its hall breaks at once.
  - **The quicksilver.** The adepts' quicksilver drags at you and chills
    you, and the homunculi mend standing in it (in the old pools too). An
    imp's fire on it, or your own burning, boils it into a poison fume
    that chokes anyone in it.
  - What's been done (mirrors as you left them, seals opened, tables
    used, eggs taken, vats broken) stays done when you come back to the
    floor.
- **What's written there.** Every Athanor has its master (the Divine
  Alchemist, the First Transmuter, the Gilded Eye, the Twelve-Handed
  One). It also has its master-adept, a brother and a sister of the art
  by their names in it, the grinder of the mirrors, and the town whose
  shepherds were taken. And it has what the Work wanted at the end: a
  living philosopher, the whole town, its own master, or the sun itself.
  Its papers come from all of that (see `src/world/deeps/athanorlore.js`):
  - an adept's diary, the recipe for a homunculus, the Emerald Tablet,
    the speculum's teaching, the ingredients received;
  - a shepherd's name cut at his salt feet, the stage of the Work each
    floor is at, the rule of the furnace;
  - a letter never sent, the words on the table's rim, the last page of
    the Book of the Work, and the master's hall.
- **Its new creatures**, each painted by hand and made to work with the
  others. The quicksilver homunculi, alembic golems and sulphur imps
  stay, repainted at the new size, and now have somewhere to go:
  - **The Adept.** One of the Work's own, still at it a thousand years
    on: a white robe hemmed in gold, a red stole, the hood up, and in its
    dark only two silver eyes. It keeps its distance and calls
    quicksilver up out of the floor under you.
  - **The Leaden Sentinel.** A blocky statue of lead, slow and heavy.
    Beat it to half and it gilds: its lead turns to gold, it gets quicker
    and hits harder, and it drops a gold ingot when it falls. It also
    drops lead for the table.
  - **The Vat-Tender.** A stooped grey thing in a leather apron and
    copper-rimmed goggles, with a dipper. It never fights. It goes to
    whatever of the Work is hurt nearby and mends it, your enemies too.
    Kill it and every vat in its hall breaks.
  - Together:
    - the adepts' quicksilver slows you while the homunculi run to it to
      mend;
    - lure the imps onto the quicksilver and it fumes, choking the
      adepts;
    - lure the adepts into the speculum's beam;
    - the tender keeps the golems and sentinels up, until you deal with
      it and let out everything in the vats;
    - the imps want the athanor's fire more than they want you.
- **Its master, painted by hand.** The Divine Alchemist is now painted
  one pixel at a time, at its full 128 pixels: an eye as big as a cart,
  its iris a vortex of gold and violet turning in on itself around a
  pupil like a hole in the world. It has:
  - a bezel of gold, ridged and studded, with twelve sockets round it and
    a gem of each element in each (its arms still come out of them);
  - the three rings of a great armillary turning round it, each in its
    own tilt, the far halves behind the eye and the near halves over it,
    over eight frames;
  - a crown of three alembics bubbling over it, a pendant spire with a
    violet gem under it, and two phials swinging on chains;
  - its vortex trailing down to the floor.
  Risen, its eye goes to blood and fire, and its rings keep turning.
- **Fixes along the way.**
  - A furniture stack two blocks high in a room is now cleared whole
    when a room is opened up for walking.
  - The ancient places now keep the creatures their architect sets out
    on purpose, so the vat-tenders are no longer swapped for something
    else.
- **Version 1.10.0.** Worlds from 1.9 load as before. Athanor floors you
  have already been on are laid out afresh the next time you go down.

## Round 111: The Hall of the Last Champion, made over

The seventeenth of the dungeon overhauls, and the second of the ancient
places. The Hall is a hero's barrow in the hills of Velmarch, a memorial
and a prison at once: the Champion's companions sealed him in while he
could still beg them to. The feeling is solemn grandeur gone to grief, and
reverence turning to dread the deeper you go. Pale sandstone in long
courses, friezes of the old wars, bronze and old gold, his faded banners,
laurels, candles still burning and the town's flowers at the door. Long
processional halls with alcoves and a raised gallery along them. Each floor
is one stage of what happened:

- the Hall of Honours, the memorial still whole, a red runner down its halls;
- the Hall of Trials, where his companions made their last stand: cracked
  flags, barricades, the fallen;
- the Sealed Barrow, the curse growing green-black out of the cracks.

- **Drawn afresh.** Every tile and thing in the Hall is painted by hand.
  - **The walls.** Pale sandstone in long courses, each block a little
    different, worn at the corners, moss in the low joints. Also:
    - a frieze of the old wars in relief (spearmen marching; the
      Champion with his sword up and the sun behind him);
    - his banner (the sun of his order on red, or his sword), faded and
      frayed;
    - a bronze plaque of the names of the fallen, green with age;
    - a round shield with crossed spears, and a bronze laurel;
    - the bronze oath-door;
    - the wall the curse broke out of, an eye in it that opens and shuts;
    - a step's face and a sunk floor's.
  - **The floors.** Square sandstone flags worn smooth, the same cracked
    and stained, the red runner with its gold border, and the curse
    spreading over the flags. The wall tops are a dark stone, so the
    rooms stand clear of it.
  - **The things set about.**
    - Statues of the heroes before him (a knight on his sword, a huntress
      with her bow), the folk's flowers at their feet.
    - Kneeling-stones of his four virtues (sword, open hand, sun,
      laurel), which kindle gold when knelt at in order.
    - Ward-stones, sealed and shining or cracked with the curse seeping
      out.
    - Memorial stones, with candle and coin once something's left.
    - The Company's long table and benches, the hearth, suits of plate,
      training dummies, the squires' cots, racks of arms.
    - Bronze braziers, columns with a laurel hung on them, the curse's
      growth, the oath book, votive candles, a barricade from the last
      stand, a fallen man-at-arms.
- **Rooms the Hall has.** Its floors are laid out by its own architect
  (see `src/world/deeps/champion.js`), beside its old rooms. Every floor
  keeps at least one of the old works (a trial, the statues, the blades,
  the tombs, the arena, the reliquary), and the old rooms are dressed in
  its own things. Deeper down every room shows the last stand
  (barricades, the fallen) and then the curse.
  - **The hall of honours.** On every floor: a long nave with the red
    runner down it, columns in pairs and braziers at its end. A gallery
    runs two deep along the back wall, a step up at each end, with
    statues of the heroes along it. Banners, friezes and plaques line
    the walls. Squires below, the huntress's shade up on the gallery.
  - **The feast-hall.** The Company's long table and its benches, the
    hearth at its end, shields on the walls, a toast cut in the table.
    Shades still sit at the table.
  - **The oath chapel.** His oath in bronze on the wall, four
    kneeling-stones in a row in no particular order, and the bronze
    oath-door in one wall with his cache behind it. A keener kneels at
    the stones.
  - **The barracks.** The squires' cots along the wall with plate on
    stands between, training dummies, a rack, the squire's diary.
    Squires asleep, and a sentinel drilling them deeper down.
  - **The wound.** Where the curse broke out of the stone. It grows over
    the floor from the cracked wall (wider the deeper you are), with
    lumps of it standing up. Ward-stones stand round it, most of them
    cracked. Curselings, and a sentinel.
  - **The hall of the fallen.** Memorial stones in rows, each with a name
    and how they fell, flowers, candles, plaques; a keener kneeling.
- **What's at work there** (see `src/game/championwork.js`).
  - **The oath.** Kneel at the stones in the order of his oath, as his
    plaque gives it. Each kindles gold, and with the last the oath-door
    swings open. Kneel out of order and the lit stones go dark, the curse
    bursts up at you, and curselings come.
  - **The wards.** Around a cracked ward the curse's growth burns whoever
    stands on it, and gives up a curseling every so often while you're
    near (three at most at a time). Kneel at a ward and hold still by it
    for three breaths and it seals (two curselings come for you as you
    start). Move and the words break off. Seal them all and the growth
    burns away, and every curseling near it with it.
  - **The memorials.** Each stone tells you whose it is. Leave a coin and
    a candle's lit there; the first time on a floor, you're remembered
    (+2 endurance for a while).
  - **The fallen.** A squire, sentinel or shade struck down lies for
    twenty seconds. If a curseling gets to it, it gets up again with the
    curse in it: tougher, harder-hitting, and edged in green light.
  - **The keeners.** A fight near one, or a grave or chest of the dead
    opened near one, and she wails: everything asleep near her wakes.
  - What's been done (oath-doors opened, wards sealed, memorials given
    to) stays done when you come back to the floor.
- **What's written there.** Every Hall has its Champion by name and what
  he killed the fourth time (the Wyrm of the Ashen Fells, the Hollow
  King, the Many-Eyed Thing under the hills, the Mother of the Deep), and
  what it left in him. It also has his companions (the huntress, the
  priest, the shield-bearer, the squire), the battles of his wars named
  for the country round the town, and the order of his oath. Its papers
  come from all of that (see `src/world/deeps/championlore.js`):
  - his oath, the plaques of the fallen, the Nine Wars;
  - the squire's diary, a companion's last letter, the priest's account
    of the curse, the rite of the wards;
  - a toast cut in the long table, notes clutched by the fallen,
    memorial names, the last page of the Company's book, and his barrow.
- **Its new creatures**, each painted by hand and made to work with the
  others. The squires and sentinels stay; the banner-wraith is repainted.
  - **The Huntress's Shade.** A hooded ghost of grey-blue light, her
    cloak thinning to nothing below. She keeps to the high ground (the
    gallery) and shoots down, and her arrows pin you a moment.
  - **The Curseling.** A dog-sized lump of the curse, many-eyed, on six
    thin legs. It bites, but it would rather find the fallen and crawl
    into them.
  - **The Keener.** A grey-veiled woman from the town come to keen for
    the dead, kneeling and weeping. She never fights; she wails.
  - Together:
    - the squires hold you below while the shade pins you from the
      gallery;
    - every squire you cut down is a body for the curselings, so kill
      them first;
    - the wraith rallies the dead;
    - a fight near a keener wakes the room.
- **Its master, painted by hand.** The Hero is now painted at his full
  128 pixels, twice a man's height in battered plate trimmed in gold. He
  has:
  - his crested great helm with horns of gold and his eyes like coals in
    the slit;
  - broad pauldrons in lames, the sun of his order on his breast;
  - a red cloak in tatters;
  - a greatsword point-down in his fist and a blue kite shield with the
    sun on it;
  - a stride of four steps.

  Every form the curse gives him is painted too: his breast split into a
  toothed mouth; his sword-arm a claw or a blade of bone; his shield-arm
  a tentacle; his helm burst open on stalked eyes; his legs a writhing
  mass of tentacles; and dragon's wings.
- **Fixes along the way.**
  - Creatures in the ancient places now keep the colours they're painted
    in (they were being washed toward the frost look of Velmarch's other
    old places).
  - An arrow can now carry its own effect when it hits.
  - A creature risen with a curse in it shows it.
- **Version 1.11.0.** Worlds from 1.10 load as before. Hall floors you
  have already been on are laid out afresh the next time you go down.

## Round 112: The Sundered Reach, made over

The eighteenth of the dungeon overhauls, and the third of the ancient
places. The Reach is in the red country of Ostria: a mesa where the
Sky-Watchers lived in the rock and read the stars from the top, until one
night the sky split over it and something climbed down on long legs and cut
its way in. The feeling is vertigo and wrongness, and a lost people: warm
red stone in its strata, adobe, painted pots and woven blankets, against
the cold black glass of the void growing through it with the stars inside.
Each floor is one stage of what the void has done:

- the Mesa, the dwellings mostly whole, glass only in the cracks;
- the Fault, the stone crazed, chasms open to the nothing;
- the Between, black glass underfoot (only the homes still on stone),
  rocks floating loose, the tear.

- **Drawn afresh.** Every tile and thing in the Reach is painted by hand.
  - **The walls.** Red sandstone in its strata, in three cuts (one with a
    seam of the glass through it). Also:
    - murals of the sky-disc and the people under it;
    - niches with a jar and a bowl;
    - the Watchers' star chart;
    - the stone gone to black glass, stars moving in it;
    - a seam with nothing behind it.
  - **The floors.** Sandstone slabs laid as they split, each its own tone,
    in four cuts so no two rooms look tiled. The same crazed with veins
    of glass. Faceted black glass, lit along its edges. The abyss (black,
    and the stars far down in it). The phase-bridge of violet light. A
    woven rug, and the kiva's lid. The glass and the abyss look nothing
    alike, so you can always tell what will hold you.
  - **The things set about.** Void crystals, painted pots, the grinding
    stone, the loom, the hearth, spirit figures, the four sighting-stones
    (each turns through its four signs, and lights when set), rocks
    floating in the air, the tear stood up in the middle of a room,
    offering bowls, baskets, bones, shards of glass, braziers, the
    elder's sky-journal, and sighting cairns.
- **Rooms the Reach has.** Its floors are laid out by its own architect
  (see `src/world/deeps/rift.js`), beside its old rooms. Every floor
  keeps at least one of the old works (the rift pairs, the fractures, the
  echoes, the shards, the shard-storms, the gravity wells, the flicker),
  and the old rooms are dressed in its own things.
  - **The dwelling.** On every floor: the hearth with a rug before it,
    the grinding stone, the loom and the pots. A loft runs along the back
    wall, two high, up a ladder, with baskets and pots up there. Watchers'
    echoes at their chores.
  - **The observatory.** The kiva's lid sunk in the middle of the floor,
    with the four sighting-stones round it at the quarters. Also the star
    chart on the wall, the elder's journal, cairns and a brazier.
  - **The fault.** A chasm of the abyss right across the room, two wide,
    with two phase-bridges well apart. Crystals either side, and a
    stalker on each bank.
  - **The crystals.** A cavern grown full of the void's crystals, black
    glass at its heart, shardbacks grazing and a weaver among them.
  - **The shrine.** Spirit figures and offering bowls along the back
    wall, murals, a rug, braziers, watchers' echoes knelt.
  - **The breach.** Where the sky came down: the tear in the middle,
    black glass round it, rocks floating, and a rift pair either side.
    Stalkers and motes.
- **What's at work there** (see `src/game/riftwork.js`).
  - **The sky-dial.** Turn each sighting-stone to the sign that stood at
    its quarter the night the sky split, as the elder's journal and the
    star chart have it. With the last, the kiva's lid falls in on what
    the Watchers hid down there, and what's scratched on the kiva wall.
    It stays open when you come back.
  - **The chasms.** Step onto the abyss and you fall: you come to where
    you last stood, hurt. Anything that walks and is knocked in is gone,
    so drive them in. Nothing walks into it, or paths over it, of itself.
  - **The phase-bridges.** There a while, then they shimmer, then they're
    gone, then back. The two over one chasm keep different time.
  - **The threads.** A weaver strings a thread across the floor at you
    that sticks you where you step in it. While you're stuck, the
    stalkers come for you.
  - **Bursts.** A shard mote going up snaps the threads near it and
    turns the shardbacks near it.
  - **The shardbacks.** Let be, they graze. Struck, or near a burst, they
    turn on whoever's nearest. Killed, their crystals go up and cut
    whatever's beside them, yours or not.
  - **The watchers' echoes.** Come near one and it lives a moment of
    their last evening at you. Kill one and what was in it comes back
    wrong.
- **What's written there.** Every Reach has the mesa's name in the old
  tongue, the Watchers' elder, potter, weaver and a child, and how the sky
  stood that night (the same on every floor). Its papers come from all of
  that (see `src/world/deeps/riftlore.js`): the elder's sky-journal, the
  star chart, the murals, the potter's marks, the spirit figures, what's
  scratched in the kiva, where the sky came down, and the echoes'
  memories.
- **Its new creatures**, each painted by hand and made to work with the
  others. The void stalker and the shard mote are repainted; the echo
  shade stays.
  - **The Rift Weaver.** A long-legged thing the size of a dog, its body
    a lantern of black glass with stars inside. It keeps off and strings
    threads.
  - **The Shardback.** A beetle as big as a pony, its shell of the mesa's
    red stone with three of the void's crystals grown out of it. Neutral.
  - **The Sky-Watcher's Echo.** One of the Watchers in warm light, a
    woven blanket on their shoulders, an arm raised to point out a star,
    fading away below. Peaceful.
- **Its master, painted by hand.** The Rift Crawler is now painted at its
  full 128 pixels:
  - a long plated thorax of blue-black chitin, each plate lapped over the
    next, spines of void-glass along its back;
  - a ringed neck lit cold at each joint;
  - a head crowned with horns of glass and six eyes;
  - two arms out of its head ending in curved blades of glass;
  - an abdomen of the void, stars inside it and the rift down it opening
    and closing as it breathes.

  Risen, the rift tears wide and the void spills out of it. Winding up,
  its mandibles spread and its mouth lights. Its long legs are still the
  game's own, stepping each foot where it falls.
- **Fixes along the way.**
  - Some of the old places' papers (the Champion's battles, the grove's
    wishes, and now the Watchers' names) shuffled their word lists in
    place. The same place could then tell its story differently from one
    visit to the next. Each now keeps its own.
  - Nothing that walks will step or path onto the abyss.
- **Version 1.12.0.** Worlds from 1.11 load as before. Reach floors you
  have already been on are laid out afresh the next time you go down.

## Round 113: The Gullet of the World, made over

The nineteenth of the dungeon overhauls, and the last of the ancient
places. The World-Worm ate the first kingdom of Ostria whole, its city and
its river and its king, and went down into the earth to sleep it off. The
Gullet is its bore, down through the earth and through the swallowed city.
The feeling is weight and warmth and a whole people swallowed. Earth packed
hard by the worm's passing, scored by its rings, with roots let down
through the roof and grit trickling. Caught in it, or lying whole in the
dark, the river kingdom's city: mudbrick under flaking plaster, friezes of
lapis-glazed brick with yellow lions striding, flat roofs up ladders, the
temple's stepped terraces, the canal. It is cramped bores between bigger
chambers, its heights the city's own. Each floor is one stage of how far
down:

- the Bore, the worm's tunnels, the city glimpsed in their walls;
- the Swallowed City, its streets, its temple, its canal;
- the Belly, slick with what it digests, its eggs and its shed skins.

- **Drawn afresh.** Every tile and thing in the Gullet is painted by hand.
  - **The walls.** Packed earth (three of it), its ring-grooves, pebbles,
    roots. Also:
    - where the bore cut through the city, a slice of mudbrick and a
      glazed course caught in the earth;
    - the city's mudbrick under flaking plaster;
    - a glazed frieze of a striding lion, or of rosettes;
    - a house's doorway under its palm-log lintel;
    - the river god in relief, the waters streaming from his vase;
    - a clay tablet set in the wall;
    - a doorway bricked up in haste, bitumen in the joints and a clay seal
      over them;
    - the belly's earth, runnelled by what drips down it;
    - a terrace's glazed face, and a sunk floor's.
  - **The floors.** Packed earth, the city's brick paving laid in squares,
    the belly's slick earth, the silt the river leaves, the temple's
    glazed tiles, a barge's reed deck.
  - **The things set about.** The worm's eggs, a broken column with its
    bronze palm capital, a fallen slab of the lion frieze, storage jars, a
    bread oven, a well, a market stall, a cart, the god's offering table,
    the river god, the sluice wheel, a sunk reed barge, the worm's shed
    skins, the swallowed hoard, the king's chair, clay tablets, hanging
    roots, the grit under a cracked roof, clay lamps, the bones of the
    swallowed.
- **Rooms the Gullet has.** Its floors are laid out by its own architect
  (see `src/world/deeps/gullet.js`), beside its old rooms. Every floor
  keeps at least one of the old works (the acid, the eggs, the quakes,
  the leech-pools, the throats, the nests), and the old rooms are dressed
  in its own things, their eggs the worm's own.
  - **The bore.** On every floor: a long passage of the worm's, roots
    hanging, the roof cracked in places, and a column or a slab of frieze
    it brought down with it. Borers under the floor.
  - **The street.** The city's paving, the house fronts along the back
    with their flat roofs two high up a ladder (jars and a lamp up there).
    A well, ovens, a stall, a cart. The Swallowed at the well, a spitter
    on the roofs, a leech below. A household's bricked-up door off it.
  - **The temple.** The god's terraces of glazed brick in the middle of
    the floor, a step and then two up. His table and his statue are at
    the top, the king's annals and the friezes on the walls. The Swallowed
    kneel on the steps.
  - **The canal.** A channel of acid down its length where the river was,
    a footbridge of brick across it, and a barge sunk out in the middle
    with its cargo aboard. The sluice wheel stands at the channel's head.
  - **The clutch.** The worm's eggs in clutches, the clutch-mother among
    them, larvae.
  - **The shed.** The worm's old skins standing in rings, the roof
    cracked.
  - **The hoard.** What the kingdom kept, swallowed: gold going green,
    the king's chair, columns, the lion frieze fallen. Its guards.
- **What's at work there** (see `src/game/gulletwork.js`).
  - **The tremors.** Now and then the Sleeper turns over. Where the
    roof's cracked (grit lies under it), it comes in a breath after the
    ground shows it coming, on whoever's under it, yours or theirs. Lure
    them under.
  - **The sluice.** Turn the canal's wheel and the river runs again. Its
    acid washes away, what lived in it drowns, and the barge's cargo is
    there for the walking out. It stays turned.
  - **The god's table.** Lay something to eat on it and the river god's
    favour is on you a while: acid can't burn you, anywhere. Fish keeps
    it on you twice as long.
  - **The bricked-up door.** A household bricked themselves in behind it,
    with their bread and their lamp, until it passed. Break it in: three
    blows. Every one is loud: what sleeps near wakes, and the roof shifts.
    Behind it are their cache and their last words.
  - **The clutches.** The eggs hatch as you come near. A borer coming up
    under them, or their mother screaming, hatches the lot at once.
  - **The Swallowed.** Come near one and it leads you to the bricked door
    its people have always known about, or to the god. Hurt one and
    they're gone, all of them, for the floor.
  - What's been done (doors broken in, sluices turned, the god fed) stays
    done when you come back to the floor.
- **What's written there.** Every Gullet has its kingdom's name in the old
  tongue, its city, its last king and which year of his reign it was, the
  river god's name, a scribe, a household. Its papers come from all of
  that, and from the town nearest it (see `src/world/deeps/gulletlore.js`):
  - the king's annals, accounts, a school tablet, a letter never sent;
  - the god in relief and on his statue, the sluice's post, the king's
    chair;
  - the household's last words, where the kingdom went;
  - what the Swallowed whisper.
- **Its new creatures**, each painted by hand and made to work with the
  others. The gut leech, the acid spitter and the maw larva are repainted.
  - **The Borer.** A ringed, eyeless worm the length of a man, the worm's
    own young. Under the floor you see only the earth humping up where it
    goes. It comes up under you (the ground cracks a breath first: step
    off it) and throws you off your feet.
  - **The Clutch-Mother.** A great pale grub bloated with eggs. She lays
    one every little while, and hurt badly she screams and every egg near
    her hatches.
  - **One of the Swallowed.** The children's children's children of the
    people the worm ate, grey-pale and big-eyed, keeping the lamps lit.
    They never fight.
  - Together:
    - a borer throws you off your feet for the leeches and the spitters;
    - a borer coming up under a clutch hatches it;
    - the mothers keep the larvae coming;
    - the roof comes in on them as much as on you.
- **Its master, painted by hand.** The Alinelidan's head is painted at its
  full 128 pixels:
  - a great blunt mass of grey-pink hide in folds, ring on ring;
  - a crest of old bone plates with horns out of them;
  - pale blind spots where its eyes were;
  - its round maw, shut by four toothed jaws.

  Biting or winding up, the jaws peel back on the rings of its teeth going
  down into its throat, the bile glowing and its tongues writhing out.
  Risen, its hide flushes dark and the bile runs out between its lips. The
  rings of its body behind it in the world are painted too, at four sizes.
- **Fixes along the way.**
  - The river god's favour keeps acid off you everywhere it burns.
  - The Gullet's old works speak of earth and the worm turning, not of a
    gut.
- **Version 1.13.0.** Worlds from 1.12 load as before. Gullet floors you
  have already been on are laid out afresh the next time you go down.

## Round 114: Fixes, and the barrow's heights

A round of fixes from play, and a barrow with more ups and downs.

- **The barrow.**
  - **The ship.** Its hold has a ladder up the inside of the hull, aft, so
    you can climb out again. Its sides are planked all the way down, and
    so are the stem, the stern and any gap where the hold met a doorway.
    No earth shows in the hold.
  - **Heights within a floor.** Guard rooms raise a gallery at the back for
    the spears. Shrines and hoards keep what they hold up a step at the
    back. Pillared halls let their nave down a step between the pillars,
    and a long hall has a gallery at the back as well: down and up again.
    The charnel's bones lie deepest in a sunken bone-pit. Every raised or
    sunken floor has steps up or down, in every land's barrow (its own
    flags, or flagstone).
  - **The corpse-light** drifts slower, keeps a few paces off, and throws
    cold fire at you every few seconds. It burns and slows you, and you
    can roll out of it.
  - **The tomb rats** bite. They no longer skulk forever waiting for a pack
    of three.
  - **The old hound** no longer jumps about: it walks wherever it leads
    you. It doesn't run from you holding a bone. It comes up wagging, and
    if you drop bones it goes to them and eats them.
- **Every old place.**
  - **Floors.** The plain tile is laid most (half the floor), the ones with
    something in them less and less. Where one floor meets another, a
    ragged dithered edge of the one blends into the other.
  - **Stairs** everywhere climb toward the higher side. Many were back to
    front in the mines, crypts, catacombs, groves, forges and vaults.
  - **Pools.** Pools, troughs, tidepools, springs, bile and brine, and the
    flooded halls, lie in the floor, flush with it. They no longer sit on
    top of it. A drained flooded hall leaves its floor. The sea cave no
    longer builds its benches out of water.
  - **Encounters.** No room sets more foes on you than its tier allows:
    three at the first tier, four at the second and third, five at the
    fourth. A master and its guardians aren't counted.
- **The time crystal.** If the way in, rebuilt round you, would shut you
  in, you're set down on open ground just outside it.
- **Cells.**
  - A town's cell door is locked while anyone is in there: a prisoner of
    war, one of the town's own, or you.
  - With a lockpick, clicking it opens the lock window (a jail's lock is a
    good one).
  - Let out, a prisoner sees the door open and goes: a prisoner of war
    runs for home, a townsfolk prisoner slips away. A broken-down door
    does the same.
  - If the watch sees you do it, it's a new crime: freeing a prisoner.
- **Houses.** Standing in someone's doorway at night (after knocking, say)
  no longer counts as trespassing. Only inside the walls does.
- **The coach.**
  - The coachman sits on the bench of his coach at the stand from six in
    the morning until nine at night. Only then will he take you anywhere.
    After that the coach stands empty.
  - The coach you climb into is the one from the stand, with him driving.
    No second coach appears, and he doesn't pop up on it.
  - The stand stays empty until the coach is back from the trip.
- **The weather.** From one kind into another (out of a thunderstorm into
  a blizzard, rain into snow as you come up into the cold), what's falling
  eases off over a few seconds, the storm's wind with it, and then the new
  weather builds.
- **Speed.**
  - **Skipping days** no longer seems to freeze the game. The work is
    spread over frames, a town at a time, instead of six hours of a
    hundred towns in one frame (a few seconds each, on a long skip).
  - **Weddings** no longer stall. Food with bites out of it on the tables
    was read back off the screen to cut the bites, over a second at a time
    for each new dish. It's now cut out directly.
- **Version 1.14.0.** Worlds from 1.13 load as before. Floors of old places
  you have already been on are laid out afresh the next time you go down.

## Round 115: Smoother, and lighter for whoever joins you

A round of speed-ups, measured before and after, with nothing about play
changed. The work averaged only a few milliseconds a frame anyway (a city
of 90 people about 2.6 ms, a dungeon floor's 20 to 40 creatures under half
a millisecond), so the work went into the frames that stalled.

- **Towns.**
  - **The morning's business.** A town you're in, or one just coming into
    view, used to work through its whole day of business at once: births,
    weddings, streets, laws, trade, the look for a pier. That took up to a
    quarter of a second in one frame. It's now worked through a few
    milliseconds a frame, as the far towns' always were. Its hours wait a
    moment for it.
  - **Towns laid out ahead.** A city near you used to be laid out all at
    once as you walked toward it, a frozen frame of up to a fifth of a
    second. It now goes first in the queue of towns laid out a few
    milliseconds a frame.
  - **The look for a pier** is made a few rows at a time, ahead of the
    day's business that needs it. It's used only if the town hasn't
    changed in the meantime, and it finds exactly the same spots.
  - The worst frame in a day of a city, at its busiest hour, is down from
    over 130 ms to about 40 ms.
- **Dungeons.**
  - **Climbing out.** The ground about an old place's way in is kept while
    anyone's below. Coming up no longer lays it all out again, so leaving
    takes a few milliseconds instead of a tenth of a second.
  - **Creatures with nowhere to go** (a mourner after a candle it can't
    reach) no longer search thousands of squares every frame. They try
    again a moment later.
- **Drawing.**
  - Nothing is read back off the screen to draw a dropped item, a sign's
    icon, a crumb of food, a jewel's glow, a dish, a master's shape or its
    death motes. Each such read stalled the frame, over a second at a
    time on a slow machine, the first time a town's signs came into view.
    The pixels are kept from when each picture is made.
  - Pointing at a wagon reads its own picture's pixels, not the screen's,
    every frame the mouse is over it.
- **Playing together.**
  - **The floor's plan.** Each time you went down a floor in someone
    else's world, your machine laid the whole floor out again just to
    draw its map. The host now sends the plan, once a floor, packed small.
  - **What's sent.** The host works out each thing's state once a frame
    for however many of you are playing, not once for each of you. With
    three guests in a city that halves the host's sending work.
  - Guests otherwise only draw, light, point and play the weather's
    sounds: everything else is already the host's.
- **Version 1.15.0.** Worlds from 1.14 load as before; nothing in a save
  changes.

## Round 116: Seen, and fair

Things in the old places you couldn't see, or couldn't tell how to
handle, made plain to the eye. Explanations that were standing in for a
visual are gone. And the coaches, sorted out.

- **Nothing in the dark you can't see.**
  - **Lantern jellies and shrimpkin** were drawn almost fully transparent:
    a jelly was just a light, a shrimpkin nothing at all. Their see-through
    colours were written as fractions (0.45) and read as out of 255. Now
    they're read as fractions, which also fixes the glimmer, the lemur and
    the faint parts of a dozen other creatures and masters.
  - Every creature on a floor of every kind of old place was checked: each
    one shows up where it stands.
- **Attacks you can see coming.**
  - **The lantern jelly** gathers its light before it stings: brighter and
    brighter, crackling, the squares around it lit up, for most of a
    second. Step away and it stings nothing. (It no longer bites like
    anything else as well.)
  - **The moray** had lost its hole. When a floor's creatures were set out,
    a moray's hole and the way it faces weren't passed on, so it sat
    facing nowhere in particular and never struck. (The ash-smiths lost
    their anvils and the grotto's drowned divers their lying in the sand
    the same way. Both fixed.) It now reaches the fan of ground before its
    hole, three deep and three wide. That ground reddens and it hisses for
    a moment before it lunges and drags you toward its hole.
- **Hazards you can see.**
  - **Urchin beds** in the Tide Grottos are drawn as clusters of black,
    spined urchins, glowing faintly purple. At high water their spines
    stand up out of the surface with the water ringing them, so you can
    always see where not to step.
  - **The broch's gale**: while a slit whistles, the line the gust will
    blow down is shown on the floor.
  - **The vault's bolt plates** are bronze-rimmed slabs with a ring cut in
    them, plain to see among the bricks, not bricks laid a hair
    differently.
  - The words that explained these (and the warren's hollow floor and the
    gut's heaving ridges, both already plain to see) are gone.
- **The crossbow** lies across its square, its prod standing across the
  end, the string drawn back in a V and a bolt laid in it. It no longer
  sits corner to corner like a pick.
- **Coaches.**
  - **Not every realm runs them.** An empire always does; of the rest,
    about half, differently in every world. Towns of the others (and towns
    of no realm) have no coach, and no coach goes to them.
  - **Where a coach pulls up.** It used to drive straight into the coach
    standing at the far town and vanish. Now it comes in at the way into
    town on the side it came from, each side with its own spot. If that's
    where the town's own coach stands, it pulls up beside it, a pace
    between them. You're set down beside it.
  - **It goes home.** It waits a little where it set you down, then drives
    back to its own town, seen the whole way. Back at its stand, it's
    there to be had again.
  - **Getting down.** Space gets you down from the coach, as does F
    (whatever's in your hand: F with food in it used to eat it instead).
    Within the first 10 seconds you get your fare back and the coach turns
    about for its stand. After that, no fare back, and it goes on without
    you to where it was going, and then home.
- **Version 1.16.0.** Worlds from 1.15 load as before; nothing in a save
  changes.

## Round 117: Tiers you can see, and fixes from play

- **Fixes.**
  - **The wobbling screen.** Two things could make the view swing about,
    slide off and leave you unable to act:
    - **Taken dancing by a fairy ring** (the Hollow Hills): the view
      chased you round the ring, step after step. It now holds still on
      the ring's middle while you dance. When the dance ends you're set
      down on the nearest open ground that isn't ring (it used to try
      only the four squares beside you and could leave you on the ring,
      to be taken again and again). The ring won't take you again until
      you've stepped clear of it.
    - **A drawing error.** If anything went wrong mid-drawing, the
      picture's turn or shift was left in place, more each frame. Now
      the picture is put straight after any such error, so it can't
      build up from frame to frame.
    - A cutscene that hits an error now ends instead of holding you still
      for good.
  - **Sound.** In a world opened to others, the host's sounds could be
    judged from wherever your character was when the world was opened,
    so after a respawn or a load nearly everything was "too far off" to
    hear. Sounds are now heard from where you are. Sound put to sleep by
    the browser or the machine (headphones swapped, the lid shut) wakes
    again by itself, and a failed start of the sound system is retried
    on your next click or key instead of leaving you silent all session.
  - **Chests behind iron bars.** You can no longer open, loot or break
    anything through iron bars, a shut cell door or a wall. Reaching over
    a counter still works.
  - **Missing pictures.** The Gilt Chalice, the Saint's Relic and the
    Jailer's Keys have pictures of their own (they showed the magenta
    "missing" square). So do the windmill sail, quicksilver, acid and a
    set-down parcel. Every other item and block was checked.
- **Tiers.**
  - **On the map.** Every old place has a badge beside its icon: bronze
    with one pip for tier I, silver with two for tier II, gold with three
    for tier III. A tier III place is alight: a gold ring breathes out
    round it and three sparks circle it. Its tooltip names the tier.
  - **Grander ways in.** An old place turned back to a higher tier has a
    grander way in, built out in front of it and never across its door:
    - Tier II: a paved approach, two pillars flanking it with fires lit
      on them, and a post with a fire at each corner.
    - Tier III: a longer, wider, edged approach with fires lining it, an
      arch over its start, two more pillars, and tall marble columns with
      fires at the corners.
  - **Turning a place back with a time crystal** now rebuilds it before
    your eyes: as the clock runs backwards, its stones fly in out of the
    light and set themselves, from the ground up and the middle out.
    Nothing is set where anyone is standing, and anyone left inside when
    it's done is stepped out in front of it.
- **Relic shards at an anvil.** Shards are no longer used from your belt.
  At an anvil, press Relic shards (H): put a relic from your pack in the
  relic slot and shards in the shard slot, see the radius before and
  after, and press Set. Nothing leaves your pack till you do.
- **Item descriptions, said plainly.** Every item's description now says
  what it does, with numbers, instead of hinting at it. For example: the
  Phase Blade "pierces 60% of a shield's block and of armour"; relics
  give their circle's radius and exactly what they do in it; the
  masters' trophies give their duration and recharge time; quest items
  say who to give them to; trade goods say what a merchant pays. The
  Kavorent Visor, Carapace and Treads promised things they don't do
  (seeing in the dark, silent steps); those claims are gone.
- **Version 1.17.0.** Worlds from 1.16 load as before. A place you have
  already turned back gets its grander way in the next time its ground
  is laid out.

## Round 118: Playing together, and townsfolk upstairs

- **A guest couldn't skip their opening.** Openings are skipped with
  Enter, but in someone else's world Enter is kept on your own screen to
  open the chat, so it never reached the host, who plays the opening.
  While an opening or a scene is playing, a guest's Enter now goes to the
  host and skips it. The rest of the time it still opens the chat.
- **Doors didn't swing in a shared world.** The host passes every change
  to the world on to its guests. Doing that, it dropped what the block's
  state had been before, and a door's swing is worked out from that, so
  no door swung, not even on the host's own screen. Guests also received
  a door opening as a whole new block rather than a change of state. Both
  fixed: doors swing open and shut on everyone's screen (chairs pulled
  out slide too).
- **No HUD or windows for a guest.** Everything drawn over the world (the
  HUD, the minimap, the guild strip, the boss's bar, each window, the
  notices, the tooltip) is now drawn on its own. If one part goes wrong,
  the rest are still drawn; the error is logged once, not every frame.
  The drawing state is also reset before the HUD is drawn, so nothing
  left over from drawing the world can leave the HUD invisible. This
  couldn't be reproduced on demand, so these are safeguards rather than
  a single fix.
- **Townsfolk sent back down from upstairs.** Anyone found standing on a
  house above street level was assumed to be on its roof and put back
  down on the street every two seconds, including people who had just
  climbed the stair to an upper floor. Now only someone out under the
  open sky (on a roof or a wall top) is brought down; anyone with a roof
  over their head is left where they are.
- **Version 1.18.0.** Worlds from 1.17 load as before; nothing in a save
  changes.

## Round 119: Who sees what

- **Lockpicking seen through the floor.** Whether anyone saw what you did
  (a lock picked, a theft, a crop taken, a door broken down) took no
  account of height, so someone a storey above or below you, within a few
  paces, saw it through the floor between you. Now nobody more than a
  couple of steps above or below sees it, and anyone else only by a clear
  line at your height.
- **A guest's HUD during cutscenes.** On a guest's screen the HUD (hearts,
  belt, minimap, guild strip, the fishing reel) stayed up through their
  opening and through cutscenes. It's hidden while either plays, as it
  always was on the host's own screen.
- **Players on another floor drawn in your room.** Indoors, the storeys
  over you are cut away so you can see your own floor. Anyone standing up
  on one of them (another player, or the townsfolk upstairs) was still
  drawn at their own height, floating over your room where the floor
  they stand on had been cut away. Anyone a storey under the floor you're
  on was drawn over it too. Neither is drawn now. You see them again when
  you're on their floor.
- **Version 1.19.0.** Worlds from 1.18 load as before; nothing in a save
  changes.

## Round 120: Tier numerals, and a clear way into the boss's hall

- **Tier on the map.** The tier badge beside an old place's icon is now a
  small numeral, I, II or III, on the corner of the icon itself, in the
  tier's colour: bronze for I, silver for II, gold for III. A tier III
  place still glows on the map.
- **A clear way in.** A boss's hall could have something solid (a statue,
  a column, a pillar) standing just inside its doorway, in the way as you
  came in. The doorway's tile and the ones either side of it, three paces
  into the hall, are now kept clear of anything solid. A chest or lever
  there stays, and so does a raised step of floor you can walk up. (Old
  dungeon floors already laid out keep what they had until they're laid
  out again.)
- **Version 1.20.0.** Worlds from 1.19 load as before; nothing in a save
  changes.

## Round 121: Governing a town

You can now hold a town's office, and run it.

- **Standing for mayor.** Once you've been a citizen of a town for three
  days, file to stand at its town hall (talk to the mayor: ¤20 in a village,
  ¤40 in a town, ¤80 in a city, for the treasury). The town votes four to
  six days later. The campaign window (**N**) shows the race as it stands,
  and how each faction leans: yours, unsure, or not. Make up to three
  pledges to factions (lower taxes, bread for the hungry, better pay for
  the watch, building, feast days, a law they want); each wins that
  faction over now, and becomes a promise you must keep within ten days of
  taking office. Speak in the square once a day to win over the undecided
  of one faction. Put money into the campaign, and talk to townsfolk one at
  a time ("What do you make of the vote?"). On the night of the count the
  ballots drop into two heaps, and you're elected or not.
- **Taking office.** The old mayor steps down. A steward, one of the
  townsfolk, keeps the hall and the town's daily business, and does all the
  mayor used to for everyone else (citizenship, letters, licences). You get
  the town's Chain of Office, and pay from its treasury each day (its
  charter sets how much).
- **The council window (N).** The council sits every morning at ten. Seven
  pages:
  - **Sitting:** the day's matters, drawn from what is really going on in
    the town: thin coffers or money to spare, a law the town is pressing
    for (with the reason: fights, night-time trouble, poaching), the
    hungry, a spate of thefts or a long calm, a building it lacks (tavern,
    smithy, bakery; more with ambitious works), a feast day, a realm decree
    the town falls short of. At most four at a time. Each choice says what
    it will do: to the treasury and taxes, and to each faction (▲ better,
    ▼ worse). Decide one in the hall and the council votes there and then.
    The chamber shows your councillors as themselves behind the long
    table; each raises their vote in turn, and the wax seal comes down:
    CARRIED or DEFEATED. Away from the hall, your word goes by letter and
    the council votes at the next sitting. What's carried is done at ten
    the next morning.
  - **Treasury:** what's in it, sitting by sitting; what comes in and goes
    out. Set the tax with ◄ ►, and the four budget lines (watch pay, relief,
    public works, feast days). Each change is a proposal for the council.
  - **Laws:** every law, how many of the town back it, and how each faction
    sees it. Propose passing or repealing one.
  - **People:** the seven factions (merchants, farmers and fishers,
    crafters, guards, clergy, elders, poor folk): how well each thinks of
    you, the reasons in numbers, what each wants most, your promises to
    them, and the town's approval over three weeks.
  - **Officers:** name a steward, a captain of the watch (one stronger
    against raiders), a treasurer (a shrewd one gathers up to a fifth more
    tax; a sly one skims), a magistrate (sets the fines without the
    council). See the council's seats and how loyal each member is. Set
    standing orders: what the steward does with whatever you leave
    undecided (taxes, the hungry, laws, building, feasts, fines, crises,
    the realm's decrees).
  - **Charter** and **Realm**: below.
- **Being overruled.** The council can vote you down, and won't vote again
  on the same choice. If the town turns against you (approval under 32 for
  three sittings), someone of the most aggrieved faction starts a recall
  petition. With enough names, the town votes on whether you stay. You can
  meet the petitioners' demands, or pay their leader to drop it (it may get
  out). Defy a realm decree and the realm answers week by week: a letter,
  then a fine, then an ultimatum (submit, pay it off, or defy it). When
  your term ends, the most aggrieved faction puts someone up against you
  (or a fellow player who filed to stand). A town that thinks very well of
  you returns you unopposed.
- **New laws only a governor can draft:** an alms law, market day, a town
  militia (raiders driven off even with no guard; ¤1 a week each for kit),
  a temple tithe (the priest feeds the hungry from it), and guild dues. Each
  does exactly what it says.
- **Charters.** Six ways to govern, each with its own vote, term, recall
  and pay, and its own friends and enemies among the factions: mayor and
  council; a town moot (everyone votes; villages start with one); a guild
  charter (the richest merchants and crafters vote, weighted by their
  purses; no petitions; taxes capped at 14%); temple rule (needs a temple
  and priest; the priest can veto; no elections, but the temple can remove
  you); a protectorate (you decree everything; no elections; an unhappy
  town grows restless and may rise); a commune (each faction one voice;
  relief can never be cut; no pay). A reform needs two votes in every
  three, under the charter the town has now.
- **Other ways into office.**
  - Appointed: the realm may offer you a town of its realm that has lost
    its head, if you're a citizen in that realm in good standing. You
    serve at the realm's pleasure, with no elections.
  - Acclaimed: a town in trouble (famine, a riot, no head) may call on you,
    if you're its friend and you're there.
  - A coup: sound out the guards. With half the watch behind you, seize
    the hall and rule by decree. Without them, it's treason.
  - Founding: lead settlers out of a crowded town (¤100). When they reach
    their spot, the village is yours, and you write its charter.
  Answer an offer from the window it opens, or with N.
- **Crises** don't wait for the sitting: raiders at the gates, a fever,
  famine, a crowd at the hall, a scandal, the realm's ultimatum, a rising.
  Each has hours to decide, shown as a burning fuse and on your HUD. It is
  your call alone, with no vote. Leave it, and your steward acts by your
  standing orders.
- **The realm.** See its decrees and whether the town meets them. Petition
  its ruler for aid, a lower least tax, lighter tribute, or a road. In a
  realm ruled by a council, a well-liked head of a town is offered a seat
  on it. The realm's decrees are then put to its council's vote, yours
  among them. Propose breaking away (two in every three): the town becomes
  a free state and you its head, setting its decrees yourself. Your
  ambitions are tracked with their progress: a second term, being beloved,
  a full treasury, growing the town, the realm's council, independence.
- **Playing together.** Seat fellow players who are citizens of your town
  on its council. When it votes, each is asked (the vote waits a little
  for them). They can stand against you when your term is up, and bring
  their petitions before your council.
- **Command console:** `office [town]` takes office at once; `office sit`
  holds the sitting now; `office crisis <kind>` brings one on; `office
  leave` steps down.
- **Version 1.21.0.** Worlds from 1.20 load as before. No town has a
  player's office yet.

## Round 122: Ruling a realm

The office you hold in a town now reaches up to a realm's throne, and a
realm can be governed in five ways.

- **Five forms of government.** Each realm is one of these:
  - a **monarchy**: you decree, and you're styled King, Queen or Monarch
    (Emperor, Empress or Sovereign once the realm has five towns);
  - a **republic**: the realm's council votes, and its Speaker serves a
    30-day term;
  - a **clan moot**: the heads of the realm's towns vote;
  - a **holy realm**: you decree, but the high priest can veto any war
    that isn't holy and any rise in tribute, and every town keeps the
    temple tithe;
  - a **merchant league**: the towns vote, each weighted by its treasury,
    and tribute is never more than a tenth.

  Each form has its own pay, and its own way of turning against you. A
  realm's name follows its form: the Republic of Tansyley made a monarchy
  becomes the Kingdom of Tansyley, and an emperor's kingdom becomes an
  empire.
- **Ways to the throne.**
  - Break your town away: you head the free republic it becomes.
  - Be named heir. An heirless monarch may name you if you govern one of
    their towns well and are known at court. You're crowned when they die.
  - Be chosen. A republic's council may offer you the speakership when
    its speaker dies, and you can stand for speaker yourself if you sit on
    it.
  - Seize the throne. Govern the capital with half its watch behind you,
    and the realm becomes your monarchy.

  The old ruler stays on as your chancellor.
- **The crown window (N).** It replaces the council window when the realm
  has the more pressing business. The council window's header has a
  ★ The crown button, and the crown window has a ♦ Your town button. Five
  pages:
  - **Matters:** what the privy council advises, towns asking for aid or
    lighter tribute, roads, a quarrel worth a war, suing for peace,
    petitions and defiance from towns other players govern, and crises (a
    pretender, a town about to break away). Each choice shows which towns
    it would please or anger. Decide one and it's decreed, or put to the
    realm's vote. In the throne room below, each voter raises their vote
    and the seal comes down (gold for a decree).
  - **Decrees:** the least tax, the tribute, the weapons ban, the watch,
    the draft and tariffs, each a row of choices. Point at one to see how
    every town would take it.
  - **Towns:** each town's loyalty to you and the reasons for it. Send
    aid, grant lighter tribute or build a road. For a town another player
    governs, raise them to a lordship (as a monarch) or depose them. Offer
    a town no player governs to a fellow player as its governor.
  - **Court:** reform the realm's government (two in every three, unless
    you decree it), choose your title, name your heir, set the
    chancellor's standing orders, and read the chronicle. You can also
    abdicate here.
  - **Realms:** your neighbours: declare war, offer an alliance, or sue
    for peace.
- **Overruled.** A monarch or hierarch the realm turns against faces a
  pretender. A council, moot or league votes no confidence when the realm
  has had enough, and at the end of each term. Towns that lose faith in
  you rise up, or vote to break away.
- **Playing together.**
  - The heads of your towns who play bring you their petitions, and their
    defiance of your decrees: fine them, let it be, or depose them.
  - They vote in your moot, league or council. The vote waits for them,
    and they see what it would do to their own town.
  - A lordship is a new town charter: its holder rules for life, by
    decree, styled Lord, Lady or Liege.
  - Another player ruling a neighbouring realm decides your offers of
    alliance and peace.
  - A player you name heir succeeds you when you step down.
  - The HUD shows your realm's matters and crises for guests too.
- **A tidier council window.** It has six pages: Matters, Money, Laws,
  People, Offices and Charter. Each choice names the factions it moves
  in words (Merchants▲, Poor▼▼). Laws and People each have a list with a
  detail pane. The standing orders are a view of Offices. The realm and
  your ambitions are views of Charter.
- **Command console:** `crown [realm] [form]` takes a realm's throne at
  once; `crown sit` holds the crown's sitting now; `crown crisis` brings
  on a pretender; `crown leave` abdicates.
- **Version 1.22.0.** Worlds from 1.21 load as before. No realm has a
  player on its throne yet.

## Round 123: Three new origins

Three new ways to begin a story, each with its own painted, animated
opening. The character you made appears in each, as they look.

- **Leader.** You begin already in power. On the character screen, choose
  what you lead and how it's governed:
  - **a single town** on Thessa, under any of its charters (mayor and
    council, town moot, guild charter, protectorate, lordship, commune, or
    temple rule if the town has a temple and a priest; otherwise mayor and
    council). Its old mayor stays on as your steward;
  - **a whole realm**, ruled from its capital (which you govern too), as a
    monarchy, republic, clan moot, holy realm or merchant league.

  The opening is your investiture in a great hall full to the doors. You
  walk the carpet between the crowds, and the crown (or the chain of
  office) comes down. Then the hall erupts and the petals fall. A monarch
  then chooses whether to be styled King, Queen or Monarch.
- **Brigand.** You begin as a pirate sworn to the Black Gull Brethren:
  - **The haven.** You're ashore at their haven by their cove: tents
    round a fire, stores of plunder, the guild's war banner and a post of
    WANTED notices. The brethren who live there are the chief, the
    quartermaster (who signs another hand onto your ship for ¤25), the
    gunner (powder and shot for ¤20) and two old salts. All count you one
    of their own.
  - **Your sloop.** She rides at anchor off the beach with one or two
    hands aboard. Guild ships never fire on you.
  - **Your bad name.** The two realms nearest the cove know you: their
    townsfolk think 25 points worse of you, and their warships come for
    you on sight.
  - **You get** a sabre and a spyglass.

  The opening: an hour before dawn on a moonlit sea, your sloop runs down
  a fat merchantman and fires a shot across her bow, and she strikes her
  colours. Then sunrise at the cove: the brethren cheering on the beach,
  the black flag snapping, and you coming ashore.
- **Outworlder.** You are not of this world. Your escape pod crashes
  burning into the wilds of Thessa, far from any town, and you crawl out
  of the crater.
  - **A MUTATIONS tab** on the character screen lets you take up to three
    mutations. Each one changes how you look, and gives a gift and a cost:

    | Mutation | Gift | Cost |
    | --- | --- | --- |
    | Third Eye | Duelist | everyone's opinion of you starts 6 lower |
    | Glowing Spots | Night Eyes | Notorious |
    | Chitin Plates | Tough (+4 health) | -1 agility |
    | Gills | Strong Swimmer | -2 stamina |
    | Antennae | Tracker | Seasick |
    | Dense Frame | +1 strength | Poor Swimmer |
    | Twin Hearts | Tireless | Squeamish |

  - **Skin colours** no one born here has are open to outworlders.
  - **Relations come harder.** Everyone's opinion of you starts 10 lower,
    and you gain reputation 40% more slowly.
  - **Leading comes harder still:**
    - a town wants you as a citizen 9 days (not 3) before you can stand
      for office, and the fee is doubled;
    - voters lean against you;
    - no realm appoints you, and a town in trouble calls on you to lead it
      only once it has come to love you;
    - no monarch names you heir, no council offers you its speakership,
      and a council you sit on is harder to win as speaker.

  The opening: high over the world, your ship breaks apart and your pod is
  flung clear. It falls as a green-violet fire across the night sky of
  Thessa and strikes the hills. Then the crater: the hatch blows open and
  you climb out.
- **The Randomise button** on the character screen sometimes picks a new
  origin.
- **Achievements** for each new origin: Born to Lead, Under the Black, Not
  From Around Here.
- **Version 1.23.0.** Worlds from 1.22 load as before. The new origins
  are for new characters.

## Round 124: The new origins' openings, painted again; mutations of their own

- **The three newer openings are repainted from scratch** in the style of
  the game's first ones. Each is now three shots, with painted backdrops,
  layered light, and things moving in each:
  - **Leader.** First, the capital's square at the golden hour, seen
    across from its far end:
    - the great hall (a gilt-towered palace for a realm, a town hall for a
      town), its belfry with the bell swinging, banners in the colours of
      how it's governed;
    - bunting strung across, and the watch at the foot of the stair;
    - the square packed but for an aisle, heads turning as you walk up it,
      and doves going up off the roofs.

    Then the great doorway, close, with the lit hall going away behind
    it. You kneel before the chancellor (or the priest, or the steward),
    and the crown (or the chain of office) comes down. You rise, and the
    crowd's hands go up below. Last, the square at dusk: the windows and
    lanterns are lit and fireworks burst over the hall.
  - **Brigand.** First, a moonlit sea, with a lighthouse sweeping on the
    headland. A fat merchantman has her stern lanterns lit, and your sloop
    comes up on her quarter under black canvas. The bow gun flashes and
    smokes, a splash goes up across her bow, and her colours come down.
    Then the cove at sunrise:
    - the haven under its cliffs: the upturned-hull hall, patched tents,
      the lookout, the fire, the black flag on its pole;
    - two of the Brethren's ships at anchor;
    - your sloop rounding up and dropping anchor, and the boat rowing you
      in to the jetty while the brethren crowd down to it.

    Last, the jetty close up: you walk up it, the brethren cheer and fire
    pistols in the air, and the chief steps out to meet you.
  - **Outworlder.** First, high over Thessa. The world is painted as a
    globe: seas and lands, clouds, the storm-ring of the Wall, the night
    side with the lights of towns, and blue air along its edge. Your
    ribbed ship goes by, its drives burning. Then come alarms and fire
    along her, and a blast that breaks her in two. Debris and pods fly
    out, and yours tumbles toward the world as it starts to burn. Then
    night over a lake in the hills: a green-violet fireball breaks up
    across the sky and is mirrored in the water. It comes down beyond the
    hills, the sky goes white, and birds go up off the woods. Last, the
    crater:
    - burnt stumps and fires on the rim, embers rising;
    - the pod's seams glowing and cooling, steam and smoke going up;
    - the hatch blows, you climb out and look about you, and the last of
      your ship still falls far overhead.
- **An outworlder's mutations each have their own gift and cost.** None
  of them gives a trait that anyone born here can have:

  | Mutation | Gift | Cost |
  | --- | --- | --- |
  | Third Eye | **Foresight:** once every 15 seconds, a blow aimed at you is seen coming and lands at half strength. | **Sun Glare:** outdoors in full daylight (9:00 to 17:00), your own blows land 15% softer. |
  | Glowing Spots | **Lantern Skin:** your own light reaches 5 blocks at night and underground, even in the storm's black. | **Beacon:** at night, folk see you doing wrong from twice as far away. |
  | Chitin Plates | **Carapace:** every blow you take is 1 lighter (never below 1). | **Stiff Joints:** a dodge roll costs half again as much stamina. |
  | Gills | **Water-Breather:** you swim as fast as you walk, and heal 1 health every 4 seconds in water. | **Dry Skin:** after 5 minutes out of water your blows are 10% weaker, until you get wet again. |
  | Antennae | **Tremor Sense:** every 4 seconds, a ring shows where each hostile creature within 22 blocks stands, through stone and earth. | **Ill-Fitting:** no helmet or hat goes on over them. |
  | Dense Frame | **Heavy-World Muscle:** your blows are 20% harder, and you dig and chop 20% faster. | **Heavy Tread:** you move 8% slower. |
  | Twin Hearts | **Second Heart:** once a day, a blow that would kill you leaves you on your feet with a third of your health. | **Hungry Hearts:** food heals you 1 less. |

  In a party, each player's mutations count for them alone.
- **Fixed:** an outworlder's mutations were sometimes missing from their
  sprite.
- **Version 1.24.0.** Worlds from 1.23 load as before. An outworlder made
  in 1.23 keeps the mutations they chose, which now work as above.

## Round 125: Governing, smoothed; letters held up to read

### Fixes

- **A leader's opening** no longer has the "sworn in" banner over it. It
  waits until the opening is over.
- **Townsfolk know who governs them.** Passing by or in conversation, they
  speak to the head of their town (or the ruler of their realm) by title:
  "Good morning, Mayor!", "Your Majesty!". They no longer greet you as a
  visitor or a neighbour. Some small talk changes to match ("How do you
  find governing us?").
- **Your status** in the inventory and the journal shows what you lead
  (for example "Queen of the Jarnby Kingdom" or "Mayor of Kaldhavn")
  instead of "Citizen of...".
- **The town hall's chests** are yours to open in a town you govern. They
  aren't locked, and taking from them isn't theft. Coin you take still
  comes out of the treasury: it goes in the minutes, and the merchants
  and the poor think a little less of you for it.
- **A vote being shown** ("SO DECREED", "CARRIED"...) no longer stops you
  from changing pages. Clicking a page or pressing its number puts the
  vote away; the result is kept in the record.

### Governing

- **Notes in the corner.** When a matter is tabled, a crisis comes up, a
  vote is called, or a vote is carried or defeated, a short note appears
  at the top right. Notes wait until any opening scene is over.
- **The Record** (a new page in the council and crown windows) lists every
  matter decided, newest first:
  - whether it was carried, decreed, decided, left to the steward (or the
    chancellor) by standing orders, defeated, vetoed or set aside;
  - the votes for and against;
  - filters for passed, failed, standing orders, set aside and crises;
  - a tally at the top. Click an entry to see it in full; the wheel
    scrolls.
- **Rates set to the point.** The least tax and the tribute are sliders in
  1% steps:
  - least tax: anywhere from none to 15%;
  - tribute: from 2% to 20%, or to the form of government's cap.

  The town's tax is a slider too, and the watch's pay can be set to any
  wage from ¤3 to ¤10 a guard a day. Click anywhere along a slider or use
  its arrows, then propose or decree the new rate.
- **Officers' traits.** Every townsperson has two or three of these:

  | Trait | What it does |
  | --- | --- |
  | Diligent | Never forgets a matter left to them (steward). Gathers 5% more tax (treasurer). |
  | Careless | Forgets the odd matter (steward). Gathers 5% less tax (treasurer). |
  | Shrewd | Good with money: a treasurer gathers up to a fifth more tax. |
  | Honest | Never skims, and no bribe moves them; offered one, they're likely to tell. |
  | Grasping | Skims the tax as treasurer. On the council, a bribe sways them twice as far. |
  | Stern | Raises fines after thefts (magistrate). The watch counts half a guard stronger (captain). |
  | Merciful | Eases fines once the streets are calm (magistrate). The poor think better of you for naming them. |
  | Brave | The watch counts a whole guard stronger again (captain). |
  | Timid | The watch counts no stronger for them (captain). |
  | Well liked | Their faction warms to you twice as much for naming them, and minds twice as much if you dismiss them. |
  | Learned | Votes by what the town needs more than by their faction. Never sets fines too harsh (magistrate). |
  | Ambitious | Wants your seat: votes against you more often on the council. |
  | Steadfast | Votes with you more often on the council. |

  Opposite traits never come together.
- **Look before you appoint.** In the Offices page, candidates show how
  well they'd suit the office (up to four stars) and their traits. Click
  one to see their card: trade, age and faction; what they think of you;
  each trait and what it does; their character. Then appoint them or go
  back. Click a councillor to see their card too.
- **The war at a glance.** The crown window has a War page, and the
  council has one under its Charter page. It shows:
  - the balance of the war (winning or losing) and how weary each side is;
  - who fights on each side, with their strength;
  - towns taken and lost, and your towns at the front;
  - the next battle, and the last battles with their numbers and losses.

  At peace, it shows your last war, or the realms most likely to come to
  blows with yours. From the crown's War page you can sue for peace.
- **Time racing by.** Sleeping or waiting runs time up to sixty times
  faster:
  - A crisis that needs you, or a vote that waits on you, now wakes you
    (or stops the wait).
  - A crisis that came up while the hours raced by gives you its full
    hours from the moment you see it.
  - Sittings caught up after a long absence are recorded on the days they
    happened.

### Letters and books, held up to read

- **Reading a letter, a note, a map or a book** shows the page itself over
  the darkened game. It tilts slightly as you move the mouse, with a sheen
  of light sliding across it. Letters have folds and a wax seal, notes are
  torn scraps, and books have a ruled margin.
- **Every writer has their own hand.** Each writer is given one of eight
  handwriting fonts, with their own size, slant and ink, and keeps it from
  letter to letter. A signed letter is in its signer's hand. Books are in
  an old printer's type.
- **Click the page** (or press Space) for easier reading: the world behind
  is blurred away, the page is held flat and still, and the words are in
  plain print. Click again to go back to the handwriting. Esc, or a click
  off the page, puts it down. A long page scrolls with the wheel.
- **On the screen, through its CRT.** The page is drawn on a layer of
  its own, twice as fine as the game's 512×288 each way (fine enough for
  handwriting, still a little pixelated on a big screen). It goes through
  the screen's CRT effect with the rest of the frame: its curve,
  scanlines, colour fringes and glow.
- **In someone else's world**, the page shows on your own screen.
- **Version 1.25.0.** Worlds from 1.24 load as before. A town's or a
  realm's record starts with its next sitting.

## Round 126: Books, written

Every bookshelf now holds one of the world's own books, made from its
history, places, wars, food and faiths. A book is several chapters long,
with a page or more to each chapter, and you read it as an open book.

### What there is to read

- **A town's annals.** Who founded the town, when and how they came, the
  first hard winters, and every year in its history (fires, floods,
  sieges, plagues, oaths, omens, the old places nearby, and recent news).
  Each event gets a paragraph that fits it: a fire's paragraph talks about
  the fire. Then come the town's customs, its old story, and the town in
  the year the book was written.
- **A realm's history.** When its people came to the land, how the realm
  was proclaimed, and its rulers one by one (what each was called and
  why, what they did, how they died). Then what the realm values, its
  faith, its towns, its wars, and the realm today.
- **An account of a war.** Why it was fought and who ruled each side. Then
  the opening, each battle and siege in turn (where, who won, how many
  died), the peace, and what came of it.
- **A traveller's road.** A journey on foot through four or five
  neighbouring towns. The book gives the real direction and distance of
  each leg, plus the weather, the people met, and in each town its inn,
  dishes, faith, customs and the old places the locals warn about.
- **A people's table.** What each dish is, how it's made, when it's eaten
  and what it's served with. Also their drink, what the faithful won't
  eat, feast days, and the neighbours' food.
- **The old places.** A delver's notes on the barrows, mines, crypts and
  caves around a town, with a few from towns further off. For each: its
  story, what it's like inside, what lives there, how deep it goes, and
  who has gone down.
- **A bestiary of a land.** Each animal as it really is in the game: tame
  or wild, harmless or not, out by day or by night, alone or in packs,
  and what a hunter gets from it. Then the creatures that are only told
  of.
- **On the Kavorent.** Who they were and the spires (with each people's
  name for them), the cores and the ancient arts (and which realms have
  learned them), and the four ancient creatures in their places.
- **The book of a faith.** Its god, holy day and feast, the virtue it
  values most, its rules, how the faithful bury their dead, a parable and
  a prayer.

### How it's written

- **One past for the whole world.** The past before the game starts is
  generated once per world from its seed: when each people came to its
  land, when each realm was proclaimed, every ruler since, the old wars
  between neighbours (their battles, their peace treaties, and which towns
  changed hands), and the hard winters and fevers that struck a whole
  land. Every book uses this same past, so two books about the Cattle War
  give the same war, years and kings. The past never contradicts the
  present: a town given up in an old war belongs to the winner now.
- **Books cite each other.** Prefaces refer to earlier books on the same
  subject, and those books are in the library too (on some shelf, by the
  same author).
- **Books stop at their own year.** Most books were written years before
  the game begins, and they tell nothing that happened after. A town's
  history ends at its writer's year, and the ruler it names is the one
  reigning then. Books written this year include this year's events, such
  as current wars, old places that have been cleared, and recent news.
- **Shelves hold local books.** A shelf in a town most often holds books
  about that town, its realm or its land.
- **Town histories include the shared past.** A town's history also covers
  what the shared past brought to it: its realm being proclaimed there,
  battles fought outside it, a peace that gave it to another realm, and
  the winters and fevers that struck its whole land. A town that changed
  hands is recorded as first swearing to the realm it belonged to at the
  time.
- **Present-day details.** A book written this year says how many people
  live in the town now and who keeps its hall. A book written by a priest
  of the town's faith mentions its god in the preface.
- **The past fits the towns.** Each people arrives before any of its towns
  is founded. Each realm is proclaimed after its capital was built and
  before any of its towns swore to it. Battles are fought only at towns
  that existed then. The past is dated from the world's first year, so it
  doesn't shift as years go by in the game.

### The Markov chains

- **Two levels of chain.** For each kind of paragraph, a chain learns the
  order of its moves (set the scene, tell what happened, describe it,
  what came of it, the writer's view) from example paragraphs. Each move
  then has its own word chain, learned from a hand-written library of
  sentences. Each sentence is written several ways with small
  variations.
- **Long contexts.** The word chain looks back up to four words, and
  never fewer than three. It keeps track of which source sentence, and
  which word in it, it is following. It can switch to another sentence
  only after a comma or a word like "and" or "which", and only once the
  current clause is five words long. So a new sentence is one sentence's
  clause finished by another's, never half a phrase from each.
- **Blanks filled from the world.** A sentence can only contain a blank
  (a town, year, ruler or dish) if the book has a fact to fill it with.
  Some sentences must name a particular thing, such as the dish the
  chapter is about. The second time a name comes up in a paragraph, it
  may become "the town" or "the realm".
- **No repetition.** No source sentence is used twice in a book, no
  three-word phrase is repeated, and no sentence appears twice.
- **Best of several tries.** Each sentence is chosen from several
  generated versions. The chain prefers one or two clean joins and
  sentences of a sensible length.

### Reading a book

- **An open book.** Both pages show side by side between the covers. The
  first spread is the marbled inside cover and the title page (title,
  author, the year it was written). After that, each chapter starts on a
  new page with a heading and a drop cap. Paragraphs are justified, and
  every page has a running head (the book's title on the left, the
  chapter on the right) and a page number. The edge of the page stack
  shows how much is left to read.
- **Turning pages.** Use the arrow keys (also A/D, Space, Page Up and Page
  Down), the mouse wheel, or click the left or right edge of the book.
  The page lifts from the spine and turns over. Clicking the middle of
  the book switches to larger plain print, as with letters; Tab does the
  same. Esc puts the book down.

## Round 127: Better books, novels and publishing

The world's books are better written, and the people of the world now
write and publish them.

### Better prose

- **Each writer has a voice.** Every author writes in one of six styles:
  the formal *chronicler*, the chatty *storyteller*, the careful
  *scholar*, the *devout* writer, the *plain* writer with short sentences,
  and the *lyrical* writer with long ones. Priests lean devout and
  scholars lean scholarly. Each voice has its own linking words
  ("Thereafter", "Mind you", "However", "In time"), its own asides and
  some sentences of its own, so two books on the same town read
  differently.
- **Sentences and paragraphs follow on.** Linking words fit the sentence:
  a time word only before something that happened, and "the gods be
  thanked" only after good news. A town's annals link each event to the
  one before ("That same year...", "The very next year...", "Only three
  years later...", "Redford had scarcely begun to recover when...") or
  describe the quiet years between, in a different way each time. A
  realm's rulers read as one succession ("Jorn died in 967, and the
  throne passed to Oswin the Grey"), with dull reigns summed up
  briefly. Each battle in a war book follows from the last one ("Flushed
  with their success at Hollowwold, the Alliance pressed on...").
- **Rewritten text.** The annals, realm histories, travel books, cookery
  books, delvers' notes and faith books were rewritten in the style of
  real county histories, walking books, household cookbooks and cavers'
  guides. Many more phrasings means chapters no longer repeat each other.
- **Recipes.** Each dish in a cookery book now has a headnote, *You Will
  Need* (a bulleted list), *The Method* (numbered steps) and often a word
  from the cook. All 34 dishes of the island have one. The book reader
  now shows bulleted and numbered lists.

### Novels

- **Three kinds of story:** a *quest* (a relic stolen from the temple, an
  old soldier who knows the thief, a journey to a nearby old place), a
  *mystery* (an old soldier found dead, suspects, clues in the war rolls)
  and a *romance* (two young people from towns feuding since an old war).
  Each novel has four or five chapters of story and dialogue.
- **Made from the world.** The hero, friend, elder and villain all have
  names (and a he or she) from the writer's culture. The story is set in
  the writer's real town, goes to a real old place nearby, and the elder
  fought in a real battle of the long past.
- **Sequels and prequels.** Each book records how it ended (who died, who
  escaped, what was lost, what was left open). A sequel picks up that
  thread years later: the villain who fled comes back, the dead villain's
  child turns up, the second door gets opened. A prequel goes back to the
  elder's war and ends where the first book began.
- **Old novels.** Many towns already have a novel series on the shelves,
  some with sequels.

### Publishing

- **The bookish write.** Scholars, priests, mayors and people who read
  for fun sometimes sit down to write a novel or a book about their own
  town (its annals, old places, food or roads). It takes a few weeks.
  When it's finished the town hears of it in its ledger and newspaper. A
  writer whose novel did well may write a sequel, and later a prequel.
- **Popularity.** Every book, old or new, has a standing. A new book
  climbs for a few days and then fades over the weeks; a sale or a reader
  raises it, and now and then an old book becomes popular again.
  Popular books turn up on more bookshelves.
- **Book items.** A book can be held and read (F or right-click). Each
  title has its own cover colour, and its description gives the author,
  the year and how well it's selling.
- **Sold by merchants.** Traders' stalls and shops that sell reading
  goods stock copies of popular books and of books by local writers, and
  drop the ones nobody reads. Prices follow popularity.
- **Read by the townsfolk.** Readers go to the shops for the books
  everyone is talking about. You'll see them reading on benches and
  hear them now and then ("Just one more chapter of..."). They also
  talk about books with each other, especially one by a local writer.

### Things to know

- New books are kept in the save. Older saves load as they are: writing
  starts from the day you load.
- In multiplayer, a guest holding a book that was published in the host's
  world may see it named just "A Book".

## Round 128: Libraries, wagons, leaders and the weather

### Books

- **Library shelves.** A bookshelf is now a container with two to four
  of the world's books on it, the same ones each time. Right-click a book
  to read it where you stand, or take it. Taking a book down in a library
  (or an academy, study or college) is not theft. Walking out of the
  building with it unpaid is: theft, with witnesses or found out later.
  Put it back, or pay a scholar or researcher of the town ("I'd like to
  take this book from the shelves with me"), and it's yours. Shelves in
  homes and shops belong to their owners, like any chest. The books you
  have taken down are kept in your save.
- **Multiplayer.** Shelves, reading, buying and borrowing all work for
  guests (the host runs them, and each player's loans and thefts are
  their own). The host now sends each guest the titles, writers and
  popularity of the books they carry, so their hotbar names them right.
  A book being read is sent to the guest's screen once, not again every
  time something else on screen changes.
- **No repeats.** A book no longer says the same thing twice in the
  same words. The writer remembers every run of six words a book has
  used and won't reuse it, unless the sentence carries a fact the
  chapter has to give. A second mine that fell in, barrow, forge or sea
  cave is told in other words, and its colour sentence is left out if
  it was already said of another place. Reigns, asides and a novel's
  callback to its hero's flaw don't repeat either.
- **Recipes are the game's own.** All 34 of the peoples' dishes can now
  be cooked: in the pot of a furnace, and the baked ones at a baker's
  oven too, from things you can find or buy (wheat, cabbage, herbs,
  fish, salt, honeycomb, ember pods, kelp...). A cookery book's *You
  Will Need* lists exactly those items, says where the dish is made
  and how many it makes, and its method uses nothing else.
- **Each people's type.** Every people sets its books in its own
  typeface, with its own paper, ink, capital colours, ornaments (knots,
  stars, suns, waves, leaves, flames), heading style, drop caps (two
  lines, three, or none), indented or spaced paragraphs, and justified
  or ragged text. Each writer's book varies a little within that. There
  are eleven new print faces, all SIL Open Font License (see
  `src/fonts`).

### Fixes

- **Wagons and coaches** can be clicked again, and are solid: you walk
  round a parked wagon, not through it.
- **Leaders** are spoken to as leaders: the call-up to war, deserting it,
  the guards' recruiting line, petitions on the town's laws, gossip, the
  HUD ("Mayor of Redford", "Queen · in your realm"), and the halt and the
  hearing, with their own lines for a mayor or a ruler before the court.
- **The town cell.** Its corner post is there, and the open door matches
  the bars. If someone is already doing time in it when you're brought
  in, they're let out early and stood by the door, so you're never put
  in on top of them or turned out after a night's sleep. A prisoner
  lies on the cot at night.
- **Map.** The tier marks of dungeons only show once you've zoomed in,
  and never over the dungeon's icon.
- **People.** Stretches and waving are drawn on each person's own body,
  not a stand-in. Guards no longer shove each other round in circles.
- **Bigger city inns.** A city's or an empire's tavern is laid out up to
  15 by 9 where there's room (for towns laid out from this version on).
- **Ships.** The block outline follows a tilted hull, and shows in green
  where a block you're holding would go.
- **Acacias** come down whole from their bottom log: felling follows a
  crooked or leaning trunk.

### The weather

- Grass, bushes, flowers and crops sway in every weather (a little even
  on a still day), harder in rain and gales.
- Leaves rustle in bands that ripple, with paler flecks, instead of the
  whole texture sliding.
- The heat shimmer over the screen is gone.
- The wind drives sails: gales fill them (in gusts), fog leaves them
  slack, and the sails visibly fill and flutter with it. A raft runs a
  little faster with the wind behind it and slower against it.
- Bamboo is thinner, rounder and bends a little. Tigers are tiger-sized.

## Round 129: Festivals round the town, and their games

### The day, spread round the town

- **Places of their own.** A feast, a fete or a people's rite is no
  longer one stage on the square. On the morning of the day, the builders
  also put up:
  - ale tables by the tavern door (casks, a trestle, benches);
  - a blessing at the temple (an altar between candles, flowers);
  - a row of stalls on a street off the square (or the town's own market
    stalls, where there's no room);
  - games on the green, near a road into town: two archery butts, a
    festival board, hay bales.
  Each place is on open ground in the town itself, clear of the doors and
  the posters. Smaller towns get smaller ones. A village has ale tables
  and a stall; a city has all four.
- **A programme.** Stalls and games in the morning, the blessing, the
  procession from the temple to the square, the feast, then the night at
  the tavern. Each rite keeps its own day (the tide feast, the fair, the
  lanterns, the vigil). The posters list it, each part is called out
  round the town as it begins, the corner of the screen says what's on
  now and next, and the little map flags each place (the one in use
  blinks). Ask anyone "What's on for the festival?"
- **The townsfolk over it.** People go where they'd want to be: the
  devout and the old to the blessing, the thirsty to the ale tables, the
  children to the green, the shopkeepers to mind the stalls. The host and
  a few of the keenest walk the procession. Rain sends everyone indoors
  (the tavern, the hall, the temple) until it stops.

### The games

Each is played on a screen of its own, painted the way the openings are.
Have a go by asking anyone at the place it's held, or from the festival
board on the green. The board lists the day, every contest, when it's
on, and the best so far.

- **Archery** (on the green). Aim with the pointer, hold to draw, let go
  to loose; hold SHIFT to hold your breath. The wind's on the pennant,
  and a short draw falls short. Six arrows at 20, 30 and 40 paces.
- **The foot race** (from the green). Put your name down and be on the
  line when it starts. Run past each mark (on the little map, with its
  direction and distance in the corner) and back. The townsfolk who've
  entered run the course with you. No horses.
- **Wrestling** (on the green). A bout with the town's champion; throw
  them and you're the new champion.
- **The eating match** (at the ale tables). A and D in turn to eat. Go
  too fast and you choke; SPACE for a gulp of ale. Thirty seconds,
  against two of the town.
- **The riddling** (at the ale tables). Five riddles, a candle burning
  down for each.
- **The dance** (on the square, at the feast). Steps come down four
  lanes to a tune in the people's own scale and instruments, round their
  maypole, bonfire or lantern tree.
- **The cook-off** (on the square). Hold a dish and hand it in. Three
  judges taste every dish at its time and hold up their cards. The
  town's own dishes go down well; a dish the town's faith forbids does
  not.
- **Each people's own:**
  - ringing the bell, for the vales, the fire peoples, the jungle and
    the south;
  - the log toss, for the north and the highlands;
  - the raft race across the harbour, for the island and salt peoples;
  - the lantern walk through the mist, for the mist peoples and the jade
    court.
  The far peoples play their nearest kin's.
- **The townsfolk have a go too.** Their scores fit who they are: the
  guards shoot straight, the scholars know their riddles, the young run
  fastest. Each contest closes at its time. The top three are called out
  round the town and written in the ledger. A player who places gets coin
  (more in a bigger town), a rosette (gold, silver or bronze, naming the
  contest, the town and the year) and the host's thanks. A winner also
  gets renown.

### Around the games

- **Music.** Play an instrument by the square or the ale tables while
  something's on: coins get tossed your way, and the host remembers it.
- **Helping beforehand.** In the days before, the host takes six things
  to eat, three mugs of ale, five flowers, or ¤20 toward it.
- **The leader's speech.** Govern the town (or rule the realm) and be
  there as the feast begins: ask the host to let you open it. Speak
  grandly, plainly, or tell a joke. The factions (or the town's regard
  for the crown) think the better of you, unless it falls flat.
- **Mischief.** In the crush at a busy place, you can try to lift a
  purse; if they feel it, it's theft before witnesses. The ale cask
  gives you a mug on the house. Hold a potion when you use it and it
  goes into the cask: the ale tables get rowdy, and the townsfolk who
  have a go there after do worse. If anyone sees you, it's a crime.
- **How it went.** When the day's done it's reckoned up from:
  - the turnout and the places put up;
  - the gifts and the music;
  - the contests, and the players who had a go;
  - the speech and the weather;
  - any trouble.
  The guests go home happier (or not). The ledger says whether it was
  "the best in years" or "a damp squib", and the annals name the winners.
  For a few days after, ask anyone "How was the festival?"

### Multiplayer

The host runs the contests. Each player's games are played on their own
screen, with their own keys and sound. The result goes back to the host,
which checks it against that player's go before it counts, and sends the
standings back. Players who've had a go show up as rivals at each
other's tables and boats. Everyone runs the same foot race. The leader's
speech, music tips, gifts and mischief are each player's own.

## Round 130: Pirates' havens and the brethren

### The havens

- **Real places.** Each of the three guilds (the Black Gulls, the Red
  Hand, the Drowned Tide) has a haven ashore near its cove: a village
  of 16 to 22 people. It has:
  - driftwood and dark-plank shacks under patched sail roofs, on
    mangrove posts;
  - a tavern, a fence's shop, a smithy and a stockade;
  - the guild's flag snapping on its mast in the square;
  - wanted bills, shore guns, a plunder heap, the Articles board, the
    stocks, a gallows and a lookout mast.

  Its people dress for the sea (bandanas, tricorns, an eyepatch here and
  there) and go by the haven's own titles: the Quartermaster, Corsairs,
  the Fence.
- **Hidden, like the dungeons.** A haven isn't on your map at the start.
  You find one in two ways:
  - **Stumble on it.** A painted card comes up with the haven's name,
    and an exact × goes on your map.
  - **Hear of it.** Fishers, innkeepers and sailors in port towns know
    most (ask "Pirates hereabouts?"). So do captives you free,
    pirates you beat at sea (they sometimes carry a chart), and the
    brethren once you swear to a guild. You get a rough "?" mark
    somewhere near the haven. It goes when you see the place itself.
- **Each player knows their own.** In multiplayer, what each player
  knows is kept apart. The host tells each guest only the havens that
  guest has found or heard of.

### Captives

- People the pirates take (off fishing boats, off merchantmen, from the
  shore) are held in the haven's stockade and jail cells. You can see
  them there, and talk to them.
- Every five days their town gets a ransom note, and it may pay.
- You can pay a ransom yourself (ask the Quartermaster).
- Anyone nobody pays for may in the end take the oath and become one of
  the haven's people.
- A captive who gets home tells everyone where the haven is, including
  their realm.

### Realms, and new havens

- **Burned for good.** A realm that learns where a haven is (from a
  freed captive, a sailor, or a player who sells the secret) sends
  marines by longboat. If you're there, the fight happens on the beach.
  - If the marines win, the haven burns: roofs gone, walls black, the
    flag down.
  - Its people are killed, taken, or flee to the guild's other haven.
  - It never comes back.
- **New havens.**
  - A poor free village by the sea, far from any realm's care, can turn
    pirate. Those who knew it before see only a village until they look
    again or hear.
  - A guild with coin to spare can found a new haven on a lonely shore.
  - An outlaw band can take to the sea under a guild's flag.
  - A player who governs a free village can raise the black flag over
    it.

### The brethren

- Each guild is a polity of its own, with:
  - captains, each with a ship and a name;
  - a chief, a treasury and a mood;
  - its own Articles (shares, the punishments, how a chief is
    challenged);
  - relations with the other guilds (war, rival, truce, alliance);
  - a stance toward each realm (prey, tribute, letters of marque, or
    hunted).
- Captains go cruising and take prizes. The treasury is shared out.
  Realms that suffer enough offer tribute, a marque, or pardons, or send
  convoys and expeditions.
- **The council.** At a haven's guild hall, the council window shows
  the hall itself:
  - the Articles on the wall and the flag rippling;
  - a swinging lantern over the captains at the table;
  - cutlasses raised and tankards banged as they vote;
  - coins flying at a share-out.

  Its tabs are Council, Articles, Captains, Realms, Stockade and Orders.

### Rising to chief

- **Hand.** Swear to a guild (any player can). You earn merit by:
  - taking prizes;
  - beating the guild's rivals;
  - paying in your shares;
  - bringing in captives;
  - winning raids and duels.
- **Captain.** With 40 merit and a ship of your own, ask the
  Quartermaster for a commission. Your ship flies the guild's colours,
  and you set your crew's share (none, a tenth, a quarter or half).
- **Chief.** With 120 merit, either call the captains to a vote, or
  challenge the chief to a duel under the Articles. As chief, you:
  - decide the council's matters;
  - careen ships;
  - call raids on ships or coasts;
  - change the Articles;
  - make war or peace with the other guilds;
  - found havens;
  - free or press captives.
- **Pirate King.** A chief whose guild is allied with both other guilds
  is the Pirate King.

### The law

- **Piracy.** Piracy is now a crime in the realms' courts. If you're a
  known pirate with a big enough price on your head, the town watch
  knows your face from the bills and seizes you. The court then either:
  - hangs you at the harbour mouth; or
  - offers the King's Pardon. Your piracy against that realm is
    forgiven, but the brethren call you a turncoat and their corsairs
    set on you in any haven.
- **Bounty hunters.** A price of ¤120 or more on your head brings out
  bounty hunters. Out in the country near a town of a realm that wants
  you, a few of them may come after you (at most once a day).
- **Rulers.** A player ruler can:
  - send an expedition against a haven they know of;
  - put a bounty on a pirate player.

### Treasure and the revel

- **Treasure maps.** An old salt in a haven sells a dead captain's
  treasure map (¤45). The map shows the coast, a pulsing X and a hint.
  Dig with a shovel at the X to find an iron-bound sea chest of coin,
  gems and odd pieces.
- **The Brethren's Revel.** After a big share-out, the haven holds the
  Revel, a festival with the brethren's own games:
  - the cutlass bout;
  - the grog match;
  - the gig race;
  - the beach run.
- **New goods.** Rum, grog and hardtack at the inn, cannonballs at the
  smith, and the fence buys what you've taken.

### Older worlds

A world saved in an earlier version gets its havens when it loads. They
are placed on land nobody has seen yet. Anyone already sworn to a guild
is put on its rolls and told where its havens are.

## Round 131: Pirate lore, havens on the shore, and ships' crews as people

### Fixes

- **Ships on land or in ponds.** Merchantmen, warships, pirate ships and
  town ships now only appear on water that reaches the open sea. A pond
  in a hollow, or a lake with no way out, never gets a ship. A town pier
  on such water is left for the fishing boats.
- **Havens without a dock.** A haven is now always placed on a stretch of
  coast with the sea close by, and it builds the biggest pier there's
  room for. Its own great ship is a black-hulled brigantine under the
  guild's flag, with a pirate's name.
- **Havens too small.** Lone pirates now share shacks (the rest sleep in
  hammocks), so a haven on a cramped shore is still lived in.
- **The haven's flag.** It now stands alone on the square as a single
  mast, two blocks tall. It used to sit on an invisible plinth three
  blocks wide. Cutting it down removes all of it.
- **Sailcloth roofs.** Calmer: broad strips of canvas with faint seams,
  and only an occasional patch or smear of tar.
- **Attacking aboard ship.** With a weapon in hand, clicking on a ship's
  planks now swings (or shoots), as it does anywhere else. Her wheel,
  guns, hatches and doors are still used with a click.
- **A hand's blows.** A ship's hand now winds up a blow before striking,
  with the same red "!" over them and the warning on the ground that
  anyone ashore shows. They used to strike with no warning.
- **Named as people.** A ship's hand is named and titled like anyone
  else ("killed by Ada Lane", "Ada Lane the Gunner"). The death screen
  used to say "object".
- **Crews kept with the save.** A passing ship you're aboard (a
  merchantman, a town's ship) is now saved with you, crew and all. Her
  hands are no longer taken off her as she sails out of sight of a town
  with you aboard. If her hands are ever missing while she's reckoned
  crewed, they come back on deck.

### Talking to a ship's hand

- **The same window as anyone ashore.** It shows their name, their
  berth aboard and their ship, their years at sea, their health and
  mood, and what they're doing just now. While you talk they stop work
  and turn to you.
- **Much more to say:**
  - who they are: where they're from, how they came to the sea, and the
    sea-charm they swear by;
  - their ship: her guns, her crew and her captain;
  - where she's bound, and how long until port (stay aboard and you'll
    step ashore there with them);
  - the wind and the weather;
  - news off the water: the brethren's doings, wars on the sea lanes,
    and now and then a pirates' haven given away (once per hand);
  - something of the sea learned, by their trade (gunners on elevation,
    mates on mending, captains on raking fire);
  - a yarn, or a shanty that the rest of the crew join in.
- **Trade and manners.**
  - A merchant aboard sells a few wares on deck.
  - You can stand a hand a tot of rum or a mug of grog.
- **Your own crew.** You give orders (the guns, the pump, carry on, pay
  off), and can ask how the crew are bearing up: their numbers, their
  wounds, and what they think of their shares.
- **A pirate captain.** You can swear to their guild, as before.

### The brethren's lore

A haven now learns from its own tree, the Lore of the Brethren. Banks,
mints, siege trains, prisons, schools, aqueducts and fortresses are torn
out. The brethren have their own steps in their places, and every one of
them does something of its own.

- **From the first:** Fair Shares, Boarding Drill, the Articles, Stilt
  Shacks, Smugglers' Runs and Black Ships. A haven also knows its forge,
  its pier and its great ship from the day it's made.
- **The chest:**
  - The Fences' Ring: the fence pays a quarter more for plunder.
  - Ransom Brokers: ransoms run half again as high, and are paid twice
    as readily.
  - Prize Courts: every prize is worth 40% more.
  - The Treasure Fleet: a weekly take from each haven, and share-outs
    half as big again.
- **The cutlass:**
  - Grapnels and Pikes: more prizes taken.
  - Powder Magazines: the shore guns are manned, and fewer of a realm's
    marines get ashore.
  - Coastal Raids: the chief's raids hit harder.
  - Fireships: a realm's expedition loses half its strength before it
    can land.
- **The Articles:**
  - Grog Rations: the haven's folk wake healthier, and the Revel comes
    twice as often.
  - Honour Among Thieves: captains are slower to turn.
  - Hidden Coves: word of the haven gets about half as often, and
    captives are sent home blindfolded, unable to say where they were
    held.
  - The Pirate Republic: the guilds grow friendly faster, and the
    brethren's temper never falls far.
- **The shore:**
  - Careening Beach: the guild's ships are back at sea sooner.
  - Lookout Towers: when an expedition is coming, the guild's ships are
    called home to meet it.
  - Shore Batteries.
- **How it's studied.** The haven's study is paid for out of the guild's
  chest, so a rich guild learns fast. Ask a Quartermaster "What do the
  brethren know?" to see the tree.

### Older worlds

An older haven gets its flag put right: the plinth goes, and its upper
half goes on. Its learning becomes the brethren's when it next studies.
A haven placed inland in an older world stays where it is.

## Round 132: Gear won the hard way — the forge, materials and casts

### Finding gear

- **Humbler loot.** Chests in the old places hold gear less often (5% at
  the shallowest, up to 15% deep down), and what they hold is mostly one
  or two stars. A home chest gives three stars only now and then, and
  never four or five. A time crystal's tier counts for half as much depth
  as it did.
- **Masters.** A master leaves one piece of gear (two now and then, off
  the greatest), of two or three stars at home. The far lands' masters
  still leave better.
- **Materials.** Every master also leaves one or two of the old places'
  own materials, and the greater the master, the rarer they are:
  - a lesser master: almost always uncommon, now and then rare;
  - the greatest: mostly rare, often very rare.

  Deep chests hold an uncommon material now and then, and a rare one
  deeper still.
  - Uncommon: Grave Iron, Cave Silver, Beast Sinew, Ironbark, Bog Resin.
  - Rare: Star Iron, Drake Scale, Living Amber, Wraith Silk, Rime Heart.
  - Very rare: Heartstone, Void Glass, Phoenix Ash.

### Making gear at the forge

Arms, armour and tools are no longer crafted with random stars on the
spot. Pick one at a bench and the forge's window opens over the whole
screen, painted as the openings are. Before you begin, you choose what
goes into the piece. Then you work it, stage by stage:

- **At the forge (anything with metal in it):**
  - The heat: hold Space to work the bellows, bring the iron up to the
    colour in the band and hold it there till it's soaked through. Too
    hot and it burns.
  - The hammer: strike as each ring closes on its mark while the
    billet is drawn out into the piece. It cools as you go, and blows on
    cold iron don't take.
  - The quench: plunge it into the barrel when it's the colour asked
    for.
- **At the bench (wood and stone):**
  - The shaping: strike with the mallet as the chisel passes over each
    chalk mark.
  - The binding: wrap the grip turn by turn, at the arrows shown.
- **At the bowyer's (bows and slings):**
  - The tillering: draw the stave down to each notch in turn. Pull past
    it and the stave cracks.
  - The stringing: pluck the string as the needle on the dial comes
    true.
- **At the cutting table (leather and cloth):**
  - The cutting: keep the knife on the chalk as the hide is drawn
    under it.
  - The stitching: left and right by turns, on the beat.

Each stage is graded. Together they decide the piece's stars, capped by
two things:

- **Your Smithing rank.** Up to two stars to begin with, three at rank
  3, four at rank 6 and five at rank 9. Practice widens every stage's
  timing.
- **What it's made of.** Wood, stone, leather and cloth allow three
  stars; iron and the like allow four. A rare material or better in it
  allows five.

A botched piece can come out with a **flaw**: a dull edge, a heavy blade,
a warped bow, loose armour, a cracked shield. Flaws show in red. Walking
away mid-work spoils the piece as far as it went (you're asked first).
Down in a dungeon, at a makeshift bench, gear is still made plain, at
once.

### Additives and their natures

Up to two additives can go into a piece: coal, bone, salt, feathers,
ember pods, sulfur, frost crystals, gems' shards, pearls, gold, old
coins, the old places' materials, and more.

- **Hidden at first.** Each has a nature you only learn by working it
  (shown as "?" until then), as a cook learns ingredients.
- **They lean the modifiers.** A fiery thing leans toward searing blades
  and fire arrows, a light one toward swift blades, and so on.
- **Some modifiers work only at times.** Something of the night, of the
  deep, desperate or battle-born can make one modifier work only then:
  "keen, at night". These show in blue.
- **Some change the work.** Pure things make it go better, brittle ones
  worse (and flaws likelier), tough ones make flaws rarer.

### Patterns and casts

- **Patterns.** After a piece is made, "Write pattern" (a blank scroll)
  writes down its modifiers and what went into it. Forging from the
  pattern gives those modifiers again; the stars are your own work each
  time.
- **Casts, for making in bulk.** A blank cast is made at an anvil from
  one very rare material (Heartstone, Void Glass or Phoenix Ash), six
  clay, three iron ingots and four sand. Press a piece you forged by hand
  into it, after making it or at the anvil's other work (R). From then
  on, pour copies at the anvil: each copy is exactly the piece, stars and
  all, and takes the piece's makings plus one relic shard. The pour is a
  short game of its own.

### Reforging, tempering and steel

- **Reforging keeps a piece's stars.** It no longer adds a star now and
  then. It's worked at the forge (heat and hammer), beating the
  modifiers out afresh; done well, it beats out flaws too.
- **Tempering.** At the anvil's other work (R): heat and quench a rare
  material or better into a piece for one more star, up to what your
  rank allows. The material is spent whether or not it takes.
- **Steel.** Steel ingots (two iron, three coal, at a furnace) need
  Smithing rank 4. The anvil makes a steel sword from them.

### Town smiths

A town's blacksmith takes commissions: "Could you make me something?"
You pay up front and the piece is ready the next day. How good it is
depends on the place:

- a village smith: two stars;
- a town smith: two or three;
- a city smith: three, and four now and then, with steel among the
  wares.

A smith's work never comes out of the shop with a flaw.

### Older worlds

Your gear keeps its stars. Nothing in an older world needs changing.

## Round 133: The forge's workshops, rebuilt and lit

The forge games' four workshops (the smithy, the carpenter's bench, the
bowyer's and the cutting table) are rebuilt from scratch. They follow the
practice of professional pixel art: perspective, a real light on
everything, clustered texture and sparing dithering.

- **True perspective.** Each workshop is a room seen in one-point
  perspective. Its floor, walls and ceiling meet at a vanishing point at
  eye height, and flagstones, floorboards and stone courses all run toward
  it. The furniture stands solid in the room and is seen from just above:
  - the hearth and its coal bed;
  - the anvil, drawn out from its true profile;
  - the stump, the tub and the bench;
  - the tillering post and the long table.
- **Real lighting.** Every pixel knows what it's made of, which way it
  faces and where it stands, and the room's lights light it afresh every
  moment:
  - the forge fire, with what it throws back off the floor;
  - the moon or the sun through a window;
  - a hanging lamp or a lantern;
  - a bar of glowing iron, which lights the anvil and the tongs as it
    cools.

  Metal catches one hard highlight where it faces between the light and
  your eye. Edges of stones and boards are rounded, so they catch the
  light or turn from it.
- **Cast shadows.** Each solid thing casts its shadow from each light,
  softened at the edge. The anvil, tub and tools throw firelight shadows
  across the flags. The window's bars streak the sunlight on the bench.
- **Light in the air.** Sunlight and moonlight through a window hang in
  visible shafts.
- **Palette and texture.** Every tone comes from a hue-shifted ramp: cool
  and violet in the shadows, warm in the lights. Surfaces stay in flat
  clusters of a few tones, and dithering appears only on the narrow seam
  between two tones. Coloured light warms or cools what it falls on, in a
  few steps.
- **The work is lit by the room's own light.** The bellows' leather folds
  as you pump, the billet becomes the piece on the anvil's face, the hammer
  swings in from the right, and the piece is plunged into the tub's water.
  The chisel, mallet and binding at the bench, the yew stave on the post,
  and the hide under the knife are all lit by the same light.

## Round 134: Lighter all round

A pass over everything that costs time: the drawing of the world, the
world's work out of sight, the forge's lighting, saves, sound, start-up
and multiplayer. None of it changes what happens in the game; each change
was checked to give the same pictures, the same roads and the same towns'
days as before.

- **The world drawn in fewer strokes.** The rows of blocks at your own
  level and above are now kept as pictures too, as the ground below you
  already was, and drawn again only when a block in them changes. Out of
  doors, a frame takes about a fifth of the draw calls it did (a city
  2124 to 283, the open country 2185 to 448, a forest 2912 to 557).
  - Leaves stay in the pictures unless the wind could stir them. A
    door is drawn on its own only while it swings.
  - Shore foam is drawn from small kept sprites. A window's text is
    kept as a picture and redrawn only when a cell of it changes.
  - The renderer reuses its per-frame buffers instead of making new ones
    every frame.
- **The world's work, spread out.** The stalls that hit at certain
  hours are gone or much shorter:
  - **Roads.** A realm's next road has its way across country worked out
    a little at a time beforehand, so the day it's paid for no longer
    stalls on a tenth of a second's search. Caravans' routes are worked
    out in smaller steps, keeping to their few milliseconds a frame.
  - **Far towns.** A far town that's several hours behind catches up an
    hour at a time over its next turns, not all in one frame.
  - **Festivals.** The search for a stage and stalls looks at each square
    once, not once for every place it's tried, and reads what's built
    there more cheaply.
- **The forge lit faster.** A light that stays put (the lantern, the
  lamp behind you, the window) keeps what it does to each pixel between
  frames; only its flicker is applied anew. Brightness comes from a
  table instead of a calculation, falling back to the exact sum wherever
  a pixel is on the edge of the next tone. The picture is the same to the
  last pixel. The tailor's table now lights in under half the time.
- **Saves.**
  - **Region reuse.** A region's blocks are packed for a save only if
    one's changed since the last save; the rest are reused.
  - **No mid-fight stall.** The morning's autosave waits while you're in
    a fight, for a minute and a half at most.
  - **Already compressed.** Saves in the browser were already gzipped,
    about six times smaller.
- **Sound ready before the first click.** The sound starts up in a quiet
  moment on the title screen, asleep, so the first click or key only
  wakes it rather than holding the game up while it's built. Nothing is
  heard until then, as before.
- **Start-up over the network.** The game's server marks every file
  with its version, so on a second visit the browser is told "unchanged"
  instead of fetching all six hundred files again. Another machine
  joining over the LAN gets the code gzipped, about a third the size.
- **Multiplayer.** A guest's picture windows (a lock, a map, a face) are
  turned into an image for sending only when they've changed, not up to
  ten times a second regardless.
- **A setting for a slow machine.** *Background world work* (General):
  *Gentle* gives the world's out-of-sight work half the time a frame.
  Everything still happens; it just finishes a little later.

## Round 135: Townsfolk with inner lives

The people of every town now have hidden talents, skills they learn by
doing, feelings that rise and fade with what happens to them, memories,
and opinions of the folk they know. What they say comes of all of it,
and the words themselves show how it's said.

- **Talents.** Everyone has a hidden gift (or blind spot) for each of
  twelve skills: cooking, hunting, fishing, farming, trading, building,
  making things, fighting, books, healing, leading and people. A child's
  talents lean toward their parents'. Talent sets how fast someone learns
  and how far they can go: the ungifted level off well short of mastery.
  Nobody knows the numbers. A parent or neighbour might say a child "has
  a gift" or "two left hands".
- **Skills, learnt by doing.**
  - **Children** pick up their parents' trades a little each day, and
    learn from playing, from the priest's lessons, from the town's books
    (a library, more from an Academy or college) and from their hobbies.
    Coming of age, they take up a trade they're suited to when there is
    one.
  - **Grown-ups** get better at their trade every hour they work, faster
    beside a better hand at the same workplace. Crossing into good, very
    good or masterful is something they're proud of and remember. A new
    master is written up on the notice board.
  - **What skill does.** A skilled smith or tailor turns out more goods.
    A sharp trader drives a harder bargain both ways. A trained guard
    hits harder. Good builders put up buildings faster. Towns choose
    mayors who can lead and talk to people, and a quick-witted
    persuader is harder to talk round.
- **Feelings.** Joy, grief, fear, anger, shame, pride and love, and
  underneath them strain (worry, hunger, overwork).
  - **Each person takes things their own way.** A death grieves the
    dead person's family and friends and barely touches strangers. A
    violent death angers them too, and if you did it they remember you
    for it. A raid frightens the timid and angers the brave. The same
    goes for war and peace, famine, riots, the mountain erupting, a
    robbery, a wedding, a birth, coming of age, being chosen mayor, a
    festival (the better it went, the gladder the town), being wounded
    or rescued, and how you treat them: a gift, a kind or rude word, a
    joke.
  - **Feelings fade at their own pace.** Joy lasts a day or so, grief
    more than a week. They move a person's long mood as they come and go.
  - **Feelings change what people do.**
    - Grief, fear and strain take hours from the work.
    - In the evening, the frightened and the ashamed stay in, the
      grieving go to pray, and the glad, the angry and the proud go to
      the tavern.
    - A happy trader is more generous; an angry one isn't.
- **Memories and opinions.** Each person keeps a handful of memories,
  how much each mattered to them, and who it was about. Small things
  are forgotten in a few weeks; a child's death or a wedding day never
  quite. Friends and neighbours pass on what's on their minds as
  gossip, so word of what you did spreads, and changes what people think
  of you, even among those who never saw it. Each person's opinions of
  the people they know mellow over time. In multiplayer, each player is
  remembered as themselves.
- **What they say.** Over 230 sets of lines (more than 450 lines) are
  each written for a particular moment. Who's talking matters: their
  trade, temper, feelings, memories and what they think of you. So does
  how you are: where you're from, your mutations, whether you're hurt,
  soaked, armed, in rags or finery, rich or broke, wanted or holding
  office. So do the hour, the weather and how things stand in the town.
  - The most particular line that fits is the one said. A widow speaks
    of the one they lost by name, a raid's survivor jumps at footsteps,
    a new parent can't stop talking about the baby, a smith eyes your
    blade.
  - Lines said to you lately aren't said again soon.
  - The same choice runs greetings as you pass, people talking among
    themselves and things said aloud in the tavern.
  - **New things to ask:** *How are you?* (comfort them, once a day,
    when they're low), *What are you good at?*, and *Tell a joke* (it
    lands, or it doesn't, by their humour and their mood).
- **Words that show how they're said.**
  - Rage shakes, fear trembles and stammers ("W-what was that?"), and
    glee dances.
  - Grief is slow and cold blue, shame dim, pride gold, love rose.
  - Speech slows at commas and pauses mid-sentence.
  - Lines with no marks of their own take them from how the speaker
    feels; the drunk slur.
  - This applies in the dialogue window and in speech bubbles, and
    guests see it too.
  - *Moving text in speech* (Visuals) turns the motion off and keeps the
    colours.
- **`mind [name]`** (console) shows what's going on inside the nearest
  townsperson, or one named in your town.
- **Cost.** A town's day of inner lives takes well under a millisecond.
  None of it uses the dice the rest of the town's day is thrown with.
  The host works it all out in multiplayer.

## Round 136: Townsfolk who act

The townsfolk now go after what they want, live among each other, and
come together over what troubles their town. Everything they do with
each other, you can do with them.

- **Ambitions.** Now and then someone sets their heart on something,
  out of who they are and what's happened to them. They work at it day
  by day, and act through the same things everyone else does:
  - **Master their trade:** the gifted and the proud, practising late.
    The ungifted find where their gift runs out.
  - **Take up the trade they were made for:** someone stuck in the
    wrong work studies of an evening, then changes trade. If there's no
    place for it in town, they go to a town that has one.
  - **Open a business:** a venture story with them as the owner, which
    you can invest in or stock.
  - **Find someone:** the lonely and the romantic court whoever they've
    grown fond of. It may end in a courtship story and a wedding, a
    rejection, or heartbreak when someone else gets there first.
  - **Lead the town:** the able canvass when the town is unhappy with
    its mayor, then call an election.
  - **Get even:** they bad-mouth whoever wronged them about town, then
    challenge them to a duel, start a feud, or pull a low trick. If it's
    you, they come and have it out with you.
  - **Leave:** the frightened, the worn-down and the grieving plan it.
    A partner who won't hear of it slows them down. Then the household
    packs up for a better-run town.
  - **Join the watch:** the brave drill after a raid.
  - **Study:** for a place at an Academy.
  - **Make up with someone:** a reconciliation story for estranged kin.
  - **Feed the family:** odd jobs, and the desperate turn thief until
    they're fed again.
  - **Have a child:** a couple set on it has better odds.

  Rivals for the same office or the same heart sour on each other. What
  comes of it all is remembered and talked about, and goes in the
  ledger when it matters.
- **Townsfolk among themselves.** Each day some of a town's people
  cross paths, and how they get on adds up.
  - Those who keep getting on become friends; those who don't fall out,
    and a falling-out between hot heads can set two households at odds.
  - Gladness, fear and grievances rub off on others.
  - The grieving are sat with by those close to them.
  - Rumours and grudges spread at second hand, weaker each time.
- **Groups.** When enough of a town share a grievance (taxes, hunger,
  fear after a raid, the mayor, a grudge against you), and one of them
  is the sort others follow, they come together. Left unanswered, a
  grievance grows:
  - **Grumbling**, then a **petition** to the mayor (or to your
    council, if you govern the town).
  - Refused, a **protest**: evenings shouting in the square.
  - Then a **strike** (no work done), and at the worst a **riot** at
    the hall.
  - At last some **leave** for a better town, or **found a village**
    under the one who led them, who becomes its elder.

  Fear after a raid makes a militia of the brave, and hunger makes
  neighbours share. A shared death keeps a **vigil**, and shared good
  news makes a night at the tavern. A grudge against you starts with
  cold shoulders and dearer prices, then the leader confronts you.
- **Everything they do, you can do.** New things to say:
  - **Gossip:** *Heard anything lately?* What they tell you, you can
    pass on (*Have you heard...?*), from town to town. Tell someone who's
    been bad-mouthing them, and they'll never forgive that person.
  - **Rumours:** start one about someone, good or bad. It may be
    believed or not, and if it reaches the person it's about, they'll
    know it was you.
  - **Opinions:** *What do you make of...?* and *What do you really
    think of me?* The kind and the timid soften the truth; press them.
  - **Dreams and secrets:** *What do you want out of life?* (if they
    trust you), then encourage it, help with it, or talk them out of it.
    *Tell me something nobody knows*, for a true friend.
  - **Friends:** introduce two people (sometimes a match), stand someone
    a drink at the tavern, have a friendly bout, or be taught their
    craft (or teach them yours).
  - **Quarrels:** make peace between two at odds, say sorry (not
    everything is forgiven; coin may help), or threaten them.
  - **Groups:** stand with a grievance, talk it down, give to the
    hungry, or plead its case with the mayor.
  - **Sulking:** someone too angry to talk will only hear an apology.
- **They come to you.** An NPC with something to say walks over: to
  thank you (with a gift), to have it out with you, to ask your advice,
  to warn you that someone has it in for you, or to ask you for a drink.
- **Dialogue.** About 570 rule sets and 1,265 lines, more than double
  last round. There are new lines for every new kind of talk, and
  alternatives for almost every rule that had just one line.
- **Fixes.** A memory about a player now changes that player's own
  standing in multiplayer. Feelings now show in townsfolk's speech at
  the tavern, not just adventurers'.
- **`mind`** now also shows what someone wants, the group they stand
  with, who they're looking for, and their friends.
- **Cost.** A town's whole day of inner lives takes about 1.2 ms. It all
  runs on its own dice and on the host.

## Round 137: Triggers and abilities

Forged pieces no longer have modifiers that work "only at night" or "only
in the deep". Those conditions are now **triggers**, and a piece can also
carry **abilities**.

- **Triggers** are things that happen to you or that you do. Each trigger
  on a piece sets off one thing:
  - **One of the piece's own modifiers**, which then works for a while (a
    Brutal edge for twelve seconds after you're struck). Night and the old
    places still keep their modifiers working while they last.
  - **One of its abilities.**

  How often each one comes up varies:
  - **Often:** when you're struck, land a blow, roll, block or loose a
    full draw; a tool when it breaks a block.
  - **Now and then:** a telling blow, a kill, the first blow on an unhurt
    foe, an arrow from eight paces, being set alight or poisoned, being
    mended, running out of breath, striking a master, ore, felling a tree.
  - **Seldom:** a perfect parry, rolling clear of a blow, falling below
    half health, five blows in a row unhurt, three foes about you, a long
    fall, going into water.
  - **Rarely:** falling below a fifth of your health, three kills in
    twelve seconds, nightfall, going down into an old place, and a blow
    that would have killed you (you live at one heart, once every five
    minutes).
- **Abilities**, 26 of them, each with its own effects and sound:
  - **Support:** Healing Aura, Aegis (a shell of light), Rallying Light,
    Quickening, Bloodrage, Bramble Mantle, Whirling Blades.
  - **Damage:** Flame Nova, Glacial Spikes, Chain Lightning, Meteor,
    Starfall, Sunlance, Earthsplitter.
  - **Control:** Grasping Roots, Cyclone, Time Slip, Thunderclap, Plague
    Cloud, Soul Siphon, Spirit Wisps.
  - **Melee:** Shadow Step, Phantom Blade.
  - **Tools only:** Shatterstrike, Golden Touch, Seeker's Light.

  A sigil flares under you as one is cast. Lasting ones stay drawn on you
  as you move: the golden ring, circling blades, the shell, a red rage,
  thorns and after-images. Everyone playing sees and hears them. An
  ability that needs a foe does nothing, and costs no wait, when there's
  none about. A piece's stars make its abilities stronger.
- **Where they come from.** Each material and additive brings its own:
  - Living Amber gives a healing aura when you're struck.
  - Drake Scale calls a meteor when you bring a foe down.
  - Phoenix Ash makes a flame nova at the brink.
  - Clay, glass, antler, coral and relic shards can go into the work now
    too.

  An ability with no trigger in the work comes with its own. A trigger
  with no ability wakes one of the piece's modifiers. Hovering over an
  additive at the forge spells out what it brings. Fine pieces from the
  old places carry an ability now and then.
- **Changing them round.** At the anvil, choose a piece and then *Change
  round its triggers*. Pick two triggers and they trade what they set off.
  It costs a little of what the piece is made of (an iron ingot, a
  string, a hide) and some coin. What the piece has is never added to or
  taken away, only moved around.
- **Old saves.** A modifier "of the night" now wakes at nightfall and
  works all night, as before. "Desperate" now comes below half health,
  "of the deep" in the old places, and so on.

## Round 138: More triggers and abilities, drawn in the world's own style

- **11 more triggers.**
  - **Now and then:** a heavy blow, striking one of the dead, eating, the
    last foe about you falling, being struck from three paces or more.
  - **Seldom:** being struck from behind, your guard breaking, landing a
    fish.
  - **Rarely:** felling an unhurt foe with a single blow, daybreak (a
    modifier then works all day), and rain setting in (a modifier then
    works while it rains).
- **12 more abilities:**
  - **Wall of Flame:** fire across the ground before you for four
    seconds.
  - **Geyser:** throws a foe off its feet.
  - **Ironskin:** every blow a third lighter for eight seconds.
  - **Blood Pact:** each blow you land mends you.
  - **Chain Hook:** drags the furthest foe to you.
  - **Frost Lance:** freezes a foe solid.
  - **Swarm:** bees harry a foe for five seconds.
  - **Well of Night:** pulls foes in and snaps shut.
  - **Spring Bloom:** clears burning, poison, chill and bleeding, and
    mends.
  - **Smoke Veil:** foes lose you, and half their blows go astray.
  - **Spirit Wolf:** runs a foe down and bites three times.
  - **Gale Step:** a four-pace dash that cuts whatever you pass.

  Honeycomb, tiger pelt, scorpion sting, fish oil, moth dust, sun seed
  and more go into the forge to bring them.
- **Every ability redrawn** the way the world itself is drawn:
  - whole pixels on the world's grid, with no soft blurs or glows;
  - each kind of light in five shades from dark to bright, dark at the
    edges;
  - fades done with a stipple of pixels;
  - moving a frame at a time, as the people and beasts do.

  This covers the sigils, shockwaves, ice shards, the meteor's burning
  stone and its streak of fire, molten fissures, curling roots, the
  banded Sunlance, wisps, clouds of rot, the clock of Time Slip, falling
  stars, whirlwinds, shells of light, chains, bees, a pixel spirit wolf,
  and the auras worn as you move.

## Round 139: Weapon specials, relics and smiths, and the jail

- **Every weapon has a special.** Hold the attack button, on a foe or at
  the air in front of you, and the weapon winds up its own move. Let go
  once it's ready (a flash and a ping) to use it. Let go sooner and you
  get the plain blow.
  - **The warning.** While it winds up, the ground it will cover lights
    up in the move's colour, filling outward as it winds. The edges march
    while it charges and flash white once it's ready. A diamond marks
    where you'll end up (a lunge's end, a leap's landing, the step behind
    a foe), and a ring of pips round your feet fills up. Every player
    sees it, so you can see each other's coming.
  - **Light weapons** wind up quickly. Some cost less stamina than a plain
    blow:
    - **Bare hands, Shoulder Barge:** a shove that throws a foe two paces
      and leaves them reeling (½ stamina; a punch costs 1).
    - **Dagger, Shadowstep:** you step behind your foe and stab them in
      the back, twice as hard and always a telling blow (1½; a stab
      costs 2).
    - **Staff, Leg Sweep:** knocks everyone round you off their feet
      (1½; a sweep costs 2).
    - **Sabre and short sword, Flurry:** three quick cuts across the
      front of you (2½).
    - **Sword, Lunge:** two paces forward in a flash, through everyone in
      the line (3).
  - **Middling weapons:**
    - **Spear, Skewer:** a thrust three paces long that throws the whole
      line back (4).
    - **Harpoon, Haul In:** throws its line four paces and drags the first
      foe it hits to you (3½).
  - **Heavy weapons** are slow to wind up and cost dear, and do far more:
    - **Club and mace, Skull Crack:** stuns the foe (4).
    - **Axe, Whirlwind:** cuts everyone round you, through their guard
      (5).
    - **Flail, Chain Reap:** an arc two paces deep that goes over shields
      (5).
    - **Halberd, Reaping Arc:** five paces wide, and throws everyone back
      (6).
    - **Greatsword and battle axe, Leaping Cleave:** a leap and a blow
      where you land, at double strength (7).
    - **War hammer, Earthshaker:** the ground splits and everyone within
      two paces is thrown down (8).
  - **Looks and sound.** Each special has its own look, drawn in the
    world's pixels, and its own sound.
  - **The weapon's tooltip** shows its special.
  - **A new trigger, "special",** goes off when you use one. Antler brings
    it in the forge. Heavy specials also count as a heavy blow.
  - **Bows** are unchanged: holding the button still draws them.
- **Relics:**
  - A relic now comes only from a master of an old place, and only now
    and then. A third-tier master always drops one. Chests and braziers
    give relic shards instead, and a vault's plinth holds an idol.
  - The anvil's relic mode can **salvage** a relic into three relic shards,
    plus any shards that were set in it.
  - A relic set down now shows on a carved stone pedestal, floating over
    it in a ring of its own light.
- **Smiths:**
  - The better the smith, the dearer they are (a master asks about three
    times an apprentice's price) and the more stars their work has.
  - A smith can make anything forged at an anvil, sorted into kinds:
    blades, heavy arms, polearms and crossbows, armour and shields, tools.
  - What you pay goes into the smith's own purse.
- **Fallen stars:**
  - The rare townsfolk with a wing of their own greet a fallen star as one
    of their own, call out the first time they see you, and have a talk of
    their own with you.
  - The talk goes a step further each time: where they fell, what they
    remember, how to spend the wing, another like you in another town.
    At the end they give you a keepsake.
- **The jail:**
  - What the guards take off you goes into an **evidence chest** in the
    jail (or the town hall), not somewhere unseen.
  - The chest has a new strongroom lock, the hardest there is. It locks
    again as soon as it's shut, and a guard anywhere in sight of it counts
    as watching. You can't reach it through the bars.
  - On release the guard hands back what's still in the chest.
  - A town with three guards or more keeps one at the jail door while
    anyone is in the cell.
  - Someone coming to have a word with you while you're locked up now
    comes in through the door to the bars, rather than talking through
    the outside wall.
  - Grieving kin (and a bandit messenger, and a broker of contracts) now
    walk off when they're done with you, rather than vanishing on the
    spot.
- **Fixes:**
  - Dungeon tier badges now show on the map. They were only drawn when a
    square was 16 pixels or more, which no zoom level reached.
  - Holding armour in your main hand no longer blacks out the screen.

## Round 140: Citizens and pardons

- **Making citizens.** The head of a town can make others its citizens.
  Open the council (N), go to the People page and pick **Citizens and
  pardons**.
  - **The others playing.** Each is listed with where they stand with the
    town: a citizen, a citizen elsewhere, wanted, charged, exiled or in
    the cell. **Make a citizen** sends them an offer, which they accept
    or decline. It shows on their HUD ("CITIZENSHIP OFFERED · N") and
    opens when they press N.
    - Accepting makes them a citizen, lodging with a family until their
      own home is built. It ends any citizenship elsewhere (and the
      offer says so, and that heading another town would go with it).
    - Someone the town has charges against, or has exiled, has to be
      pardoned first.
  - **Newcomers.** Those staying in town who aren't its own are listed
    too: a family of nomads camped outside, an adventurer between roads,
    a travelling merchant. **Make a citizen** takes them in there and
    then: a bed where there's one, work the town is short of, their
    names in its ledger. One you can see becomes a townsperson where
    they stand.
    - A merchant from another town leaves it for yours.
    - Folk only on a day's trip from their own town aren't listed.
  - You can also ask them face to face: talking to one of them as the
    town's head, there's a new topic under Town & realm ("Settle here:
    I'd make you a citizen"). Someone who thinks badly of you turns you
    down.
- **Pardons.** On the same page, **Pardon** clears another player with
  the town: the charges dropped, the watch called off, any exile lifted,
  the record wiped clean. If they're in the cell or being led to it, they
  are let go with their weapons back.
  - The pardoned player gets a notice saying who pardoned them and what
    was lifted. The town's ledger notes it.
  - What folk saw them do isn't forgotten: a killer is still feared.
  - A realm's ruler can pardon throughout the realm: **Realm pardon** on
    the same page, or the crown's Court page, **Pardons**. That covers
    every town of the realm, and desertion from its war.
- **Fixes:**
  - **A matter sent to the council seemed stuck.** A town's hours are
    worked out as each one ends, so the ten o'clock sitting really
    happened at eleven. For that hour a matter you had decided away from
    the hall still read "sent: voted on at 10:00". A town a player
    governs now sits on the stroke of ten, and what was sent is voted on
    then.
  - **A guest's HUD went missing in a town.** For a guest who was a
    citizen lodging with a family, the HUD's status line looked up the
    family's house. A guest's screen has no town laid out, so the lookup
    failed every frame and took the whole HUD with it, for as long as
    they were in that town. The host now sends the family's name (and,
    for a guest who governs where they stand, their title). The status
    lines and the minimap's picture are also drawn on their own, so a
    fault in one leaves the hearts and belt up.
  - The minimap now reads the map at whole squares. Off a whole square
    (a guest's position between the host's updates) it could find no
    block and fail.
  - The lodging line now shows the family's whole name ("Citizen ·
    Najjars' guest") instead of cutting it off after a letter.
- **Version 1.40.0.** Worlds from 1.39 load as before.

## Round 141: Lighter on the network

Wi-Fi dropping out while playing together. Measured with a host and a
player joined, the game was far heavier on the network than it needed to
be, and nothing stopped it piling up on a connection that couldn't keep up.
Nothing found would knock a network over on its own, but on a weak or busy
Wi-Fi it would keep it saturated. All of it is fixed:

- **Most of what was sent wasn't needed.** Every townsperson and beast near a
  player had their internal countdowns sent 20 times a second (when they'd
  next eat, mend, sit, look for a roof). The player's screen never uses them.
  They're no longer sent. Clocks the player's screen does use (a step from
  one square to the next, a word over someone's head, someone's idle
  business, a beast winding up a blow) are sent when they start or go wrong,
  and the player's screen runs them on itself in between. In a town this
  took a player's share from about 130 KB a second to about 14.
- **Compressed between computers.** The game's server now uses the
  compression every browser's WebSocket understands, for each player on
  another computer (not the host's own browser, which is on the same
  machine). That roughly halves the rest again (about 6 KB a second in a
  town) and cuts the ground to a tenth.
- **No more bursts.** Coming into new ground sent three or nine whole
  regions in one go, up to about 0.8 MB at once. They now go one at a time,
  the one underfoot first, and are never sent twice while one's still on
  its way.
- **A player whose connection can't keep up.** The server used to keep
  queuing for them with no limit, so their connection stayed jammed for
  as long as anything was sent. Now, once about 256 KB is waiting for
  them, the host holds back until it has gone through, then sends what has
  changed since in one go. A connection with 32 MB waiting (one that has
  stopped altogether) is let go of; the player can join again.
- **Input.** A player's screen sent what they were pointing at every frame
  (60, or 144 on a fast screen, little packets a second). Pointer-only
  movement now goes at most 30 times a second (15 on the "light" setting).
  Keys and clicks still go at once.
- **Checked and fine:** the "who's hosting nearby?" call-out on the network
  is one small message every two seconds, and only while hosting. The
  title screen's link to the server reconnects at most once a second.
  Pictures in windows sent to players are small (the world map at most, a
  few tens of KB a second while open).
- **Version 1.41.0.** Worlds from 1.40 load as before. Host and players need
  the same version, as always.

## Round 142: True shapes, town maps, cold shoulders

- **Weapon specials strike in shapes, not squares.** Holding the mouse to
  wind up a weapon's special used to pick out whole squares in one of
  eight directions, so a beast standing on the diagonal could slip
  between them. Each special now covers a real shape, at exactly the
  angle you aim it, and anyone it touches is struck (a big beast is
  struck if any part of it is inside):
  - A strip at any angle: the shoulder barge, the club's crack, the
    sword's lunge, the spear's skewer, the harpoon's haul.
  - A slice of a circle in front of you: the flail's reap (narrow and
    long), the halberd's hew (wide), the sabre's flurry.
  - A circle round you: the quarterstaff's sweep, the axe's whirl.
  - Several at once: the warhammer's quake (a heavy blast where it lands,
    a weaker ring round it); the greatsword's cleave (a strip as you
    leap, then a circle where you land).
  - The dagger's step through the shadows: a circle round the one you
    step behind, or, with no one picked, a faint strip showing the way
    you'll go.
  - Steps and leaps (the lunge, the cleave, the dash behind) still land
    on the nearest square that way.
  - The warning drawn on the ground is the shape itself, in the same
    look as before: stippled, filling outward from you as it winds up,
    its edge marching while it winds and flashing once it's ready, a
    line inside where it lands harder, a diamond where you'll end up.
    Players in your world see your aim the same way.
- **More to a town's past.** A town's history (on the plaque on the
  square, in the library's annals, in what folk tell you) is now made of
  much more:
  - How it began: a fort, a miners' camp, a ferry and its inn, a boat
    that never put to sea again, a shrine, a market at a crossroads, a
    woodcutters' camp, herders who stayed, refugees, exiles from a
    neighbouring town. Each beginning can lead to something later (the
    fort pulled down for its stones, the seam running out, a bridge
    where the ferry crossed).
  - Its luck: steady, blessed, troubled or turbulent. A blessed or
    troubled town may remember a run of Golden Years or Hard Years.
  - Forty new kinds of event, many naming the townsfolk involved: a
    guild founded, a bell cast, a feud between two families (and how it
    ended), a headman who ran off with the town chest, a healer who
    stopped a fever, a child of the town who became famous, a beast
    seen at the old well, a renaming, folk leaving to found a
    neighbouring town (founded in the right year).
  - Some events lead to others: a flood to a dyke, a fever to a hospice,
    a hungry winter to a granary.
  - Each people has more of its own events, there are many more old
    legends, and a town can be known for something from its own past
    (its bridge, its fair, its feuds).
  - For the realms: five more reasons for old wars, and six more things
    that once befell a whole land. A war's history always says what the
    peace settled.
  - Towns whose history was already told keep it. Towns told of for the
    first time get the new kind.
- **Folk who hold something against you act like it.** How someone feels
  about you is now taken all together: their opinion of you, what they
  think of you privately, anything you did that they still hold
  against you, and the anger or fear it left. It decides what they'll
  talk to you about:
  - **Wary:** nothing personal. No secrets, gossip, dreams,
    introductions, lessons, bouts, drinks or favours.
  - **Cold:** only what has to be said: trade (if they'll still deal
    with you), the town's business, an apology, a gift. Often a curt
    "What do you want?" to start.
  - **Won't speak to you:** they turn their back with a word, or none,
    and don't greet you in the street (a glare at most). Talk to them
    again straight away to plead: they'll hear an apology or take a
    gift, and that's all.
  - Someone who's afraid of you, because you hurt or threatened them,
    shrinks back instead.
  - Family forgive more easily. Someone who came to you (the mayor
    with a warning, someone with something to say to you) still says it.
- **The world map has tabs.** **1 · World** is the map as before.
  **2 · Civilization** appears while you're in a town or city:
  - It shows the town's plan, drawn only where you've walked: its
    streets, square, water, fields and walls.
  - The buildings you've passed close by are coloured by what they're
    for: homes, trade, food and drink, the hall, faith, crafts,
    learning, the watch. The ones folk look for carry a sign. A great
    city's landmarks are outlined.
  - Down the side are the places you know there (homes are counted).
    Click one to find it on the plan. Point at the plan to name a
    building.
  - Drag or WASD to move, the wheel to zoom, Space to come back to
    you. Number keys 1 and 2 switch tabs.
  - What you've seen of each town is kept in the save. A player in
    someone else's world gets the plan from the host.
- **Slower openings.** The leader's, the brigand's and the outworlder's
  opening scenes now play at about two thirds of their old speed, so
  there's time to read what's said and what's written at the end.
  Enter still skips them.
- **Version 1.42.0.** Worlds from 1.41 load as before.

## Round 143: A more detailed town map

The world map's **Civilization** tab draws the town in much more detail,
in the world map's own pixel style:

- **What's really there.** Each tile shows what's on top of it, in that
  block's own colour: the roofs (slate, red tile, thatch, snow, and the
  flat roofs of the desert peoples), chimneys, trees, crops, flowers,
  lanterns, signs, awnings, fences, benches, wells, gravestones, statues,
  the paving of the streets and the square, the bare ground, the water.
  Taller things are lighter, with a shadow just below them. Each
  building's edge is drawn darker, and its door is marked on the side it
  opens onto.
- **Three looks, by zoom**, like the world map's:
  - **Far out:** a dot of colour a tile, so a whole city fits.
  - **Closer:** a little stamp of each tile: rows of roof tiles, a round
    treetop, ripples on the water, furrows in the fields, setts in the
    paving.
  - **Close in:** a glyph on its ground for each tile, the way the world
    map draws its land: ♣ and ♠ for trees, ≈ water, " grass, , earth,
    · sand, * snow, " crops, * flowers, ¤ lanterns, ! signs, = awnings,
    + fences, † graves, ▒ roofs. Known places' names appear over them,
    and you are the world map's @.
- **The unknown** looks as it does on the world map: dark, shaded ░ close
  in, until you've walked near it.
- **Known places** carry their sign on a dark square, like towns on the
  world map (a dot of their colour far out). The list down the side and
  pointing at a building work as before.
- **More zoom steps**, from the whole town down to sixteen pixels a tile
  (as far as the town's picture stays a sensible size).
- **Playing together:** the plan a player gets from the host carries the
  same detail (about 30 KB for a city, once).
- **Version 1.43.0.** Worlds from 1.42 load as before.

## Round 144: Sieges and command

Wars are fought on a bigger scale now: battles by bands under their own
captains and banners, walled towns besieged and stormed, the treatment of
a taken town decided by who took it, and you able to command when you
have the rank.

### Battles by bands

- **Bands.** Each side's soldiers form bands of a few to a dozen: the
  left, the centre and the right of the line, a reserve, the bowmen, the
  horse, and any hired swords. Each band has a **captain** and a
  **banner** carried over its ranks in the realm's colours (a rider
  carries it for the horse). Each band also has its place on the field,
  its current order, and its **morale**.
- **Orders:** hold, advance, charge, fall back, round their flank, rally,
  loose (bowmen), lock shields (a realm that knows the shield wall),
  follow me, and, at a siege, storm and man the walls. Captains shout
  them, and the band keeps its ranks: soldiers keep their places in the
  line, step round one another, and close up when someone falls.
- **Morale** drops with losses, with being taken in the flank or the
  rear, with being outnumbered, and when a captain falls or a band
  alongside breaks. It rises when a commander is near, when the band
  rallies to its banner, and with each enemy downed. A **wavering** band
  won't go forward. A **broken** band runs, and can be rallied once it's
  clear of the fight.
- **The commander of each side** runs the chosen plan (line, flank,
  pincer, hold, works, feint, retreat) as a series of orders to its bands,
  and thinks as it goes:
  - commits the reserve where the line gives;
  - turns a band to meet a flank attack;
  - sends the horse at the enemy's bowmen or into a flank;
  - pulls the bowmen back when they're rushed;
  - pursues a broken enemy, or falls back in good order when the day is
    lost.

  Bold, cautious, steady and cunning commanders each fight it their own
  way.
- **In the fight itself**, soldiers look for an opening on an enemy's
  side. Bowmen loose in volleys. The wounded drop back to bind their
  wounds. A charge hits hard, and the horse harder. A blow from the flank
  hurts more. Shields block, and a shield wall blocks more.
- **Fallen banners.** When a bearer falls, the colours lie where they
  dropped. Someone in the band takes them up, or you can: stand on them
  and press **F**. Carry them and the band is yours to lead. Win the day
  carrying them and the realm names you a **captain**, with a band of
  your own in the battles to come.
- **The scale of it.** Up to 60 a side are on the field by default (the
  rest come up from the rear as the first fall); Settings → General →
  *Soldiers on the field* sets 16, 32, 60 or 90. (Round 145: the camera
  no longer draws back for a big fight, and *Wide view in battles* is
  gone.) War horns, drums and the din of the line are in the mix, and
  dust rises where bands march.

### You in command

- **Who commands:**
  - a realm's ruler commands its host;
  - a town's head leads its levy (or the whole host, when it's their own
    town that's fought over);
  - a captain of the realm leads a band;
  - everyone else fights in the band nearest them, under its captain.
- **B** opens the **war table**. In a battle it shows our bands and
  theirs: their strength, morale, and what each is doing. It has a map of
  the field. Pick a band (1–9, 0 for all, or click it), then give an
  order by key or button: H hold, A advance, C charge, F fall back,
  W round their flank, R rally, L loose, S lock shields, O follow me,
  T storm, M man the walls, X back to its captain. Click the map to set
  where a band goes; right-click it to advance there. The battle never
  stops for this. A band you give an order keeps to it, and the rest
  follow the commander's plan. You can change the plan mid-battle.
- **Before a battle** (the council of war), choose your plan. The table
  shows how each plan answers theirs, if your scouts have found it out,
  and whether the ground favours it. You can **send scouts**, leave it to
  the marshal, or, behind walls, **shut the gates** and stand a siege.
- **Playing together:** guests have their own ranks, their own war table,
  and the same drawn-back view.

### Sieges

- **When a siege begins.** A decisive win before a walled town begins a
  siege, unless the beaten army was cut to pieces and the ram is already
  through. A walled town too weak to meet the enemy in the field shuts
  its gates and waits behind its walls. An **unwalled town** can be
  surrounded too, if the army is strong enough. That makes a smaller
  siege: its people barricade the streets.
- **Day by day:**
  - The garrison is the watch, whoever made it back from the field, and
    townsfolk who take up spears.
  - The stores run down (full, half or quarter rations). Hunger brings
    famine and unrest.
  - The camp builds ladders, rams and catapults (as far as the realm's
    knowledge goes). Catapults batter the wall, sappers dig under it, and
    a stretch can come down.
  - Fever and weariness thin the camp.
  - The defenders sally out at the engines, mend the walls and send for
    relief. A relieving army fights the besiegers.
  - The besiegers offer terms, generous or hard, and the town accepts or
    refuses.
  - A starving or despairing town may be **betrayed** from within.
  - Either commander may decide it's time to storm.

  It ends with the town stormed, surrendered or betrayed, or the siege
  lifted. All of it goes into the war's record and the towns' histories.
- **On the ground.** Near a besieged town you see the siege lines:
  - the camp with its fires and engines, the walkways and steps up the
    wall, the barred gates, watchmen on the walls;
  - stones from the catapults striking the wall.

  **The assault** is fought where you are:
  - ladders carried to the wall, raised, pushed down and raised again,
    and climbed;
  - the ram at the gate until it gives;
  - the defenders at their posts on the walls, at the gate and in the
    breach, with archers shooting from the walls;
  - the storming parties fighting their way through and on to the square.

  Hold the square and the town falls. Throw them back, and that counts
  as a failed assault.
- **The siege's own orders** are on the war table when it's yours to
  command:
  - the defenders: rations, sally, mend the wall, send for relief, and
    accept or refuse terms;
  - the besiegers: where to storm at dawn (the gate, the breach, the
    walls, the barricades, or all at once), what to build, whether to dig
    under the wall, terms, or lifting the siege.

  It's marked on the world map: the besiegers' lines march round the
  town in their colours.

### The sack

How a town taken by storm is treated depends on who took it. There are
two scales: **greed** (the coin, the stores and the goods carried off)
and **cruelty** (fires, killing in the streets, prisoners). Together
they decide the outcome: **taken in good order**, **plundered**,
**sacked**, or **put to the sword**. What moves them:

- **The conquering people's ways and faith.** A martial people, or one
  that raids by sea, is harder. A merchant people takes more and kills
  less. A pious or learned people is gentler, unless it's a holy war. A
  faith that holds charity, patience or hospitality highest softens
  them.
- **Their ruler.** An NPC ruler's temper and kindness count. A player
  ruler can decree the **conduct of the realm's armies** on the crown's
  Decrees page: mercy, custom, loot (plunder, no killing) or no quarter.
- **The commander in the field.** Their temper and kindness count, as
  does being merciful, stern, grasping or honest. If you command, you
  give the word yourself on the war table: spare the town, plunder but
  no killing, or the town is yours.
- **What went before.** A long siege, assaults thrown back, terms
  refused, or a hated enemy make it worse. A town of the same faith, or
  one that was theirs once, is spared the worst.

The town takes it hard (low spirits, unrest), and after a sack some
families flee to their old realm's towns. If you led the army, they
remember it was you.

### Console

- `battle [size]`: a battle now, outside the town you're in, against the
  realm at war with it (or its nearest neighbour, which declares war).
  With a size, that many a side are on the field.
- `siege [storm] [town]`: the town besieged; with `storm`, the assault
  starts there and then.

### Version 1.44.0

Worlds from 1.43 load as before. A war in progress carries on, and its
next decisive win before a walled town begins a siege.

## Round 145: Hosts, outposts, and who really fights

Rulers and mayors at war raise their own hosts, choose who commands them
and send them where they like. Realms at war build outposts near the
front that stop what passes. Every soldier is now someone from a town.

### Hosts

- **Raising one.** If you rule a realm or head a town and it's at war,
  open the war table (**B**) and go to the **Hosts** tab (click it, or
  press **Tab**). Choose *Raise a new host*, pick a town (a mayor can only
  use their own), and set how many. The watch goes first, then the levy.
  A town keeps one of its watch at home, and sends no more than half of
  its able-bodied (more in a small realm: see below). The page says how
  many it can spare, and how many of them the town's armoury can arm.
- **Mustering.** A host takes an hour to muster, then it's in the field:
  "the First Host of Kingsdale", or "the Levy of Morcross" if a mayor
  raised it. Its soldiers are away from their town the whole time, so
  the town has fewer at work and fewer on its watch.
- **Its commander.** The best of its own commands it at first: a captain
  of the watch, else the drilled, the brave and the skilled. You can
  name another, call in a town's captain who isn't with it yet (they
  join it), or take command yourself. The commander's skill counts in
  every fight it has, and they choose its plan of battle by their own
  nature.
- **Orders.** Pick a host, then a target:
  - *Attack* an enemy town (it offers battle there);
  - *Lay siege* to it (or join the siege that's already there);
  - *Clear it*: an enemy outpost;
  - *Hold* a town of ours (it comes out to defend the town if it's
    attacked);
  - *Come home*, then *Stand down*.

  It marches at a little over two leagues an hour; the table shows how
  long until it's there. Whoever raised it, the realm's ruler, or whoever
  commands it can give it orders.
- **What happens.**
  - At an enemy town it offers battle. If you're near, the battle is
    fought on the ground and you're in it, as its marshal if you command
    it. If it wins, it camps on the field and goes again after a rest.
    If it loses, it falls back home.
  - At a siege it camps with the besiegers. If the town falls, the host
    holds it.
  - A host holding a besieged town is shut in with it, and fights on its
    walls.
- **On the map**, a host is a ► in its realm's colour. The HUD shows
  what yours are doing.

### Outposts

- **Watchtowers and stockades.** Towns near the front put them up on the
  road toward the enemy:
  - **Watchtower:** sees far, holds 3, and goes up in about ten hours.
  - **Stockade:** a ring of logs with a gate, holds 5, holds out much
    better, and takes about twenty hours to build.

  The garrison is the town's own watch, at their posts: up on the
  platform, at the gate, by the fire. As a ruler or mayor, you build your
  own from the war table's **Outposts** tab: choose the town, which way
  it faces and the kind. From there you can also send more men to one,
  or abandon it. AI realms don't build in towns you govern.
- **In the way.** An army or host that passes within sight of an enemy
  outpost has to deal with it, and fights a **skirmish** there.
  - A garrison that holds throws them back and costs them hours on the
    march (a stockade costs them more).
  - One that's overrun is burned, and its garrison killed or taken.

  Raiders going past one may be seen from it, and driven back or let
  slip past; the town they were after has it in its ledger. Near you,
  a skirmish is fought on the ground.
- **The end of it.** When the war ends, the garrisons go home. Burned and
  empty posts come down after a while. On the map an outpost is a ♜ in
  its realm's colour (grey once burned).

### Who really fights

- **Only real people.** Every soldier in a battle, a siege or a skirmish
  is someone who lives in one of the realm's towns. No soldier is made up
  to fill a gap. A town that hasn't been laid out yet is laid out a
  little at a time while the war is on, and sends no one until it is
  (except the town being fought over, which is laid out right away).
  Hired bandits are real band members, as before.
- **Small realms draft heavily.** A realm with few people (about 70 or
  fewer), or one fighting a realm more than twice its size, calls up
  **75% to 100%** of everyone near the front who can fight. That
  includes the old (never the children), and only the mayor, nobles and
  priests stay home. How hard it drafts depends on how badly it's
  outmatched, how warlike it is, and its ruler's nerve. Its capital's
  ledger records the call-up. A host raised in such a realm can take as
  many, and one of its towns under siege puts nearly everyone on the
  walls.
- **Not everyone gets a spear.** Each town's armoury arms about as many
  as its usual levy, plus a few more with a smith, a guardhouse or
  barracks. Beyond that, the levy fight with what they have: a farmer's
  hoe, a woodcutter's axe, a builder's hammer, a cook's knife, or a club.
  They go bareheaded and are worth less in the fight. The raise page
  tells you how many will go short.
- **Some never come.** Before a battle, a few of the levy slip away. More
  slip away when the realm takes everyone, when they've only their tools
  to fight with, and when they're timid, wretched or old. Most leave for
  a town of another realm (a neutral one if there's one near, otherwise
  even the enemy's). The rest lie low at home for a day or two. Their
  town's ledger says who went, and where.

### Fixes

- **Guards and soldiers stay off the roofs.** NPCs no longer walk over
  house roofs: they go round, unless they're up there already and on
  their way down. The watch and soldiers now step down off a roof like
  everyone else. Only those posted on a wall, a platform or a ladder
  stay up. Soldiers no longer spawn on a roof when a battle starts next
  to a house.
- **No zoom-out in battles.** The camera stays where it is in a battle,
  however big. *Wide view in battles* is gone from the settings.

### Version 1.45.0

Worlds from 1.44 load as before. A war in progress carries on with no
hosts or outposts until someone raises or builds one, and its soldiers
are its towns' own from the next battle on.

## Round 146: Towns known for something

Most towns, every city and some villages are now known for something. It
might be an arena where gladiators fight for glory and the condemned for
their freedom, a great library with a star tower, the way down into the
old places under the town, and so on. Each one is built in its people's
own way, run by the town's own people, and has its own days and its own
things for you to do.

### What a place can be known for

| Kind | Village | Town | City |
| --- | --- | --- | --- |
| Arena | fighting pit | amphitheatre | colosseum |
| Library | scriptorium | great library | grand library |
| Holy seat | shrine | abbey | cathedral |
| Bazaar | | market hall | grand bazaar |
| Forge | bloomery | forge quarter | great foundry |
| Citadel | | fort | citadel |
| Baths | hot spring | bathhouse | thermae |
| Theatre | | playhouse | grand theatre |
| Racecourse | horse fair | racecourse | hippodrome |
| Fairground | fairground | fairground | |
| Old ruins | ruins | ruins | ruins |
| Winery | winery | winery | |
| Shipyard (coast only) | | shipyard | great shipyard |
| Gardens | | gardens | royal gardens |
| Monastery | monastery | monastery | |
| Apiary | apiary | | |
| Stone circle | stone circle | | |
| Quarry | quarry | quarry | |
| Delve | | delve | deep delve |

- **Who gets what.** It depends on where the place is (mountains, the
  coast, open plains, old places nearby), on its people (a warlike realm
  builds arenas and citadels, a learned one libraries, a pious one holy
  seats) and on its size. Each kind has a cap on how many there can be in
  a world, every one already given makes another less likely, and two of
  a kind are never close together. The world map shows what a town is
  famous for when you point at it.
- **No two alike.** Each is built in its people's style: a marble
  colosseum, a ring of carved holmgang posts, a jade courtyard; a stave
  church, a ziggurat, a jade temple; a sauna or marble thermae. Each also
  has its own features, drawn from that kind's list. An arena might have
  beast cages, cells for the condemned, a lord's box, an awning over the
  stands, a gladiator school, or a champion in bronze. Each has its own
  name and founding year too.

### Its people

- **Staff.** When a town is laid out it takes on people for its places:
  gladiators, a master of the games and a bookmaker at the arena, a
  librarian, scribes and an astronomer at the library, clerics, smiths and
  founders, vintners, monks, delvers, actors and musicians, stallholders,
  gardeners and so on. They come from the commoner trades that can spare
  them, at most about one adult in seven. Anyone lost is replaced from
  the town in time.
- **At work.** You can see them working: gladiators at the posts,
  hammers and sparks at the forge, scribes inking, the astronomer at the
  glass by night, the vintner at the press, bees round the beekeeper,
  stallholders and showmen calling out their wares.
- **The days.** Each place keeps a calendar:
  - the games every few days, with bouts between named fighters, a title
    bout, and one of the condemned fighting for freedom;
  - race days;
  - a play most nights (dark one night a week);
  - services morning and evening, and a saint's feast once a month;
  - lectures and star-watching;
  - auctions, fair days, the pour at the foundry, the harvest and
    tastings, a ship launched, the drill, the evening bath, the gathering
    at the stones, and the delvers going down.

  People with time to spare go: to a seat in the stands, a pew, a place
  in the water or a walk round the gardens. More go to the big days, and
  the brave favour the arena while the pious favour the prayers.
- **What comes of it.** Fighters build records, a champion rises, and
  the condemned win their freedom after three wins. Horses win races,
  plays become famous (or don't), and pilgrims come for feasts. Now and
  then a delver doesn't come back up, and their name goes on the
  memorial. The news goes on the town's board, into its history and to
  the towns around it. Each day's crowds bring coin to the town, and the
  staff are paid from it.

### What you can do

Almost everything in these places can be used. The gate, board or sign
of each opens a window on it with three tabs: **What's on**, its
**board** and **Its story**.

- **Arena.** Place wagers at the odds on the card before the games
  start, then collect your winnings from the bookmaker. Watch the bouts
  played out on the sands. Fight one of the school yourself: there's a
  purse and the crowd's cheers during the games, and your name grows
  with each win. Beat the champion before the crowd to win the laurels.
- **Racecourse.** Bet on the race card and watch the horses in their
  silks come round the course. Ride a lap on your own horse from the
  gates to the winning post to set the course record.
- **Theatre.** Buy a seat for tonight and watch the play, line by line,
  with the house cheering or jeering at the curtain.
- **Library.** Study at a lectern once a day: you'll learn of an old
  place or something from the town's own books. Buy a map of the country
  around, or a chart of the stars, and watch the stars through the great
  glass by night.
- **Holy seat.** The font heals you, the relic blesses you, and you can
  light a candle or buy holy water.
- **Bazaar.** Browse the stalls, sell gems to the changer and bid at the
  auction.
- **Forge.** Smelt your ore at the furnaces, buy ingots and fill the
  guild's contracts.
- **Citadel.** Drill with the garrison, shoot at the butts, or hire a
  sellsword for a day.
- **Baths.** Take the waters, have a rub-down, or just stand in the
  pool.
- **Fair.** Strike the bell (the festival's striker game), throw rings
  for prizes, have your fortune told (it's often true: an old place
  nearby), or ride the carousel.
- **Ruins.** Dig in the trenches for finds and sell them to the
  antiquarian. If you're a scholar, you can read the glyphs.
- **Winery.** Pick grapes at harvest, press them, and taste the vintage.
- **Monastery.** Meditate, train at the wooden dummies and drink the
  tea.
- **Apiary.** Take honey from the skeps (mind the bees).
- **Stone circle.** Read the runes for an omen, or leave an offering on
  the altar.
- **Quarry.** Buy dressed stone or commission a bust.
- **Delve.** Its way down is the door to an old place of its own, and
  the guild posts contracts for what you bring up. The memorial lists
  the names of the delvers who never came back.

Many of these give a few hours' boost (Strength, Endurance, Agility or
Charisma), and most of the blessings work once a day.

### Multiplayer

Everything is done on the host, as whoever did it. Each player has their
own wagers, winnings, name in the arena and once-a-day blessings. The
quarter window and the fair's games appear on each player's own screen,
and what's played out (the bouts, races and plays) is seen by everyone
nearby.

### Older worlds

What each town is known for comes from the world's seed, so a world made
before this version gets its specialties too. Its towns are built up to
their edges, so each quarter is raised the first time you visit, on open
ground in the town if there is any. Otherwise it goes just outside the
town, on ground levelled to the town's own, facing the town, with a
gravel lane from its gate along the town's edge to the nearest road out.
It keeps off the roads, off the way travellers come in, and off the
ground beside each road where caravans and trading companies camp. A
small town with no room close in gets its quarter a little further out,
or off a corner. Where each one went is saved with the town.

### Fixes

- A town's builders could get stuck forever in the same moment after a
  long wait or a skip of time. This happened when a repair couldn't take
  hold: a new repair was started and finished over and over in the same
  instant. They now come back to it later instead.

## Round 147: The quarters gone over

Every quarter from Round 146 has been gone over: getting about in it,
how it looks, how it fits in with the rest of the town's life, and how
smoothly it runs.

### Getting about

- **Everything can be reached.** Every seat, stall, stand, altar, board,
  bed and doorway in every quarter can be walked to from its gates, by
  you and by the townsfolk. Each quarter is checked as it's built, using
  the same rules for steps and headroom that people walk by.
  - Where something stood in the way, the plan was fixed rather than the
    wall knocked through. Gates sit in the middle of their side, so they
    line up with the openings cut for them.
  - Halls are deep enough that their doors open onto floor, not casks.
  - The colosseum's corridors step up to the seats.
  - The racecourse's rails have openings into the infield.
  - The market hall's keepers stand at counters you can reach.
  - The delve's halls open away from the barricade.
  - The fort's keep table no longer blocks its door.
- **Gates stay clear.** No sign, lamp or wall is ever set on a gate or
  the tile just inside it. A sign that would land there slides along the
  wall to the next free spot.
- **Work spots move to somewhere reachable.** A work spot that landed on
  a rail or a statue moves to the nearest place that can be reached. If
  nothing can be, a way is cut through hedge or crop; no quarter in any
  test world has needed one.

### How they look

- **Mirrored layouts.** Half of all quarters are laid out the other way
  about, so two arenas or two markets rarely look alike.
- **Ruins.** The old paving is broken in patches and stretches, not a
  pattern.
- **Thermae.** The mosaic is a border round the pool, with plain floor
  beyond, so the pool is what draws the eye.
- **Jade theatre.** A rail runs along the front of the stage. The tea
  tables are staggered, row on row, and lantern trees with peony beds
  line the sides.
- **Bazaar.**
  - An open square where the aisles cross, with trees (stone urns in the
    north and the mountains) at its corners and fewer lamps along the
    main aisle.
  - Now and then a pitch stands empty, with a cart, sacks or a heap of
    baskets in place of a stall.
- **Garden maze.** It's a true maze, carved cell by cell: one way to the
  urn at its far end, and as big as its corner of the garden allows (up
  to 11 by 9).
- **Delve.**
  - Spoil is trodden into the yard round the shaft, and a cart sits on
    rails beside a heap of ore, with a rack of tools by the supplies.
  - On a narrow yard, the guild hall runs right across the back, with
    the relics on stands inside.
- **Winery and apiary.** The press house and the honey house are roomier.
- **Forge.** Less clutter.

### Part of the town's life

- **Sieges.** While the town is besieged, its games, races, plays, fairs
  and auctions are called off. Services and the old rites go on and draw
  twice the crowd, and the garrison still drills.
- **Weather.** Heavy rain or snow puts off races (the going's too
  heavy), star-watching, fair days, launches and promenades. The games
  go on in any weather.
- **Wagers on a called-off day** are given back in full at the
  bookmaker's. The quarter window shows the day as called off, and why.
- **Festival days.** When the town holds a festival, half as many again
  come to its quarters' doings, and the gate takes more.
- **The council.** If you govern a town whose budget runs to feast days
  and whose coffers are full, the council may ask whether to pay for a
  grand day at one of its quarters:

  | Quarter | Grand day |
  | --- | --- |
  | Arena | grand games |
  | Racecourse | a purse for the races |
  | Theatre | a gala night |

  The next of that quarter's doings draws a much bigger crowd, and those
  who come go home happier. It's news about the realm, and the poor and
  the merchants think the better of you. Your steward decides it by your
  feast-day standing order. It isn't offered again for ten days.
- **Talk.** Townsfolk talk about their quarters:
  - What's on today and when, and whether you're going.
  - How the last games, races or play went.
  - What's been called off and why.
  - Those who work there talk about their work: gladiators on fight day,
    delvers before they go down, players before the curtain, jockeys,
    vintners, monks, sellswords and more.

  These lines never come before how someone is feeling.

### Smoother towns

- **Stairs.** Each kind of stair is drawn once and kept, not drawn from
  a dozen pieces every frame. Stairs were the biggest single cost of
  drawing a town with a colosseum or amphitheatre.
- **Finding buildings.** Looking up which building is at a tile (done
  constantly by people walking about) now uses a lookup by tile instead
  of a search through every building.
- **Older worlds.** In a world made before 1.46, finding ground for a
  quarter outside the town now checks the lie of the land every other
  pace and remembers it for all the town's quarters. The pause when you
  first visit such a town is about a third shorter.

### Fixes

- A festival's game could try to open its window on a screen that had
  none (a game run without one, as the tests are) and stop the day's
  festival short. It's only opened where there's a screen to open it on.

### Older worlds

Quarters built to the old design are built again to the new one the
next time you visit each town, on the same ground. In a world made
before 1.46 they are raised again over the old. In a world made in 1.46,
only the parts of the world saved as you left them are put right; the
rest are made fresh from the plan anyway.

## Round 148: How towns grow, gone over

Towns grew far too fast, ran out of room, starved, emptied, and kept the
name of city with a dozen people in it. This round goes over all of that,
and what a grown town looks like.

### A steadier pace

- **Fewer births, and none in a hungry house** or during a famine. In a
  60-day test world, cities now go from 20 to 27, where they used to go
  to 39 and then begin to fall apart.
- **A place has to hold its numbers for nine days** before it becomes a
  town or a city. The town board says how long is left.
- **Places can go down a size.** A town under 14 people for 20 days is a
  village again, and a city under 32 is a town. The board warns of it.
- **Nobody empties a town in a week.** Only about a fifth of a place can
  leave in any ten days, for whatever reason, and the last eight stay.
- **Less hunger.** Children, and anyone who's missed a meal, get a plain
  bowl for whatever coin they have if the pots are full. A hungry town
  sends more hands to its fields. In a famine, a neighbour with coin to
  spare sends a cart of bread.

### Room to build

- **Streets run out past the town's edge.** The builders fell the trees
  and level ground up to two blocks high or low, and keep off water,
  roads and other towns' land.
- **One thing that can't be paid for doesn't hold up the rest.** It waits
  its turn, and the next thing that can be built is.
- **Stone and timber balance out.** Labourers gather whichever is
  scarcer, and a town with stores full of one trades some for the other.

### How grown towns look

- New streets have lamps, and wind where their people's old streets do.
- Lots come in several sizes, some set back with a front yard.
- About half of new houses have two storeys, and a new tavern in a town
  or a city has rooms to let upstairs.
- An enlarged two-storey house keeps its upper floor. Ones squashed by
  being enlarged in an older version are put right by the builders.
- The hall's name keeps up with the town: no more "Village Hall" in a
  city.

### Quarters grow too

- **A quarter is rebuilt grander when its town goes up a size** (a
  fighting pit to an amphitheatre, an amphitheatre to a colosseum). It's
  on the same ground, and shut while the builders are at it.
- **Towns with too few build a new one,** inside if there's room or out
  past the edge with a lane to it. Some villages do too, and any village
  founded in your own time can.
- It costs from 240 coins in a village to 1300 in a city, with timber and
  stone. If you govern the town, it's put to you in council.

### Also

- What a town has laid out is remembered rather than worked out afresh,
  so skipping time is much quicker.
- Paths to a town's first lots are kept in the save.
- An academy rivalry no longer stops with an error.

## Round 149: Loose ends

- **Taverns catch up with their towns.** A tavern built while its town was
  a village gets a floor of rooms to let once the town has grown and has
  160 coins to spare, with timber and stone. It keeps its name and sign.
- **Streets join up.** Bits of street or bridge left running nowhere are
  joined to the rest by a short path, where there's open ground for one.
- **A bed for every pirate.** Where three share a shack with two beds in a
  haven, the third has a hammock.
- **People keep their places of work.** When a house was enlarged, some
  townsfolk in the same town ended up working at the wrong spot.

## Round 150: Who comes after

- **Rulers live longer, and their end is seen coming.** Old age takes a
  ruler over some days, with the whole realm watching. If nobody disputes
  who's next, it goes as it always did.
- **Otherwise it's fought over.** The heir, and one or two others (a captain
  of the watch, another child, a noble, a merchant, another town's mayor),
  each go about it their own way: visits, promises, purses, rumours,
  threats, a marriage, foreign coin, poison. The towns, the watch, the
  temple, the court and the merchants each lean for reasons they'll tell
  you. Two or three days after the death they gather at the capital.
- **It can end many ways.** The heir, or someone better liked; a bargain; a
  wedding; the hall taken by night, or the watch refusing; a council in
  place of a throne; or a rising, with a real war and one realm or two at
  the end of it. Promises are kept or broken, and broken ones remembered.
- **You can lean on any of it.** Speak up for someone to those who speak for
  the towns, carry a claimant's letter (or show it to a rival), nurse the
  old ruler or ask whom they'd name, find out secrets and use them, talk a
  guard out of drawing a blade, declare for a town you govern, or speak
  before the gathering. If you do nothing, it still plays out.
- **GREAT EVENTS, in the quest log (O).** Who wants it, who stands with them
  as far as you've been told, what it turns on, what you could do, and how
  it came to this. Under it, the world's great events, each with why it
  happened and what came of it.
- **Wars remember how they began.** Ask about a war, and people can tell you
  what led to it. A claimant sheltered over the border can start one.

## Round 151: Plots and risings

- **Rulers have enemies.** Someone passed over for the throne, or whose kin
  was hanged, or who only thinks they'd do it better, may begin to plot.
  They ask people one by one, those they're close to and those with a grudge.
  Everyone they ask and don't win knows something, and tells a partner, or
  the captain of the watch, or nobody.
- **Everyone who knows, knows one name, and it isn't always the right one.**
  Look for someone with something on their mind. Get the same name twice
  before you take it to the captain: if it's wrong, the wrong person may hang.
- **What you do about it is up to you.** Warn the ruler or the watch, send a
  witness, hide one, or hush one; join the plot, sell your silence, or talk
  the plotters out of it one at a time. Some captains are in it themselves.
- **It can end many ways.** A sickness nobody questions; found out in time, or
  too late; one of them loses their nerve; the hall taken by night; an
  innocent hanged; or called off, and nobody ever knows (nor does your quest
  log, unless you were in it). An empty throne is then fought over, and
  whoever emptied it may be among those who want it.
- **Towns rise.** Hunger, tribute, a broken promise or a war can bring
  someone to their feet: a farmer, a week ago. The farms, the workshops, the
  merchants, the temple, the old folk and the watch take sides. Demands go to
  the ruler, and three days later the town comes to the square.
- **And that can go many ways too.** The ruler gives way; people go home; the
  leader's bought (and it may come out); the watch clears the square, or
  won't; a free town, or one sworn to whoever paid for the torches; and
  whoever led it may turn out no better. In a capital, the throne itself can
  fall. Bring bread, carry the demands, speak on the square, or talk to the
  guards.
- **Towns no longer leave a realm quietly.** One that's big enough has to rise
  for it first, so it happens far less often, and you'll hear it coming: there
  are always at least two days' warning.
- Realms a player rules and towns a player governs aren't touched by either.

## Round 152: Wars with a reason to end

- **A ruler has to ask first.** Someone who wants a war puts it to their
  council: the captain, the merchants, the temple, and the town nearest the
  other side. It takes three days, and if you're in either realm, or live in
  one, you hear which day it's settled, and if it's your home they want.
- **The council can say no.** So can the other side's purse: amends, carried in
  time, may stop it. Some rulers go anyway, and are remembered for it.
- **Every war is for something.** A town, tribute, someone sheltered over the
  border, or a price paid for a wrong. It can be over once they have it. And a
  realm in trouble at home (an empty throne, a town risen) may tempt a neighbour.
- **Neighbours choose.** Both rulers send envoys, promise shares of the spoils,
  or warn them off. The more a conqueror takes, the more of them come in on the
  other side, with real armies. Shares that aren't paid are remembered.
- **It ends round a table, or before one.** Councils count the dead, the coin
  and the weeks. When one has had enough its ruler asks for talks, and nobody
  marches till they've sat down. They may get what they came for, be stopped by
  the neighbours, go home with nothing, or make peace with a wedding (two real
  people move and marry). Or the soldiers put down their spears first.
- **You can lean on any of it.** Speak to anyone on either council, to either
  ruler, or to a neighbour's; carry the amends or the call for help; bring the
  soldiers bread, or talk them out of going; be the one who mentions a wedding.
  If you rule, your side's decisions stay yours: amends, joining in, and peace
  are put to you. Only one realm at a time is made to serve another.
- **GREAT EVENTS (O) has a page for each war:** what it's for, how it goes, who
  on each council you've heard from, who might come in, and what you could do.

## Round 153: New faiths, and outlaws with a name

- **A town can quarrel over its faith.** Someone devout stands up by the well
  and says that a rule is the priests' and not the god's, that the temple's
  silver would buy bread, that anyone may speak to the god, or that it's all
  gone soft. The priest says otherwise. For some days they each work on the
  farms, the workshops, the old folk and the next towns, and then it's settled
  at noon, before the ruler (or the mayor, in a free town).
- **It can end nine ways and more.** Nobody comes; it's taken back; the temple
  bends a little; both are let be; the town goes over to it, or the whole realm
  and its throne; the town breaks away over it, and its old ruler may call for
  a holy war; the preacher leaves with their followers and founds a town; or is
  driven out; or is hanged.
- **A new faith is a real one.** It has its own name, rules and clergy, towns
  keep it, and it spreads along the roads like the old ones.
- **An outlaw can have a name, and friends.** Someone in the hills gives to
  doorsteps, robs the tribute carts, or takes a toll. Whoever answers for the law
  puts a price on them, sends out the watch, or offers a pardon, and then asks
  for soldiers. The band has a say too, and may sell its own chief.
- **Eight ways that can end.** Sold, hanged, scattered, killed in the hills;
  pardoned, and in the watch with a bed of their own; hidden by the towns, which
  they then leave alone; feared, and paid; or sitting on the throne of the town
  that opened its gate to them.
- **You can lean on either.** Ask both sides to bend. Carry the preacher's
  letter, or show it to the priest. Find out who made the well run red. Ask who
  takes the outlaws their bread; send word, coins, or a warning up the hill;
  plead for a pardon; or say where they sleep. If you rule, both sides ask for
  your word. GREAT EVENTS (O) has a page for each.
- **They run into the other great stories.** People driven out for speaking up
  may come back as outlaws. Outlaws a town has hidden come down to help when it
  rises. A war takes the soldiers away, and changes who people pray with.
- **What happens is remembered.** Families don't forget who hanged one of
  theirs, and may be the next to stand up. Songs are made (ask an innkeeper, or
  anyone old, what they're singing), and someone nearby may write the book of it.
- **Fixed:** temples now back wars over faith at the council. They never had.

## Round 154: What anyone may do, and leading through a story

- **The same things are open to everyone.** Townsfolk bribe the watch, hide each
  other, spy, propose, and refuse orders, out of who they are and what's
  happened to them. You can do any of it too, and most of it on any ordinary day.
- **A purse.** Hold one out to a guard who stops you, to whoever holds the keys
  to your cell, to a witness, or to a clerk with a book. Kind and careful people
  take it less often. Someone may see, and then it's a crime of its own.
- **A place to hide.** Wanted? Ask someone who likes you. Stay in their house
  until the search goes cold. They may ask the same of you, if you've a house.
  The watch does search, and hiding someone is a crime too.
- **A pair of eyes.** Pay or talk someone into watching a neighbour for you. They
  come back with secrets, and sometimes with a plot. You can use what you know.
- **Walking out, and marrying.** Court someone who's free, propose, and have a
  priest marry you. A ruler may be offered a match by another realm.
- **Orders, and no.** The hall may give you an order, and you may give them where
  you govern. Anyone can refuse. Refusals catch on, and a town whose watch won't
  obey is closer to rising.
- **IN HAND**, a new page in the quest log (O), lists what's between you and others.
- **If you lead, the stories come to you.** Governors, rulers and pirate chiefs
  are asked, with real answers, when a town rises, a plot is found, a faith
  splits a town, outlaws make a name, or a war is weighed. Saying nothing counts
  as an answer. You can lose your hall or your throne, and you can stand for an
  empty throne yourself.
- **Stories come of one another.** About half now have a cause you can follow
  back. There's room for one or two great stories at a time, not a crowd of them.
- **People decide things.** Whoever changes sides at the end can change the
  ending. In a rising, the watch goes by what the watch thinks (nearly all of it
  used to go over to the crowd), and how many stand on the square matters more.
- **Neighbours take jobs off the board**, so not every one waits for you.
- For measuring: `node tools/stories.mjs [days] [seeds]` runs worlds with nobody
  playing; `node tools/flip.mjs [first seed] [seeds]` tells each great story twice,
  with one mind changed.

## Round 155: Long reigns, and reasons

- **Rulers last.** A reign is 150 to 280 days, unless somebody cuts it short. When
  one ends, the next in line often just sits down. It's only a fight if someone has
  a reason to make it one (a grudge, a wrong, a dream of it) and the nerve, or if
  it's your own realm. In 60 days, two to four thrones are fought over (it was
  seven to twelve).
- **People have reasons.** Everyone in a story has a motive, taken from their own
  life: who hurt them, whom they buried, who's ill at home, what they've set their
  heart on, and only then what they're like. The same grief sends one person after
  a throne and another to someone's door. It changes what they do: someone with a
  grudge spreads talk and threatens, someone who's grieving calls people to the
  square, someone who's kind offers a pardon.
- **Ask them.** "Why does it matter so much to you?" They won't say, if they can't
  stand you.
- **Sides are taken by who's who.** Family and friends stand together, unless
  they've fallen out. Nobody poisons a brother, or plots against someone they love.
  Guards think of who they know before they draw. Someone who learns that a friend
  is in a plot begs them to stop, sooner than tell. Claimants give way to people
  they're fond of. It's weighed again every day, so a falling-out changes things.
- **Quarrels are between people who really don't get on**, and over what really
  happened. Their own people step in: to calm them down, or to make it worse.
- **Friends take each other's jobs** off the board first, and enemies never do.
- **And you're somebody to them.** You hear when a friend, an enemy or the one you
  married is in a story. Friends ask you first. Help someone, and those who love
  them think better of you, and those who don't, less. Ask a speaker's sister to
  have a word with them, and she may. If you claim a throne, the one you married
  stands with you.
- **The quest log (O) is made over**: four pages (TO DO, STORIES, GREAT EVENTS,
  YOU), lists under plain headings with the most pressing first, and every quest
  told in the same order: what to do, what you get, who it's for and why. Great
  events have leaves (NOW, WHO DECIDES, WHAT TO DO, SO FAR), and show each
  claimant's motive, and who they are to each other and to you.

## Round 156: What came before

- **Old stories are reasons for new ones.** When a story ends, everyone in it keeps
  something from it: they were ruined, shown up, jilted, wronged, helped out of a
  hole, or ashamed of what they did. That becomes a motive in whatever they're in
  next. Someone who lost the vote may pick a quarrel with whoever won it. Someone who
  was made a fool of in love may go to the dice table. Close family carry it too, more
  lightly. It fades by half in three months.
- **It matters who did it, and who helped.** They hold it against the one who did it.
  If you were the one who helped, they remember that it was you.
- **The great stories mark whole towns.** People who saw the square cleared, or came
  home from a lost war, have that as a reason afterwards. Whoever has been through the
  most is likelier to be the one who starts the next rising.
- **You can follow it back.** The quest log (O) says "It goes back to the Vane Debt,
  day 12" under someone's reason, and so will they, if you ask them why.
- **People act on it.** Each day, someone with a thing on their mind may do something
  about it: settle a score, start a feud, stand for the hall, open a shop, go courting,
  borrow, gamble or steal.
- **Three stories that come out of other stories.**
  - *A reckoning*: someone means to get even. Talk them down, get the other one to say
    sorry, warn them, or tell them how to do it.
  - *An old debt*: someone repays whoever helped them, or tries to make amends for what
    they did. It may be you they're looking for. Take it, refuse it, or have them pass it on.
  - *A book*: somebody is writing it all down, and somebody in it would sooner they
    didn't. It's really published, with the names in or changed, unless it ends up on the fire.
- **Eight stories out of the town's own work**, each of which changes the thing it's about:
  - *An invention* brings the town closer to what it's studying, or takes the roof off.
  - *A masterpiece*: a fine sword to buy, hang in the hall, or give to the watch.
  - *Blight* cuts what the farms grow until it's cured, burnt out or passes. Frightened
    people look for someone to blame.
  - *A bad law*: sign the petition or speak to the mayor. If you govern the town, you decide.
  - *A price war*: two shops a quarter cheaper until one gives in. Settle it, back one,
    or talk them into fixing their prices, and the town pays.
  - *Bones under a building site*: bury them, build over them, or find out whose they
    were, which can start a feud sixty years late.
  - *A horse nobody can ride* bolts from the stable, and the town is a horse short until
    it's found.
  - *Someone who never came back* from a dungeon left a letter there, with their body,
    and somebody at home is waiting for it.
- Neighbours and adventurers see to some of these if you don't: fetching, finding the
  horse, going down for the letter.
- Fixed: breaking down a front door no longer shakes the screen, and no shake can be
  left going when the game's paused or something else goes wrong mid-turn.
- Fixed: a business's story was sometimes called "Ada's A pie stall".

## Round 157: Plainer words

- **The writing has been gone over for stock phrases.** Everything people say, the
  stories, the quest text, the inscriptions and journals in the old places, the books,
  town history and the messages on screen were searched for them, the townsfolk's talk was
  read in full, and a little under a thousand lines were rewritten.
- **What went.** Words said twice for effect ("Fine. FINE."), one-word afterthoughts
  ("Mostly."), wise sayings to end on ("Some things don't mend"), hills and stones that
  remember things, dark hints with nothing behind them ("Something is coming"), and
  "not this, but that".
- **What came in instead.** Ordinary particulars: a borrowed bucket, a goat on the
  roof, a row about a drain. People have their own small troubles to talk about.
- **Nothing else has changed.** The world, its names, its stories and how they play out
  are the same, and riddles still have the same answers. A book you already own is put
  together from its parts when it's opened, so some of its sentences may read differently.
- `tests/round157.test.mjs` counts the worst habits, so they don't come back.

## Round 158: Drawn again

- **The creatures are being drawn again**, a batch at a time, starting with the oldest
  pictures. Same sizes, same dark outline, same light from the upper left; seen flat
  from the side as before. New shapes: shoulders and haunches, antlers, tusks, fleece.
- **They move more.** Each breathes as it stands, walks in four steps, lunges as it
  strikes and flinches when it's hit, where most had two frames in all.
- **Drawn so far:** the beasts of the fields and woods, the slime, the ghoul and the
  will-o'-the-wisp; the beasts and birds of the far lands;
  the dungeons' vermin, hounds, spiders and mimics, and the Kavorent's drones and golems;
  the islands' crabs, toads, slugs, moths and wraiths;
  all eighty of the old places' own (barrows, mines, crypts, holdouts and the rest);
  horses, flat from the side, front and back, with their saddles and cloths;
  people, and all they wear (below);
  a town's furniture and fittings: chests, barrels, tables, chairs, ovens, wells, signs, statues;
  beds and trades' benches, and dungeons' coffins, braziers, urns, bones and blight;
  the islands' lamps and stones, ships' guns, the havens' plunder, and the quarters' statues, benches and casks;
  and the masters (below).
- **The masters are new**, a hundred and more of them: beasts, birds, crabs and moths,
  wyrms and dragons, golems and giants, the kings, queens, knights and witches, and the
  strange ones (krakens, the clam, the bell, the hearts, the Kavorent's engines). Each is
  modelled in space on a skeleton and seen dead level, from its side, near twice as tall
  as it was and with far more to it. A sword's drawn back over the shoulder, swung and
  carried through; feet stay where they're put; tails, capes, hair and chains hang and
  swing by their own weight; no two arms of a kraken curl together.
- **How they are still shows.** The clam lies shut till it's prised open, the
  Tide-Mother draws into her shell as she spins, the Crucible goes red, then white, and
  frosts over when it's spent, the Slag Titan's lodestone wakes, the Ash Reaver reddens
  as it goes berserk, and the Hollow Oak's leaves turn with the year.
- **The old places' creatures are made as the masters are**, at their own size: hounds with
  a spine and haunches, a crab that lifts its claw before it snaps, a worm that rears up
  over itself, a bruiser behind a barn door. Each winds up before its blow, so you can see
  one coming. The leaden sentinel turns gold when it's gilded, and what sleeps lies down
  to do it (the hermit draws in under its lump, the jelly sinks).
- **People are new**, you among them, and near a head taller. Everyone's put together from
  some ninety pieces modelled on one skeleton: bodies, sleeves and skirts, armour, capes,
  thirty hats, fourteen heads of hair, beards. A coat's tails swing with the stride, a
  hood goes up round the face, a cape hangs from the shoulders, a shield's strapped to the
  arm, and what's held is in the hand wherever that step has it. Children are their own
  build, not a shorter grown-up. Gear art made in the Workshop for the smaller figure is
  stretched to fit; new gear art is 28×44, a new Person (NPC) 28×42.
- **And drawn as small people should be.** Heads are bigger and faces plain to read, with
  level eyes and a nose in profile. Cloth is lit in whole patches of three tones, one dark
  line parts an arm from the body, shirts hang over trousers, robes have an even hem and a
  shorter step, and hoods, helmets and breastplates have shapes of their own.
- **The kings, queens, knights and witches were made again** on better bodies: turned a
  little toward you, knees bent and weight set, with folds, ribs of mail, faces and beards.
- **How they're made.** `art/` holds the drawings: each creature a few parts (a head, a
  body, a tail, legs) as maps of letters, and how they're placed in each frame. `node
  tools/art.mjs` poses them, has [ArtSystem](https://github.com/wampus1/ArtSystem) light
  them, and writes the rows the game reads into `src/render/art/`. The game itself needs
  neither. A master (`masters`, `birds`, `shells`, `wyrms`, `giants`, `courts`, `shores`,
  `isles`, `oddities`), or one of the old places' creatures (`smallfolk`, `smallbeasts`),
  is joints and flesh in ArtSystem's `sculpt`, a few strong poses,
  and rules for the rest (`art/rig/`: `quad` four legs, `biped` two, `wardrobe` what
  people wear and carry, `wings`, `figure` anything else). ArtSystem does all the
  drawing; the tool poses it, crops it and packs some fifty frames small
  (`src/render/pixcode.js`), which the game unpacks as they're wanted. Drawing a sheet
  of them takes some minutes: `ONLY=name QUICK="idle:0;strike:1,3" PREVIEW=dir` looks
  at a few frames of one, and `ART_CACHE=dir` keeps what hasn't changed. People's pieces
  are in `art/rig/people.mjs`, drawn by `node tools/people.mjs`, each with how near every
  pixel is, so the game can lay any over any (`src/render/people.js`), and then puts the
  whole right: patches joined, seams darkened, no tone left a speck. They want ArtSystem
  0.23 or later, which draws anyone whose head's under thirteen pixels in its own way.

## Round 159: Skirts, and faces

Skirts work, there's far more to wear and more ways to wear your hair, and
when you talk to someone you see them close to.

**Skirts and the rest.** `look.bottom` is what's worn below: trousers (null),
`skirt`, `longskirt`, `kilt`, `shorts` or `baggy`. They're drawn for every way
of standing, walking and sitting (pieces in `art/rig/people.mjs`, put together
in `src/render/people.js`: `wornBy` settles what shows). A robe, a gown or
trousers of leather or iron cover them.

**To wear.** Twenty new things to put on, sewn by hand, at a workbench or at a
tailor's bench, and sold by tailors: skirts, kilts, short and baggy trousers,
a linen dress, a ball gown, a poncho, a shawl, a jerkin, a doublet, a kaftan,
a tailcoat, and seven hats. Skirts, kilts and dresses take dye. An outfit put
on (`WORN_OUTFITS`) goes over whatever you made yourself in.

**To look like.** On the character screen: 17 new ways to wear your hair, five
beards, 13 outfits, ten hats, patterns, marks and details, and your face
itself (its shape, eyes, brows, nose and mouth), shown close to as you choose.

**Townsfolk.** `newerHair` and `newerDress` (`src/entities/npcgen.js`) dress
them by trade, age and people. It's all settled from what they already look
like, so no town's dice change. In an older world, those already about get
new clothes and keep their hair and faces.

**Portraits** (`src/render/portrait/`). Whoever you talk to is drawn front on,
head and shoulders, beside what they say. Everything they've on shows. A face
is made of a jaw, nose, eyes, brows and lips of its own (`face.js`), settled
from who they are, so it stays theirs. It has eighteen expressions, and
`show.js` picks one sentence by sentence: how the line's marked, then its
words, then what they feel, what hurts, what they think of you and how their
days have been. Their mouth moves as the words come, they blink, and behind
them is the light of the room or the hour. Portraits are drawn once and kept.

| File | What's in it |
| --- | --- |
| `board.js` | shapes, light and tone: the drawing surface |
| `face.js` | features and expressions |
| `hair.js` | hair, beards and moustaches |
| `wear.js` | clothes, armour and hats |
| `index.js` | one portrait, all of it (`drawPortrait`) |
| `show.js` | kept pictures, and which face goes with what's said |

(The four drawing files among those went in Round 160: see below.)

Mods can use the new looks for their gear, and hide the new rows of the
character screen by name (`jaw`, `eyeShape`, `brows`, `nose`, `lips`, `bottom`).

## Round 160: Drawn by hand, nearly

Everyone's drawn again with ArtSystem's portrait maker and its rules for
small folk.

**Portraits** are 48 pixels square, shown at twice their size in the talk
window and on the character screen. The head's a sculpted one, turned a
little toward the words, with a coloured outline and a few flat tones to each
stuff. `person.js` says who someone is in the engine's own words, a line to a
form (every hairstyle, beard, hat, outfit, mark and mutation there is), and
the engine casts it. Eighteen expressions move the whole face: brows, lids,
cheeks, jaw and lips, with a flush, tears or sweat where they belong.

**On their own thread.** A portrait takes about a third of a second, so
`worker.js` makes them apart from the game and `show.js` keeps the last 240.
A blink or an open mouth is cast again only where it moves. The face of
whoever's next to you is made before you speak to them, and the one the rest
of a line will want before the words get there. Until one's ready the face
before it stays. Where there are no threads they're made in place.

**On the map.** What's laid together is now toned as patches rather than lit
as forms (`folktone.js`): a lit side and a shaded one, folds under the belt, a
band of light on the hair, shade under whatever overhangs, a dark line where
two things of a colour meet. Map and portrait mix their colours the same way
(`tones.js`). All 141 pieces were drawn again with ArtSystem 0.35, and the bob
and the shaggy cut hang shorter.

| File | What's in it |
| --- | --- |
| `src/render/tones.js` | a stuff's six tones, dark to light |
| `src/render/folktone.js` | how the small figures are toned |
| `portrait/person.js` | a look and a feeling, as forms to sculpt |
| `portrait/features.js` | whose face is which |
| `portrait/paint.js` | the cast, coloured and outlined |
| `portrait/cast.js` | one frame, or what moves of one |
| `portrait/worker.js`, `show.js` | made apart, kept, and which face when |
| `portrait/artsystem/` | ArtSystem's portrait engine, made quicker |

## Round 161: Straw, wool and mail

Portraits again, with what ArtSystem 0.37 learned about small ones.

**Shading.** Every form gets its own light plane, middle and shade, by how
much of each it should have and not by a fixed measure (`artsystem/small.js`),
so a hat turned from the light isn't half black. Brims, hoods and fringes throw a
shadow on what's under them, collars have an edge that catches the light, and
shoulders and hoods fall in folds. Eyes are set to the pixel, level with each
other. A cheek's shading depends on the whole face, so when someone blinks or
speaks, what isn't moving is kept from the resting picture (`cast.js`).

**What things are made of.** A colour can be followed by a surface (`#6a4a2a:straw`):
straw, knit, rough (felt, wool), fur, leather, weave, quilt or scales (mail).
`HAT_STUFF`, `STUFF` and `ARMOUR_STUFF` in `person.js` say which things have which.
The helmet is a dome with a riveted band over a mail hood, and there's mail under plate.

**Somebody's face.** People are turned to either side, young, grown or worn, with
some colour in the cheeks, and their faces rest in six ways when nothing's the matter.
Plain clothes are worn four ways, most with something under them. All of it is
settled by who they are, so nobody's changes from day to day. Faces fill more of the frame.

## Round 162: No big pixels

People on the map are shaded by ArtSystem 0.37's newer rules for small folk
(`folktone.js`). Light and shade used to be cut off by columns and bands, which left
squares of tone two or more pixels wide, and those look like bigger pixels
beside an outline of one. Now they follow the outline and taper to a pixel, folds and
locks are single lines of no two lengths, hats and plates are lit along the
rim, and one line parts a sleeve from the coat it's of. Any square that's left loses a corner
(`unblock`). Of sixty figures' pixels, those in such squares went from 3.5% to 0.2%; a
sheet takes half a millisecond longer.

## Round 163: What they've on

The things people wear in their portraits were smooth lumps of a colour: a
tricorn was a cap, a laurel a row of beads. Each is made again from pictures of
the real one (photographs from Open Images, Wesnoth's painted portraits) and of
how others have drawn it in pixels (the Liberated Pixel Cup's hats and pirates),
and is now an outline and two or three plain pieces (`HATS`, `FACE` and `WEAR` in
`portrait/person.js`): the tricorn's brim is cocked up on three sides, the
turban's wound, the sallet has its peak and comb, the crested helmet its fan of
horsehair.

What no solid can say at this size is drawn on afterwards, pixel by pixel
(`portrait/strokes.js`): seams, rivets, the frame and glint of a pair of glasses,
a patch's strap, the writing on a charm. A stroke's said in the same measure as
the forms, so it turns with the head, keeps to the letters it's given (`only`),
and takes its tone from what it's drawn on. Glasses, goggles and patches are
rows of pixels set from the eyes out, wider for the near one.

When art's to be made: look up the real thing, then how it's drawn in pixels,
then make it, and look at it on two different people.

## Round 164: Tessera in three dimensions

`http://localhost:8080/town3d/` is now the game itself, seen from where you
stand: the same world, seed, people and rules, and a life of its own to save.
How it works is under "The 3D world" below. In the game proper:

- The gardens of an imperial city with an odd width gave out places to stroll
  that were half on one tile and half on the next, and whoever was first seen
  standing on one stopped the game when they tried to walk off. They're whole
  tiles now (`world/empire.js`), and so is wherever `findFreeSpot` finds.

`tests/round164.test.mjs`.

## Round 165: Show, don't tell

Things you can see for yourself aren't written out any more.

- **A blow on you** (`Game.wound`, `render/wound.js`): a mark across the edge of
  the screen on the side it came from, in the shape of what struck you: one cut
  for an edge, three for claws and teeth, a bruise for a fist or a club. It has
  its own sound, deeper for a heavy one, and you're rocked back from it.
- **Signs** (`ui/signs.js`): what you've picked up drops into your belt with its
  count. A thing that can't be done shakes its head at you: a small picture of
  why (a moon, a lock, an arrow, a pack) and a knock. Eating shows a heart; no
  breath left, and your stamina flashes. `RULES` there says which notices become
  what. News, names, what people say, and reasons that need words are still words.
- **In a fight**, "blocked", "PARRY!", "stunned!" and the like are pictures.
- The game still sends each notice as text, so another player's screen makes its
  own signs of them, and tests can still read them.

In three dimensions, what's in your hands is drawn flat, for the angle it's held
at (`town3d/world/flat.js`), and laid between the back of the hand and the
fingertips, so nothing comes through a thumb. Weapons are sized by the fist that
holds them.

`tests/round165.test.mjs`.

## Round 166: Solid ground

The world in three dimensions, gone over for what didn't fit.

- **The ground** (`grid.js`): what's grown slopes; where somebody's been at work
  it's square (`square`): round a block set down or dug out by itself, along a
  wall, and under whatever's been stood there. A dirt block used to sink to a bump.
- **Stairs**: a stairwell is open over its first step too (`open`), so you no
  longer meet the floor above with your head.
- **Beds** (`bedAt`) lie with the head to a wall and the foot out over half the
  next tile; one with no room is a short one. People sleep in them, not on them.
- **Roofs** close up round a chimney, and a missing shingle's boarded over.
- **Signs** show the trade on them, hang from the wall where there's some above
  the door, and are nailed beside it under a low eave.
- What's been set down (`placed_item`) can be seen where it lies.
- **Escape** puts away what's open. The pointer's let go while something's open
  and your hand follows it; the menu comes only from Escape with nothing open.
- **Hands** end at the wrist, and what's in your pack, a chest or a shop is the
  game's own picture of it, full in the light.

`tests/round166.test.mjs`.

## The 3D world

`town3d/world/` is Tessera in the first person. It isn't a copy: `main.js`
starts the game's own `Game` with another renderer, another `ui` and another
`input`, so towns, minds, stories, dungeons and prices are the ones you know.
Start the server (`npm start`) and open `http://localhost:8080/town3d/`.

- **The land** (`land.js`, `mesh.js`, `grid.js`): blocks are made into shapes a
  chunk at a time, around you: ground that slopes, walls, pitched roofs from a
  house's own plan (flat ones with a parapet), stairs, water, and a vault that
  rises to the middle of a hall below ground. A tile is 1.3 m, a layer 1.2 m.
  What a block looks like when it's a thing and not a wall is in `fits.js`.
- **Digging and building** (`deeds.js`): a block cracks where it's struck and
  comes away in bits; what you hold is seen where it would go before it's down.
- **Hands** (`grip.js`, `flat.js`): flat drawings, to the wrist, holding what you hold, itself
  drawn flat for each angle. They dig, swing, cast, eat, guard, and reach for what
  you use. The hands are drawn by `node town3d/art/hands.mjs`.
- **What's in things is seen in them** (`spread.js`): a chest opens and its
  goods lie in it, to be lifted out and put in by hand (and people take from
  them too). Your pack is a cloth unrolled at your feet, trade is what's on the
  counter between you, crafting is what could be made laid out in a row.
- **Talk** (`talk.js`): people turn to you and what's said stands by them, with
  what you can answer. Longer things (journal, map, cooking, the affairs of a
  town) are a page you hold up (also `talk.js`): the game's own page, pressed with
  a finger.
- **People and creatures** (`folks.js`, `beasts.js`): people are put together
  from their own looks, clothes and gear (a child has a cut of clothes and a face
  of its own); every creature and every master has a
  sculpt, turned to face whoever it's after.
- **Dangers** (`perils.js`): the ground a great blow will fall on fills as it
  comes; fire, acid, webs and spores lie where they lie; beams, orbs, spikes and
  falling rock are where the game says.
- **Models** are ArtSystem sculpts: `ARTSYSTEM=/path/to/ArtSystem node
  town3d/art/make.mjs giants` makes a sheet again (`LOOK=dir` for pictures of
  them), or one: `odd:mimic`.
- `?seed=`, `?town=city`, `?at=x,z` and `?time=minutes` begin somewhere else;
  `?rows=180` makes the pixels bigger, `?rows=360` finer.

The first prototype, one town with nobody's mind behind it, is still at
`/town3d/karspire.html` (`town3d/src/`, `art/layout.mjs`, `town.json`).

## Command console

Press **`** (or **/**) to open the command console. Type a command and press
Enter; Tab completes a command name and the arrow keys go back through what
you've typed. These are for exploring and testing, and they change your game.

| Command | What it does |
| --- | --- |
| `help [command]` | lists the commands, or explains one (and any the world's mods add) |
| `debugger` | the story and mod debugger (F4): stories as trees of nodes, mods' graphs and scripts, the director, and a log of what fired and why |
| `tp <town>` / `tp <x> <z>` / `tp home` | teleports you to a town (by name, or the start of one), a spot in the world, or your spawn |
| `teleport [on\|off]` | while on, click anywhere you've seen on the world map (M) to go there |
| `reveal [off]` | shows the whole world map |
| `towns`, `where` | every place, nearest first; where you are |
| `office [town] \| sit \| crisis <kind> \| leave` | take office in a town at once; hold the council's sitting now; bring on a crisis (raid, famine, fever, unrest, scandal); step down |
| `crown [realm] [form] \| sit \| crisis \| leave` | take a realm's throne at once (as a monarchy, republic, elder, theocracy or league); hold the crown's sitting now; bring on a pretender; abdicate |
| `wedding [now] [town]` | two single grown-ups get engaged; the wedding is in two days, or within a few hours with `now` |
| `feast [now] [town]`, `fete [now] [town]` | a feast day, or a celebration of the town |
| `street [town]` | the builders lay out a new street with lots |
| `finish [town]` | everything under construction there is finished at once |
| `time <hh:mm>` / `time +<hours>` | waits until then (any key stops it) |
| `weather <kind> [hours]` / `weather off` | calls down clear, rain, snow, fog, or a storm (thunder, hail, blizzard, sandstorm, gale) for two hours or as many as you say; `off` lets it be |
| `give <item> [count]`, `coins <n>`, `heal` | items, money, health |
| `god [on\|off]` | nothing can hurt you (the console no longer does this by itself) |
| `skip <days>` (or `ff`) | fast-forwards that many days (1–120), the whole world living them |
| `war list`, `war <realm> on <realm>`, `war peace [realm]` | lists the realms, starts a war between two, or makes peace |
| `battle [size]` | a battle now outside the town you're in, against its enemy (war declared on its nearest neighbour if it's at peace); `size` sets how many a side are on the field |
| `siege [storm] [town]` | the town you're in (or named) besieged by its enemy; `storm` starts the assault at once |
| `learn <step> [realm]`, `learn all [realm]`, `learn list` | a realm (yours, the one you're in, or one named at the end) learns a step of the tree at once, with whatever it needs first ("learn portals", "learn trade ships"); `all` learns everything it can (one side of each choice); `list` names the steps |
| `erupt [days]` (or `volcano`) | the mountain on Kharos erupts now; with `days`, how long till it next does |
| `ship <sloop\|brigantine\|galleon\|frigate> [aboard]`, `ship foe <type>`, `ship list` | launches a ship of your own on the nearest open water, with a crew and shot (and puts you aboard with `aboard`); `foe` sends a warship against you; `list` names the ships about |
| `mod list`, `mod give/spawn/place/story/effect/dungeon <name>`, `mod event <name>` | what the world's mods add, and any of it put here: an item, a creature, a structure (built south of you), a story begun, an effect played, a dungeon gone down into, an event sent |

Map teleporting and the revealed map are kept with your save.

## Code layout

```
src/
  config.js            grid, screen and world constants
  main.js              bootstrap, main loop, title/save/load/new-game hooks
  util/                seeded RNG + hashing, simplex noise, binary heap
  world/               blocks, items, quality (stars and modifiers on
                       gear), recipes, biomes, names,
                       worldgen (world map), terrain (per-column sampling),
                       regiongen (tiles), trees, settlement (layouts,
                       buildings, interiors, walls), weather, loot,
                       geography (the Dagoni Islands, the storm round
                       them, the continents and far isles), sites (old
                       places on the map: barrows, mines,
                       crypts, holdouts, Kavorent spires), dungeongen
                       (floors from room kits: shaped rooms, routed
                       passages, sealed rooms, dressing), isledeep (each
                       island's old places: their kinds, stone, dwellers
                       and masters), ancient (the four ancient places on
                       the great continents: where, what, their gates),
                       voyage (the ship in the
                       castaway's opening), dungeonnames (old places'
                       names, four words at most), region/world storage
  entities/            player, npc (AI), npcgen (jobs, personality, hobbies,
                       schedules, families), acts (what people look like
                       doing things: dice, meals, drinks, cooking), warrior
                       (raiders, soldiers and riders on the ground),
                       creature, monsters (what lives below ground, its
                       ways of fighting, hazards and lingering ground),
                       bosses (the masters of the old places), footprint
                       (the great masters filling three paces across),
                       tempo (a master's phases, its breath between
                       attacks, never standing about, never long without
                       an attack), fields (the Overseer turning off walls
                       of force in its way), islemobs (the far islands'
                       night monsters), bosskit (what the island masters
                       do to their halls, all put back when they fall),
                       bosses_kharos, bosses_myrrow, bosses_grove (the
                       islands' own masters), bosses_spire (the Crucible
                       and the Condenser, in the far islands' spires),
                       evolved (the evolved masters' phases, rising,
                       grabbing and throwing, bouncers and rifts),
                       evolved_alchemist, evolved_rift, evolved_hero,
                       evolved_worm (the four of them), ancientmobs
                       (the ancient places' own creatures),
                       item drops, A* pathing
  render/              font (bitmap ASCII), textures + sprites (procedural
                       pixel art), renderer (oblique painter), fx (flame
                       arcs, lightning, shock rings, burning), dice (rolling
                       3D dice on tables), dungeontex + dungeonart (the
                       stone and alloy below ground), bossart (the masters
                       drawn big: auras, rims of light, walking legs),
                       paint (a painter's kit for pixel art in code: lit
                       masses, tubes, planes, hue-shifted ramps),
                       people (everyone's clothes, hats and gear, shaded),
                       sculpt (a sculptor's kit: rounded masses that
                       flow into one another, each surfaced as what it's
                       made of), bossfigs (the masters shaped like
                       people, sculpted as figures), bossbeasts (the rest,
                       sculpted), bossrig (what moves on them of itself:
                       parts turned and beaten, chains, serpents' bodies,
                       cloaks), bossbody (drawing a sculpted master: its
                       frames, its state, its facing, its rig),
                       pieces (each people's great thing on its square,
                       and the ember ward),
                       oldplaces (spire runes, beacons, relic circles,
                       the light round a dungeon's stairs),
                       iconsmith (every item's picture, sculpted and lit),
                       stormfx (the storm round the islands: cloud, the
                       wrecks lightning shows, the red sea, the end),
                       isleart (Kharos's and Myrrow's ground, trees,
                       lava, goods and creatures), islebossart (the
                       islands' masters and their kin),
                       forge + forgekit + forgefx (every master forged
                       anew: its painting, its parts cut free and moved
                       as it fights, what it gives off), forge_base,
                       forge_kharos, forge_myrrow, forge_far_figs,
                       forge_far_beasts, forge_evolved (the masters
                       themselves), ancientfx (the ancient places' gates: the rift,
                       its cracks and lights), evolvedfx (the evolved masters' arms,
                       the worm's body, rifts and bouncing things, drawn
                       in the world's rows),
                       paintings (each painting's picture), ancientart
                       (the ancient places' creatures),
                       lighting, crt
  ui/                  character grid + dissolve animation, UI manager/HUD,
                       windows (inventory/profile, journal, containers,
                       crafting, trade, dialogue, map, help, pause, title,
                       save slots), worldmap (the world map: zoom, drag,
                       W/A/S/D; glyphs, tiles or dots by how far out),
                       create (the character screen),
                       research (the tech tree and the study minigame),
                       ancient (the Ancient Technology Tree), crewtalk
                       (talking to the ship's crew), portal (where an
                       arch can take you), lockpick (a lock cut away,
                       picked pin by pin), dungeonmap (an old place's
                       map, floor by floor, under its fog)
  game/                game rules, input, dialogue, villager chatter, crop
                       growth and soil moisture, fishing, children's games,
                       hero (character creation and perks), combat (wind-
                       ups, blocks, parries, rolls, stamina, weapon and beast
                       styles), archery (drawing, aiming and loosing;
                       arrows striking, blocked and in the head),
                       dicegame (your throws, and a coin on it), wildlife
                       (butterflies, nesting birds, owls), markov (small
                       talk: what's on their mind and how they say it),
                       talk/ (the corpus of
                       sentence frames, the phrase grammar and the word
                       chains), engines (siege engines in battle), shipping
                       (great ships on the water), fire
                       (burning roofs and haystacks), save slots,
                       settings, voices, commands (the console), gems
                       (what set stones do in blades, bows and armour),
                       mods (what gear's modifiers do in a fight and at
                       work),
                       riding (your own horses and wagons, and a town's
                       horse taken out by a citizen), leads, dungeon
                       (being down below: floors, traps, puzzles), relics,
                       kavtech (the Kavorent's gear and gadgets),
                       evolvedgear (the evolved masters' leavings),
                       displays (racks, stands and hangers; paintings),
                       doorlocks (locked front doors: knocking, picking,
                       breaking), questfinder (who a quest sends you to),
                       ancient (what the ancient places' rooms and perils
                       do to you),
                       lockpick (how a lock's pins set, bind and snap your
                       pick), mastery (ranks in the fine work: fishing,
                       setting, study, lockpicking), laser
                       (the great beam: the Overseer's and its Eye's),
                       geotalk (asking the way: the islands, the storm,
                       the coast, a town), stormsea (sailing into the
                       storm: the dark, the red, the strike, the beach),
                       spirestorm (the storm each spire keeps about it),
                       wallfall (the storm wall coming down, and its
                       scene), cutscene (the openings: the
                       ship and the storm,
                       the hometown's history), scenes (short scenes in
                       the middle of things: a spire opening, a master
                       waking and falling, a Kavorent lift's ride, the
                       rite that raises you when you fall),
                       audio (synthesized SFX and ambience), music
                       (which theme plays where, made over for its
                       people, its fortune, the night and the island;
                       the arranger playing it in its form), compose
                       (writing the tunes: motifs, phrases, counter-
                       lines, bass lines, arps, the drum machine's
                       patterns), synth (the instruments: the old
                       synthesizers' sounds, the drum machine struck into
                       samples, the rooms and the tape echo)
  sim/                 town simulation: economy (meals, trades, taxes, mayors,
                       merchants, abstract catch-up), justice (crimes,
                       suspicion, arrests, hearings, jail repairs), careers
                       (professions, shop work, customers, escorts,
                       companions), favours, civic upkeep (guards, supply
                       chains, housing, births, deserted towns), works
                       (repairs, new buildings, house expansions, all
                       placed where the builders stand), roads (new streets,
                       lots, and what waits for a lot), shops (shopping,
                       stalls, merchant standing),
                       diplomacy (letters, winding roads and their road
                       crews, travellers' ways by land, warnings), realms
                       (capitals, rulers, decrees, tribute, aid, roads the
                       realm pays for, relations
                       between realms, breaking away), adventurers,
                       nomads, camps (tents for nomads, merchants,
                       adventurers and trading companies), stables
                       (horses, wagons, animal handlers), caravans (the
                       wandering trading companies and their road
                       camps), outings (townsfolk visiting other towns
                       in small groups), town
                       life (elections, weddings, growing up and growing
                       old, beast raids), tech (the tree of learning,
                       academies, researchers), politics (borders,
                       alliances, merging, vassals, disputes, the size of
                       the watch, the draft), war (raids between realms,
                       wars, armies and levies, battles and tactics,
                       fought live near you, prisoners, cells,
                       exchanges, ransoms and escapes, you called up,
                       deserting, taken prisoner),
                       events (posters, stages, guests for weddings and
                       feasts), the press (newspapers),
                       growth (materials, town sizes, walls), laws
                       (public opinion, reviews, petitions), culture
                       (cuisine, dress, faiths, feasts, customs and
                       taboos), history (town histories, legends,
                       statues), society (vices, crimes and trials among
                       the townsfolk, exile, careers, affairs and feuds,
                       moving away), bandits (camps, robberies, raids,
                       bounties, hired bands), market (regional prices
                       and supply-driven building), prosperity (how a
                       town is doing and how that shows), hardship
                       (famine and poverty, migration waves, unrest),
                       founding (settlers and new villages), ships
                       (harbours and voyages), portals, labor (prison
                       labour), religion
                       (faiths spreading, conquest, missions, holy wars,
                       pilgrimages), dungeons (old places' records,
                       rumours, adventurers' delves), ancient (the
                       Kavorent's arts in each realm), volcano (the
                       Sleeper on Kharos: tremors, eruptions, ash, lava
                       flows and their cooling), islelaws (each people's
                       laws as they bear on you), isletrades (each
                       people's own trade and building), saga (the
                       world's stories: core runs them, actors puts their
                       people in the world, talk is what they say, and
                       motifs/ holds each kind: outlaws, captives,
                       beasts, townsfolk, crime, realms, faith, the wider
                       world, players; and since round 54 academy,
                       hearts, intrigue, festive, ventures, wonders, kin,
                       troubles and roads), inns (a tavern's room to
                       let), college (the Academy: its building, its
                       terms and classes), and the
                       Sim hub (reputation, renown, graves, mourning,
                       citizenship and house building, treasury chests,
                       saving)
  net/                 playing together: protocol (what the host, the relay
                       and the players agree on), account (your name,
                       picture, words, friends), host (the host's side:
                       each player's seat, what they're sent), guest (a
                       player's copy of the host's world), wire (people
                       and beasts as data, sent as they change), uiwire
                       (a player's windows, drawn by the host)
  game/party.js        each player's own part of the game (seats), and
                       doing things as one of them
  game/bout.js         bouts between players (challenges, the count, the
                       purse)
  game/guilds.js       guilds (founding, invitations, leaving) and where
                       each guildmate is and how they are
  game/eruption.js     the mountain going up, as everyone's scene
  game/cooking.js      what a dish does once eaten, its conditions, and
                       the towns' cooks
  game/dishacts.js     what a dish sets off and makes happen: triggers,
                       acts (lightning, blasts, a storm, a sheep...)
  ui/multiplayer.js    the account, Multiplayer menu, hosting, party,
                       profile and invitation windows, and notices
  render/avatar.js     account pictures
  mod/                 mods in the game (round 62): format (the file, its
                       hash, packed pixels), library (your mods, and the
                       versions worlds keep), registry (putting a mod's
                       blocks, items, creatures, recipes in and taking them
                       out), graph and nodes (entities as visual code, and
                       running it), hooks (what graphs do in the game),
                       build (structures, layouts and dungeons in the
                       world), storynodes and storyrun (stories, and
                       changes to the game's), rig (rigs posed and baked),
                       vfx (effects, played), render (their art and effects
                       drawn); (round 63) biomes and biomerules (mods'
                       biomes, and where they grow), worldplan (a mod's
                       world map), chargen (the character screen as mods
                       have it, what it gives, companions); (round 64)
                       behave (creatures told what to do: walk, follow,
                       flee, wander, patrol, guard, leap); (round 65)
                       towns and townlists (towns and their people for
                       graphs); (round 66) sound (sounds kept small,
                       .wav in and out, cutting and effects), song (songs
                       in patterns, played, MIDI in and out), rules and
                       ruleset (the game's rules as mods change them),
                       gear (how gear looks worn and held); (round 68)
                       storynodes2 and storyrun2 (the newer story beats,
                       and the entity graph's nodes run in a story),
                       lists (the game's sounds, music, conditions)
  workshop/            the Workshop (round 62): app (the frame, explorer,
                       undo, saving, playtest), kit (its controls), pixel,
                       vfx, rig, builder (with buildkinds: loot, layouts,
                       dungeons; buildops: walls, rooms, roofs; voxview: the
                       game's slant; blockart: block pictures), story,
                       graph (with nodecanvas), common, icons, workshop.css;
                       (round 63) biome (with biomeview), world, chargen,
                       pickers, pixfont (the game's font as a TrueType
                       font); (round 66) music, sound, gear, rules,
                       audiokit (music pickers and previews, waveform
                       pictures), homebar (the home page's bar)
  ui/modpick.js        choosing a new world's mods
  ui/modmanager.js     the world's mods from the pause menu (round 67)
  world/shapes.js      (round 68) each land's shape, by the world's seed
  world/bridges.js     bridges across the straits of a split land
  world/empire.js      an imperial city's landmarks and its filled-in streets
  world/farlands.js    the far lands' peoples, realms, towns and empires
  world/fardeep.js     the far lands' own old places, their masters
  sim/fartech.js       the far peoples' learning (their own steps, and
                       the common ones they never learn)
  world/shipmodels.js  the great ships, block by block: hull, decks, holds,
                       masts, guns, wheel, cabins, pumps, hammocks
  game/ships3d.js      a ship at sea: sailing (wind, sails, trim, the
                       wheel), the shore, shot and damage, flooding and
                       sinking, mending, who's aboard, walking her decks,
                       saving, and sending her over the network
  game/shiphold.js     her inside, its own place: kept the same as her
                       hull, flooded, shaken, her pump and her guns
  game/shipcrew.js     her crew: who they are, at the wheel, the sheets,
                       the guns, the pumps, below, fighting
  game/shipfleets.js   the realms' fleets: routes round the storm,
                       voyages, ships made real near you
  game/shipgame.js     ships and you: keys, the mouse, ships in bottles
                       (and back in), her ghost, sailors signed on and
                       their orders, companions aboard, rafts, saving
  game/shipping.js     towns' trade ships (built at the pier, sailing)
  render/shipvox.js    the great ships drawn: her blocks at any heading,
                       her rigging, sails and flags, her crew among them
  render/shiphud.js    the ship's gauges (speed, trim, wind) and shot
  render/shipart.js    the ships' own blocks' and items' pictures
  ui/blueprint.js      a ship's blueprint table: her name and colours
  entities/sailor.js   a hand aboard one of the great ships
tests/                 node:test suites (run headlessly with stubs)
tools/serve.mjs        zero-dependency static server (and the LAN relay)
tools/relay.mjs        the LAN relay: a small WebSocket server passing words
                       between the host's browser and the players'
```
