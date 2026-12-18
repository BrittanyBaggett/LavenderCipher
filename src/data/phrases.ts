/**
 * Word lists for the "silly sentence" memorable password style.
 * Original lists written for LavenderCipher.
 *
 * Rules, enforced by tests/unit/phrases.test.ts:
 *  - lowercase a–z only, no duplicates within a list
 *  - adjectives and verbs: 3–10 letters; nouns: 3–11 letters
 *  - nouns are plural and countable ("tulips"), so any adjective fits
 *  - verbs are base-form and take a plural object ("juggle", "polish")
 *  - wholesome: no violent, crude or insulting words
 *
 * Bigger lists mean stronger passwords: each slot adds log2(list size) bits.
 */

export const ADJECTIVES = `
absurd adorable agile airy alert amber amusing ancient animated artful awkward bashful beaming bendy
blazing blissful blurry blushing boisterous bold bouncing bouncy brainy brassy brave breezy bright
brilliant bristly bubbly bumpy buoyant busy buttery calm candid carefree carved charming cheeky
cheerful cheery chilly chipper chirpy chunky classy clever cloudy clumsy cozy crafty cranky creaky
crimson crispy crooked crumbly crunchy crystal cuddly curious curly dainty dapper daring dashing
dazzling delicate devoted dewy dimpled distant dizzy dotty dreamy droopy drowsy dusty eager earnest
elastic electric elegant enchanted epic fabled faithful famous fancy fearless feisty festive fierce
fiery fizzy flaky flashy flimsy floppy fluffy foggy fragrant frantic freckled friendly frilly frisky
frosty frothy fuzzy gallant gentle giddy gigantic gilded gleaming glittery gloomy glossy glowing
golden gooey goofy graceful gracious greedy gritty grouchy grumpy gusty gutsy handy happy hasty hazy
hearty helpful heroic hollow honest hooded hopeful humble humming hungry icy idle jagged jazzy
jittery jolly joyful juicy jumpy keen kind knitted knobbly lanky lavish lazy leafy lilac limber
lively lofty lonely loopy loyal lucky lumpy lush magical majestic marbled meek mellow merry mighty
minty misty modest molten moody mossy muddy musical mysterious naughty neat nervous nifty nimble
noble nocturnal noisy nosy nutty odd olive opal orderly ornate painted patient pearly pebbly
peculiar pensive peppy perky pesky petite pickled pink playful pleated plucky plump pointy polished
polite pompous prancing precious prickly prim proud puffy punchy purple quaint quick quiet quirky
radiant ragged rambling rapid regal restless rickety ripe roaring robust rosy rowdy royal rubbery
rugged rumbling rustic rusty sandy sassy satin savvy scaly scented scrappy scruffy secret serene
shabby shaggy sharp shimmery shiny shrewd shy silent silky silly silver sincere singing sizzling
skilled sleek sleepy slick sloppy slow sly smiling smoky smooth smug snappy snazzy sneaky snowy snug
soft soggy solemn sparkling sparkly speckled speedy spicy spiffy spirited splendid spongy spooky
spotty sprightly springy squeaky starry stately stealthy steady sticky stormy stout strange striped
stubborn sturdy stylish sugary sulky sunny super swanky swift swirly tame tangled tangy tasty tender
thirsty thorny thrifty tickled tidy timid tiny tired toasty toothy trusty tufted twinkly twirly
unruly upbeat valiant velvet vibrant vivid wacky wandering warm wary wavy weary whimsical whiskery
wiggly wild windy wiry wise wistful witty wobbly wonky wooden woolly wriggly yawning youthful zany
zealous zesty zippy
`;

