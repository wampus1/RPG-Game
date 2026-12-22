# World stories: a design for the next step

Status: step 1 of section 7 is built (Round 150, 1.50.0): the facts ledger
(`src/sim/saga/facts.js`), the moves (`moves.js`), what the great stories share
(`arc.js`), the succession (`motifs/succession.js`), and the GREAT EVENTS page
(`src/ui/ages.js`). Step 2 is built too (Round 151, 1.51.0): plots
(`motifs/conspiracy.js`) and risings (`motifs/rising.js`). Step 3 is
built as well (Round 152, 1.52.0): wars with aims, councils, and reasons to end
(`motifs/conquest.js`, over the fighting in `src/sim/war.js`). Step 4 is built
too (Round 153, 1.53.0): quarrels over a faith (`motifs/schism.js`) and outlaws with a
name (`motifs/outlaw.js`), with what a great story leaves behind it: grudges, songs
and books (`src/sim/saga/legacy.js`). Step 5 is
built too (Round 154, 1.54.0): the tuning measured in section 6, and what anyone
may do on any ordinary day (`src/sim/deeds.js`, `src/game/deedtalk.js`).

**In short:** stop writing grand stories, and start running them. Give a few dozen
people in the world real aims, a shared set of moves that change the world, and
reasons that link one event to the next. A story is then what the game *notices*
happening. Players and townsfolk change it with the same moves.

## 1. What happens today

I ran three worlds with nobody playing (111 world-days in all, on 1.48/1.49).

| Measured | Result | What it means |
|---|---|---|
| Stories begun | 790, of 61 kinds | Plenty of stories |
| Began on their own, not from another story | 761 (96%) | Almost no chains; one story went three deep |
| Notice-board odd jobs | 287 (36%) | The most common "story" is an advert |
| In kinds that never got past their first situation | 539 (68%) | Most are a timer with one outcome |
| Tasks finished by anyone in the world | 16 of 661 | Without a player, almost nothing gets done |
| Rulers crowned | 152, about 60 of them at the start | Rulers change often; one realm had 3 in 5 days |
| Pretenders to a throne | 9, none won | See below |
| Wars declared | 2 | In a 30-day check of one world, no two realms were hostile until after day 21 |
| Stories begun because another ended | 1 | Endings lead nowhere |

The cause is in how it's built, not in how much there is:

1. **The big simulation and the stories hardly speak.** Realms, wars, religion and
   secession do run. But a town breaking away tells the stories nothing, and
   declaring a war sets off little more than an errand carrying orders.
2. **Only a player can tip things.** In `pretender`, the towns' leaning moves only
   when a player hands over a letter. With no player the claimant can't win.
3. **Nobody has a plan.** A ruler's ambition is one of three labels, and most have
   none. Rulers have the feelings, memories and grudges everyone has, but these
   hardly touch how they rule.
4. **Nothing knows why.** Events are used once and thrown away, so the game can't
   say "the war began because your caravan was robbed".

What's good and should stay: minds, memories and gossip; groups that petition,
strike and riot; wars, sieges, faith, laws, offices; the thread engine; and the
61 kinds of story, which make fine small scenes *inside* larger ones.

## 2. The idea

Five parts, each small. They sit on the present systems and replace none of them.

```
 tensions  -->  principals  -->  moves  -->  facts  -->  arcs
 what's wrong   who wants what   what they   what happened,  the story the
 in the world   and their plan   (or you) do  and because of  game notices
     ^                                            what            |
     +--------------- aftermath makes new tensions ---------------+
```

### Facts: everything has a because

A ledger of events that mattered: who, what, where, when, and `because` (the facts
that led to it). A few thousand small records, old minor ones dropped.

- Any event can be traced back. "Why are we at war?" has a true answer, and
  a townsperson can give it to you.
- Each fact has **who knows it**, carried by the gossip that already exists. So
  secrets, lies and forged proof work: people act on what they believe. Kill the
  only witness and the realm goes on believing the king died in his sleep.

### Tensions: what's wrong in the world

A handful of numbers per realm, town and great family, worked out from things
that are already simulated: a weak succession, hunger, a border claim, faith,
an unpaid debt, a killing unavenged, a lord grown stronger than the crown.
Each remembers the facts feeding it. Nothing is rolled from nowhere.

### Principals: people with plans

Thirty to sixty people at a time: rulers, heirs, mayors, captains, high priests,
band and guild chiefs, leaders of groups. **Anyone can become one.** The baker who
leads the bread riot is promoted into it, and drops out when it's over.

Each has an aim, a plan of three to six steps, allies, a sticking point (what
they won't do) and a breaking point (when they'd turn). Every few days they look
again: is it working, who's in the way, is there a better move? Aims come from
personality, memories and tensions. The daughter of a hanged man remembers.

### Moves: one set of verbs for everyone

About 25 moves, each with what it needs, costs and risks, and a real effect:

- **Win over:** persuade, bribe, marry, promise, threaten, call in a debt
- **Work in secret:** spy, forge, spread a rumour, poison, hide someone, frame
- **Force:** arrest, raid, seize a hall, raise a levy, assassinate, besiege
- **Rule:** decree, tax, pardon, ally, swear loyalty, renounce
- **Humble:** carry, warn, shelter, witness, refuse, desert

This is what lets individuals matter. NPCs do moves themselves, and a move
that needs hands becomes a task that a player *or* a townsperson can take, spoil
or sell to the other side. The last row matters most: a guard who refuses to
open fire, or a miller who hides the heir, can turn a realm.

### Arcs: the story the game notices

An arc isn't a script. When a tension has two or more principals pulling against
each other, the game opens one and keeps track of:

- **Sides and support.** Named people and towns, not a score. "Seven towns: three
  for Aldous, two for his niece, two waiting." Each has a reason and can change.
- **Phase:** brewing, open, crisis, settled, aftermath. It moves when the world
  does, not on a timer.
- **Hinges:** the few people or places it now turns on, e.g. the captain who holds
  the gate. Worked out by asking whose change of side would alter the result.
- **Aftermath.** Every ending leaves new tensions: an exiled loser, a debt to the
  ally who came, orphans, a town that chose wrong. Stories chain because of this.

Start with six shapes, each with no fixed ending:

| Arc | Some of the ways it can go |
|---|---|
| Succession | peaceful heir; regency; bought council; civil war; the realm splits; elections instead |
| Rising | reform; crushed; the leader bought; a free town; the leader becomes the new tyrant |
| Conquest | quick win; coalition; bled dry; marriage peace; mutiny |
| Conspiracy | done and hidden; done and exposed; betrayed from inside; an innocent hanged |
| Schism | tolerance; exile and a new town; holy war; a new faith takes the throne |
| Outlaw crown | hanged; pardoned into the army; protects the poor; takes a town |

Arcs meet: hunger feeds a rising, which weakens a king, which tempts a neighbour.

### The director: a spotlight, not an author

It never picks who wins. It decides what's told and how loudly: about one grand
arc and two or three regional ones at once, the rest running quietly. It spaces
out crises, and favours arcs near players or touching people they know.

## 3. One story, three ways

Queen Maren is old. Her son Tobin is timid; her niece Isaude commands the watch.

**No player.** Isaude courts three mayors. One refuses, since her soldiers beat his
brother in the bread riot last season. Maren dies. Tobin offers that mayor lower
taxes. Isaude, short of support, marches anyway; half her guards won't fight
their own town. She flees over the border and is sheltered by a rival king, who
now has a claim to press. *A new conquest arc begins.*

**A small push.** You're paid to carry a sealed letter. You read it, and tell the
baker. By the time Isaude moves, two towns know, and she's arrested. The king
who was backing her now wants to know who talked.

**An NPC did it.** Nobody you know was involved. A stable hand saw the poison, was
frightened, and told his sister, who sells bread to the captain. You arrive to
find Isaude hanged, a song about a stable hand, and a boy with too much money.

Nobody wrote any of the three. They fall out of aims, memories and who knew what.

## 4. How a player would feel it

- **You meet it in the world first.** Banners change, recruiters in the square,
  refugees on the road, prices up, a stranger asking questions. No new icons
  over heads and no new body language.
- **People talk about it from where they stand,** and get it wrong if they heard wrong.
- **An arc page** in the quest log: the sides, who leans which way *as far as you
  know*, and how it came to this, step by step, with your own part marked.
- **Many ways in.** Fight, carry, tell, hide, lie, marry, pay, govern, refuse, or
  ignore it. If you ignore it, it goes on without you.
- **Endings stay.** Borders, laws, statues, songs, books in the library, grudges
  in families, and children named after the winner.

## 5. Keeping it sound

- **Speed.** Principals think on staggered days, a few at a time, inside the
  existing step-by-step day work. Target: under 5% added to a skipped day.
- **Fairness.** No unavoidable doom while you sleep. A crisis near a player's home
  gives at least two days' warning in the world. Limits on how many realms can
  fall in a season, so worlds don't burn out.
- **Saves.** New books start empty in an old world and fill from its current state.
- **Playing together.** The host decides everything, as now. Players can back
  different sides.
- **Mods.** New moves and arc shapes register as motifs do today.
- **Finding out why.** The story debugger shows each principal's plan and what they
  passed over.

## 6. How we'd know it works

The same three worlds, nobody playing, 60 days each:

| Measure | Now | Target |
|---|---|---|
| Stories caused by an earlier one | 4% | at least 40% |
| Longest chain | 3 | 6 or more |
| Grand arcs settled per world | about 0 | 3 to 6 |
| Different endings per arc shape, over 20 seeds | n/a | at least 4, none above half |
| Tasks finished by townsfolk or adventurers | 2% | 25 to 40% |
| Same world, one person's choice flipped at a hinge | n/a | a different ending at least a third of the time |

**Measured after step 5** (Round 154; `tools/stories.mjs`, worlds 777, 33 and 12, 60 days
each; `tools/flip.mjs`, seeds 1-9, 11-19 and 21-30; endings from one kind of story
at a time, 24 to 170 told):