export const VERBS = `
admire adopt adore amuse applaud arrange assemble astonish auction awaken baffle bake balance
bandage barter bathe beckon bedazzle befriend bewitch blanket blend bless borrow bounce braid brew
broadcast brush buff build bundle butter buy cajole calm capture carry carve catch celebrate charm
chase cheer cherish chill clean clone coax collect color comb comfort compose confuse conjure cook
count cradle craft crochet crown crumple cuddle cure dazzle decorate defrost delight deliver detect
doodle draw dress dribble dunk dust echo edit embrace embroider enchant entertain escort exchange
fan feed fetch fill film find flip float fold follow frame freeze frost garnish gather gift gild
glaze glue greet groom grow guard guide handle harvest hatch haunt heal herd hide honor host hug
hypnotize imitate inspect interview invent invite iron juggle jumble keep kindle knead knit label
lace ladle lasso launch lead lend lift light mash measure memorize mend mimic mix mold monitor
muffle nibble nudge nurse obey organize outwit pack paint pamper parade pass pat patch perfume
pickle plant pluck pocket polish ponder pour praise preserve print prune puzzle quilt quiz race
raise rake recite recycle release repaint repair rescue revive ride ring rinse roast rock roll
rotate ruffle sail salt salute sample save scatter scent scoop scramble scrub sculpt season sell
serenade sew shampoo share shelter shine shrink shuffle sing sip sketch slice smell smuggle snap
sniff snuggle soak soothe sort spin spoil spot spray sprinkle squeeze stack steer stir stitch store
study summon surprise swap sweep swirl tag tame tap taste teach tease tend thank thrill tickle toast
toss track trade train transform treasure trick trim tuck tune twirl twist unlock untangle unwrap
vacuum varnish visit wake warm wash water wave wax weave welcome whisk whittle wiggle wrangle wrap
zap zip
`;