| Measure | Result | Target met |
|---|---|---|
| Stories caused by an earlier one | 46 to 48% | yes |
| Longest chain | 7 to 9 | yes |
| Grand arcs settled per world | 10 to 15 | over: 5 to 10 of them successions |
| Different endings per arc shape | 6 to 10; most common 21 to 41%, succession 51% | nearly |
| Tasks finished by townsfolk or adventurers | 34 to 42% | yes |
| One person's choice flipped at a hinge | a different ending 29 times in 58 (50%) | yes |
| Time added to a skipped day | 1.1 to 1.3% | yes |

The last is the real test of "influenced by individuals", and it can be automated.

## 7. Building it

1. **Facts and moves, and one arc: succession.** Also longer reigns, stories told of
   secessions, sieges and battles, and odd jobs taken out of the story count. This
   proves or sinks the whole idea in one round.
2. **Conspiracy and rising,** with who-knows-what, hinges, and minor people
   promoted to principals.
3. **Conquest and coalition.** Wars get aims, war councils and reasons to end.
4. **Schism and the outlaw crown.** Arcs meeting. Songs, books and family grudges.
5. **Tuning** over many seeds, against the table above.

### How step 5 did it (Round 154)

- **Causes.** What sets a story off is kept with it (`th.because`), and a table in
  `facts.js` (`WHY`) says what each kind can come of. Where a story might begin in
  several places, it begins sooner where something has happened to bring it on.
- **Room on the stage.** `stageFree` in `arc.js`: at most two risings, plots, quarrels or
  outlaws at their height, and eleven days between beginnings. Thrones and wars come
  when they come.
- **Neighbours.** `npcs: { folk }` on a task: what nobody has taken after a day, someone
  in town may.
- **One person's choice.** Guards go by which way the watch leans, both ways counted; how
  many stand on the square decides more.
- **Leaders who play** are never skipped: each great story asks them (`ask`, `crownWord`,
  `hallWord`), and silence is an answer. Pirate chiefs have theirs at the council table.

### Reigns, motives and ties (Round 155)

- **Reigns.** `reignSpan` in `econ.js`: 150 to 280 days for a new ruler; those ruling
  when a world begins have 20 to 260 left. Hunger, sickness and accidents don't take
  a ruler. A throne is only a story if somebody would fight for it (`bitter` in
  `succession.js`), or if someone playing lives in the realm or is in it.
- **Motives.** `motive` in `why.js`. What someone is after (`power`, `heart`, `fight`,
  `hold`, `mend`) decides how the same thing in their life counts, and how it's
  said (`SAY`). It's worked out when the story begins, and kept. `LOVES` says which
  moves each kind of motive makes likelier.
- **Ties.** `tie`: the bond between two people, with what they think of each other laid
  over it. `leanTies` gives every speaker a reason (tag `tie`) for or against each
  claimant they know, afresh each day; `closeTo` in `moves.js` keeps harm away from
  family; `pullOf` weighs on guards; `foeFor` and `helperFor` choose who's in a story
  and who takes a job; `stepIn` has friends cool a quarrel, or heat it.
- **You.** `tiePl`: who a player is to somebody. `wordOf` brings news of those they care
  about; `ripple` spreads thanks; `whyTopics` is where they ask why, and ask someone to
  have a word with their own.

### What came before (Round 156)

- **Marks.** `past.js`. `leaveMarks` runs as a story ends: `FELT` (by kind of story,
  role and outcome) says what it leaves, as a tag and a clause; it's kept on the record
  as `past` (four at most, half gone in 90 days), with whose doing it was (`w`) and who
  playing helped (`pl`). Family get a fainter one. New kinds of story give their own row
  with `addFelt`.
- **Scars.** The great stories leave `S.scars`, by town or realm. Nothing is left by a
  plot that was never found out.
- **As motives.** `pastMotives` gives `motive` a reason for each mark, ended to suit what
  they're after (`SO`), and the story it's `from`. `pastFact` turns that story into a
  fact, so the new one can be followed back to it.
- **As beginnings.** `leadsOn`, once or twice a day: someone with an unused mark three to
  sixty days old begins one of `LEADS`. It counts against the director's day. `gen`
  weakens a grudge each time it's handed on, so quarrels don't go round for ever.
- **New stories.** `motifs/echoes.js` (reckoning, old_debt, the_book) and
  `motifs/crafts.js` (invention: `tech.addPoints`; masterpiece: `starKey`; blight:
  `econ.blight`; hard_law: `econ.laws`; price_war: `econ.priceWar`; old_bones: the works;
  wild_colt: the stables; lost_below: `fallen` in the dungeons).

Succession comes first because it touches the most (family, towns, watch, faith,
neighbours) while needing the fewest new systems.

## 8. Choices to make

- **How much may change without you?** Suggested: realms can fall, but your home
  town is never destroyed or taken without warning you can act on.
- **How long is a grand arc?** Suggested: 10 to 25 days, so you see several.
- **How much are you told?** Suggested: only what your character could know, with
  the full truth in the chronicle once it's over.