export const THEMES = {
  floral: {
    label: 'Floral & garden',
    nouns: `
acorns apples arbors asters baskets beans beehives bees beetles begonias benches berries birches
birdbaths birdhouses blossoms bluebells bluebirds bonsais bouquets branches bubbles buckets buds
bulbs bumblebees bushes buttercups butterflies cabbages cacti camellias carnations carrots cattails
cedars cherries chipmunks chives clovers cornflowers corsages cottages crickets crocuses cucumbers
cyclamens daffodils dahlias daisies dandelions dewdrops doves dragonflies elms fences ferns figs
finches florists flowerbeds fountains foxgloves freesias frogs gardeners gardenias gardens garlands
gates gazebos geraniums gladioli gloves gnomes gourds greenhouses harvests hedgehogs hedges herbs
hoes hollyhocks honeycombs hoses hyacinths hydrangeas irises jasmines ladybugs lanterns larkspurs
leaves lemons lettuces lilacs lilies lilypads lupins magnolias mallows maples marigolds meadows
mints mosses moths mums mushrooms narcissi nasturtiums oaks oleanders orchards orchids pansies
parasols pathways pears peas pebbles peonies pergolas petals petunias picnics pinecones pines
planters plums ponds poppies posies pots primroses pruners puddles pumpkins rabbits radishes
raindrops rainbows rakes ranunculi reeds ribbons robins roots roses saplings scarecrows seedlings
seeds shears shovels shrubs slugs snails snapdragons snowdrops spades sparrows sprinklers sprouts
squirrels stems succulents sundials sunbeams sunflowers sunhats sweetpeas teapots terrariums
thistles thorns toads toadstools tomatoes topiaries trellises trowels tulips turnips twigs vases
verbenas vines vineyards violets willows windmills wisterias worms wreaths wrens zinnias
`,
  },
  fantasy: {
    label: 'Fantasy',
    nouns: `
alchemists amulets archers bards banners banshees basilisks bells blacksmiths blessings boots
bridges candles capes carriages castles cauldrons caverns caves centaurs chalices chariots charms
chests chimeras cloaks coins compasses cottages crowns crystals curses diamonds dragons dreams
druids drums dryads dungeons dwarves elixirs elves emeralds fairies familiars feathers flutes
forests fountains gargoyles gauntlets gems ghosts giants gnomes goblets goblins golems gremlins
griffins grimoires harps helmets heralds hermits hexes horns hourglasses hydras imps inkwells
innkeepers jesters keys kingdoms kings knights kobolds krakens labyrinths lanterns legends lutes
mages maps mazes mermaids minstrels mirrors moonbeams moonstones mountains mushrooms nymphs opals
oracles orbs ogres paladins pearls phoenixes pixies portals potions princes princesses prisms
prophecies prophets quests queens quills rangers ravens relics riddles robes rogues rubies ruins
runes sapphires scepters scrolls shields shrines sirens skeletons sorcerers specters spellbooks
spells sphinxes sprites squires staffs sunbeams sunstones swamps swords talismans tapestries taverns
temples thrones tomes torches towers treasures trolls unicorns vampires villages volcanoes wands
warlocks wells werewolves wishes witches wizards wraiths wyverns yetis acolytes apprentices armories
beacons broomsticks cobblers crypts enchanters fireflies flagons fortresses gatekeepers hippogriffs
horseshoes leprechauns manticores monasteries moonflowers necklaces pendants pumpkins satyrs
sentinels sorceresses tinkers trinkets turrets watchtowers woodcutters wyrms
`,
  },
  ocean: {
    label: 'Ocean',
    nouns: `
albatrosses anchors anemones barges barnacles barrels bays beaches boats bottles breezes buckets
buoys canoes captains castaways chests clams cliffs clouds coins compasses corals cormorants coves
crabs crates currents deckhands dinghies divers docks dolphins doubloons dugongs dunes eels
explorers ferries fishermen flags flamingos fleets flippers frigates gales galleons glaciers
goggles grottoes groupers guppies gulls hammocks harbors herons herrings horizons icebergs islands
jetties kayaks kites lagoons lanterns lifeboats lifeguards lighthouses lobsters manatees mantas
maps marlins masts mermaids mermen messages minnows mussels narwhals navigators nets oars octopuses
orcas otters oysters paddles parrots pearls pebbles pelicans penguins periscopes piers pirates
porpoises portholes prawns puffins rafts raindrops rays reefs regattas ropes rowboats sailboats
sailors sails sandals sandcastles sandpipers sardines scallops schooners seagulls seahorses seals
seashells sharks shells ships shores shrimps snorkels spades spyglasses squalls squids starlings
stingrays storms submarines sunsets surfboards surfers swimmers telescopes terns tidepools tides
towels trawlers treasures tugboats turtles umbrellas urchins voyages walruses waves wetsuits whales
whirlpools yachts beachballs boardwalks buccaneers canals catamarans dories estuaries fishnets floats
geysers gondolas lifejackets limpets longboats marinas moorings mudflats pails paddleboats
periwinkles pontoons quays riptides rudders sandbars sandbanks seabirds seafarers seaplanes seawalls
shipwrecks skippers steamboats sunhats sunscreens swells tankers tidelines waders wharves
windsurfers
`,
  },
  space: {
    label: 'Space',
    nouns: `
aliens androids antennas asteroids astronauts astronomers atoms auroras batteries beacons beams
boosters bolts buttons cables cadets capsules captains charts circuits clocks cockpits colonies
comets commanders compasses consoles cosmonauts craters crystals cyborgs dials domes eclipses
electrons engineers engines explorers galaxies gadgets gears gizmos gloves habitats hatches helmets
holograms hoverboards inventors jetpacks landers lasers launchpads levers magnets manuals maps
martians mechanics messages meteorites meteors minerals missions molecules monkeys moonrocks moons
nebulas neutrons observers orbiters orbits outposts panels particles photons physicists pilots
pioneers planets probes protons pulsars quarks quasars radars rings rivets robots rockets rovers
samples satellites scientists screens shuttles signals skylights snacks spacesuits sparks
specimens spirals starships stargazers stars stations sunspots supernovas switches telescopes
teleporters thrusters toolkits towers visors voyages widgets wires wormholes wrenches zeppelins
airships anomalies artifacts binoculars blueprints cameras canisters chargers chips cogs computers
counters drones flashlights generators gyroscopes hangars headsets lunchboxes magnifiers megaphones
microchips moonbases moonboots motors nozzles parachutes planetoids portals potatoes processors
projectors propellers pumps radios readouts receivers reactors remotes rocketships sensors
solarsails spaceports spaceships speakers spheres spotlights sprockets starmaps tablets tethers
timers trackers turbines ufos valves vehicles viewports watches workshops zappers
`,
  },
} as const;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

/** Splits a whitespace-separated block into a frozen word list. */
export function wordList(block: string): readonly string[] {
  return Object.freeze(block.split(/\s+/).filter(Boolean));
}
