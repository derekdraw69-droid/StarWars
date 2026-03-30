# Star Wars: Clone Wars Era - Architecture Blueprint v3.2 (Final Architecture)

---

## 1. SYSTEM OVERVIEW

A modular AI-driven RPG system set in the Star Wars universe during the Clone Wars era. The player is a Jedi Padawan about to become a Jedi Knight, playing through the entire Clone Wars conflict (3 years) and facing the Fall of the Republic.

Each turn is processed through a multi-stage pipeline. Each stage is a separate API call with its own purpose. The system is designed so any module or stage can be swapped, tweaked, or removed without breaking the rest.

**Core Principle:** The player only ever reads what their character can see, hear, feel, or sense (including through the Force). No omniscient narration. No other characters' inner thoughts. The camera is always behind the player's eyes.

**Setting:** The game begins at the dawn of the Clone Wars (22 BBY) and spans through the fall of the Republic (19 BBY). The player character is a Jedi Padawan being elevated to Jedi Knight, given command of clone troopers, and thrust into a galactic war. The campaign culminates with Order 66 and the player's survival (or fall).

**Narrative-Mechanical System:** This game does NOT use traditional dice rolls. Outcomes are determined by the AI based on the character's skill levels, current condition, and situational context. A Jedi with low Lightsaber Combat skill doesn't "roll a 3 and miss" -- they get outmaneuvered and have to improvise. This creates cinematic, Star Wars-authentic experiences.

---

## 2. PIPELINE STAGES

Each player input flows through up to 6 stages in order. Each stage is one API call.

**Model Routing:**
- **Gemini 2.5 Flash** (free tier, 10 RPM, 500 RPD): Sanity Check, Planner, Mechanic
- **Gemini 2.5 Pro** (free tier, 5 RPM, 100 RPD): StoryDriver, Narrator, Roleplay
- **Rate limit awareness:** Small delays between pipeline calls to stay under RPM limits. Pro's 5 RPM and 100 RPD will be the bottleneck -- Dialog Mode with multiple NPCs needs careful request pacing.
- **Memory Processor (background):** Flash (does not need narrative quality, just analysis)

### Stage 1: SANITY CHECK

**Purpose:** Validate the player's input against the current scene, location, and character capabilities BEFORE any other processing. If the input is not valid, communicate with the player through OOC (Out Of Character) to get a corrected input. No other stages run until Sanity Check approves.

**Core Concept:** The player's input is always their character's INTENT, never a guaranteed action. "I deflect the blaster bolts" means "my character tries to deflect the blaster bolts" -- they may fail, get overwhelmed, or only deflect some. But the intent itself must be possible in the current scene. You can't deflect blaster bolts if nobody is shooting at you.

**Input:**
- Player's raw input text
- Current scene context (where the player is, what's around them, what's happening)
- LocationModule summary (environment, objects, exits)
- PlayerModule summary (character capabilities, stats, conditions)
- StatusEffectModule summary (anything affecting what the character can attempt)
- LoreModule summary (world rules that restrict actions, e.g., "this area has Force-suppressing creatures")

**Output:**
- Validation result: VALID / INVALID
- If VALID: confirmed player intent (passed to Planner as-is)
- If INVALID: OOC message to the player explaining why, with suggestions
  - Example: "[OOC: You don't have a lightsaber equipped -- it was confiscated when you were captured. You can see a ventilation grate above, a locked cell door, and a security panel on the wall. What would you like to do?]"

**Key Rules:**
- Sanity Check ONLY validates possibility, never decides outcomes (success/failure is Mechanic's job)
- If the intent is physically possible but difficult (e.g., "I leap across the chasm using the Force"), it's VALID -- difficulty is handled by Mechanic later
- If the intent references something that doesn't exist in the scene, it's INVALID
- If the intent requires an ability the character doesn't have (e.g., "I use Force Lightning" but character hasn't unlocked it), it's INVALID
- OOC responses describe what IS available so the player can make a valid choice
- Sanity Check never generates narrative or in-character text
- Pipeline STOPS here if INVALID -- player must provide new input

### Stage 2: PLANNER

**Purpose:** Decide which modules are relevant for this validated player intent. Provide brief context for each activated module. Detect whether the current turn should enter or continue Dialog Mode.

**Input:**
- Validated player intent (from Sanity Check)
- Current game state summary (location, time, scene, active modules from last turn)
- Current mode (standard / dialog / combat)

**Output:**
- Mode decision: STANDARD / DIALOG / COMBAT (based on context)
- List of relevant modules for this turn (by module ID)
- Brief context note per activated module (e.g., "ForceModule: player is attempting Force persuasion on the guard")
- If DIALOG mode: list of participating NPCs/companions, speaking order, relevant memory tags

**Key Rules:**
- Planner never generates narrative text, only structured decisions
- Planner trusts that Sanity Check has already validated the input
- Planner has access to a compact summary of all 18 modules' current state, not full data
- Planner detects Dialog Mode from context (player addresses a companion, key NPC initiates conversation)
- Planner determines speaking order for Dialog Mode based on personality, relevance, and scene context

### Stage 3: MECHANIC

**Purpose:** Evaluate outcomes for all game mechanics this turn. Instead of dice rolls, Mechanic uses the character's stats, skills, conditions, and situational context to determine results on a narrative-mechanical basis.

**Input:**
- Planner's approved action + activated module list
- Full data of each activated module only (not all 18)

**Output:**
- Structured results per module, for example:
  - SkillCheckModule: { check: "Lightsaber Defense", stat: "Lightsaber Combat", level: 4, context: "deflecting fire from 3 droids", difficulty: "moderate", result: "PARTIAL_SUCCESS", detail: "deflects most bolts but one grazes left shoulder" }
  - ForceModule: { ability: "Force Push", stat: "Force Control", level: 3, forceEnergyCost: 15, result: "SUCCESS", detail: "sends two battle droids flying into the wall" }
  - PlayerModule: { healthChange: -10, forceEnergyChange: -15, staminaChange: -5 }
  - TimeModule: { advanced: "5 minutes", newTime: "14:35", phase: "Afternoon" }
- No narrative text. Pure data and results.

**Outcome Scale:** Instead of pass/fail, Mechanic uses a graduated scale:
- CRITICAL_SUCCESS: exceptional outcome, beyond what was attempted
- SUCCESS: the intent is achieved as planned
- PARTIAL_SUCCESS: the intent partially works, with complications
- FAILURE: the intent doesn't work, but no additional consequences
- CRITICAL_FAILURE: the intent fails and creates new problems

**Key Rules:**
- Mechanic never describes anything, only evaluates and calculates
- Outcomes are based on stat levels, current resource pools, status effects, equipment, and situational modifiers
- Higher skill = more consistent success, but context matters (a master can still struggle against overwhelming odds)
- Dark Side usage is flagged here (e.g., if a Force ability was used with anger/emotion)
- State changes are proposed here but only committed after the full turn completes

### Stage 4: STORY DRIVER

**Purpose:** Decide what happens next in the scene based on the mechanical results, lore, NPC behavior, quest state, and world logic. This is the "what" not the "how it looks."

**Input:**
- Mechanic's results
- Active module data (LocationModule, LoreModule, QuestModule, NPCModule, TimeModule, CommandModule)
- Current scene context

**Output:**
- Scene progression: what events occur as a result of the player's action
- NPC reactions and functional dialogue (Tier 3 NPCs)
- Quest triggers or updates (if any)
- Scene transition signals (e.g., "combat starts", "scene ends", "hyperspace jump")
- Any world state changes (e.g., "droid reinforcements arrive", "the temple is breached")
- Dark Side narrative flavor when relevant (describing the character's emotional/physical reaction to Dark Side temptation -- but the PLAYER decides whether to give in)

**Key Rules:**
- StoryDriver writes functional narrative: what happens, who says what, what changes
- When Narrator is OFF, this is what the player reads (dialogue + actions, no atmosphere)
- POV filter applies: only describe what the player character witnesses or senses
- NPC dialogue here is functional, not deep roleplay (that's Tier 1/2 NPCs only, in Stage 6)
- Dark Side temptation is presented as sensory/emotional description, never as a forced choice

### Stage 5: NARRATOR (Optional)

**Purpose:** Add atmosphere, sensory detail, and immersion to the StoryDriver's output. The "five senses plus the Force" layer.

**Input:**
- StoryDriver's scene output
- LocationModule data (environment details)
- TimeModule data (time of day, lighting)
- StatusEffectModule data (wounded, exhausted, Dark Side influenced, etc.)
- ForceModule data (Force Sense can add "feelings" about places and people)
- Player character's current state

**Output:**
- Enhanced scene description with sensory details
- Same events and dialogue as StoryDriver, but enriched with atmosphere
- Force-sensitive perceptions (sensing danger, feeling disturbances, reading emotional echoes of places)
- This replaces StoryDriver's output for the player

**Key Rules:**
- Narrator CANNOT change what happens, only how it's described
- Narrator CANNOT add new events, dialogue, or story beats
- POV filter is strict here: only senses the player character has access to
- Force Sense adds a layer: the player might "feel" unease, danger, or deception through the Force (based on Force Sense stat level)
- If a status effect affects perception (exhausted, wounded, Dark Side corruption), Narrator reflects that
- When Narrator is OFF, this stage is skipped entirely; player reads StoryDriver output

### Stage 6: ROLEPLAY (Conditional)

**Purpose:** Generate rich, personality-driven dialogue and behavior for Tier 1 (Companion) and Tier 2 (Key NPC) characters. In Dialog Mode, uses a pass system to enable multi-way conversations.

**Input:**
- The scene (from Narrator or StoryDriver)
- NPC's full profile (personality, backstory, speech patterns, current mood)
- RelationshipModule data (approval, trust, romance level with player AND with other NPCs)
- StatusEffectModule data (NPC's active effects)
- Tagged conversation memories relevant to current context (see Section 9: Memory System)
- Current conversation transcript (Dialog Mode only)

**Output:**
- NPC's dialogue, body language, reactions
- Relationship shift suggestions (e.g., "trust +1 for standing up to the Council on her behalf")
- Internal state update (mood change, new opinion formed)
- Memory tag suggestions for this exchange

**Key Rules:**
- Only triggered for Tier 1 (Companion) and Tier 2 (Key NPC) characters
- Separate API call per NPC, max 3 NPCs speaking per turn
- Planner determines which NPCs speak and in what order
- POV filter applies: player sees the NPC's words and visible behavior, never their inner thoughts
- Relationship changes proposed here are batched and processed by Mechanic when the conversation ends (Dialog Mode) or on the next turn (Standard Mode)

**Dialog Mode Pass System:**
When Planner activates Dialog Mode, the number of passes depends on participants:

- **1 NPC present:** Single pass only. NPC responds to the player, no need for reaction pass.
- **2-3 NPCs present:** Two passes. Pass 1 for initial responses, Pass 2 for reactions to each other.

Pass details:
- **Pass 1:** Each NPC (up to 3) gets one Roleplay call in the order Planner determined. They respond to the player's input and the current scene. Each NPC only sees what came before them in the order.
- **Pass 2 (multi-NPC only):** Each NPC gets a second Roleplay call with updated context that now includes all Pass 1 responses. They can react to what other NPCs said, agree, disagree, add to the conversation, or stay quiet if they have nothing to add.

**Dialog Mode Eligibility:**
- Only Tier 1 (Companion) and Tier 2 (Key NPC) characters can participate in Dialog Mode
- Tier 3 (Minor NPC) conversations are handled by Standard Mode Roleplay (single pass within StoryDriver)

---

## 3. MODULE DEFINITIONS

Each module is a self-contained data package. Modules store their own state and expose it when the Planner activates them. **18 modules total.**

### 3.1 Player & Party

**PlayerModule [PLAYER]**
- Player character's name, species, Jedi rank (Padawan -> Knight -> potential Master)
- 8 Stats:
  - **Force Attunement:** overall connection to the Force, affects all Force abilities baseline
  - **Lightsaber Combat:** melee combat proficiency (forms are narrative flavor, not separate stats)
  - **Willpower:** mental resilience, resistance to Dark Side temptation, interrogation resistance
  - **Force Control:** telekinesis, Force Push, Force Pull, Force Grip, object manipulation
  - **Force Sense:** perception, danger sense, foresight, reading emotions, detecting deception
  - **Diplomacy:** negotiation, persuasion, Jedi Mind Trick effectiveness, de-escalation
  - **Physical Conditioning:** endurance, acrobatics, athletics, running, jumping, climbing
  - **Piloting:** starfighter handling, vehicle operation, evasive maneuvers (narrative outcomes)
- 3 Resource Pools:
  - **Health:** physical damage capacity, injuries
  - **Force Energy:** depletes when using Force powers, recovers with rest and meditation
  - **Stamina:** physical exhaustion from combat, running, extended activity. Recovers with rest and sleep. When depleted, the AI describes growing tiredness ("your arms feel heavy", "your vision blurs"). If the player ignores exhaustion and refuses to rest, their character will eventually fall unconscious -- a natural, immersive enforcement of rest cycles without a hard "you must sleep now" rule.
- Experience / progression tracking
- Lightsaber details (crystal color, hilt style -- narrative flavor)
- Equipped gear (references InventoryModule)
- Background and traits (homeworld, species traits, Master's teachings)

**PartyModule [PARTY]**
- List of current companions (Tier 1 NPCs, references NPCModule)
- Party-level state (on mission, traveling, in camp, at the Jedi Temple, aboard ship)
- Party composition notes (who is currently with the player vs. elsewhere)

**RelationshipModule [RELATIONSHIP]**
- Per-NPC tracking (Player <-> NPC), for Tier 1 and Tier 2 NPCs:
  - Approval score (general opinion of the player)
  - Trust score (reliability, would they follow you into danger)
  - Romance score (romantic interest level)
  - Relationship stage (stranger / acquaintance / friend / close friend / rival / romantic partner)
  - Key memories referenced via Memory System tags (see Section 9)

- NPC-to-NPC tracking (Tier 1 and Tier 2 NPCs only):
  - Same scoring system: approval, trust, romance between NPC pairs
  - Relationship stage between NPC pairs
  - Updated based on shared scenes, Dialog Mode interactions, story events
  - Example: Ahsoka <-> Rex (trust: high, approval: high, romance: 0, stage: close friend)
  - NPCs can develop conflicts, alliances, and romances independently of the player
  - Player actions can influence NPC-to-NPC relationships (e.g., siding with one in an argument)

**StatusEffectModule [STATUS]**
- Active effects on player character and each companion (Tier 1)
- Per effect: name, source, duration (turns or time-based), mechanical impact, narrative flavor
- Star Wars examples:
  - Wounded (reduced Physical Conditioning, pain described in narration)
  - Exhausted (reduced Stamina recovery, sluggish actions)
  - Force Depleted (Force Energy critically low, Force abilities weakened or unavailable)
  - Dark Side Influenced (after using Dark Side powers -- enhanced Force Control but reduced Willpower temporarily, visible physical signs like yellowed eyes)
  - Shaken (after traumatic event -- reduced Force Sense, distracted)
  - Inspired (after a victory or speech -- boosted Diplomacy and Willpower temporarily)
  - Injured Limb (specific limb damage -- affects relevant actions)
  - Poisoned / Drugged (various debuffs depending on substance)
- Only applies to player and companions, not enemies

### 3.2 World & Navigation

**LocationModule [LOCATION]**
- Current location: name, type, description
- Location types: planet surface / space station / starship interior / Jedi Temple / city / battlefield / wilderness / underground / orbital
- Sub-locations (rooms on a ship, sectors of a city, areas of a battlefield)
- Connected locations and travel routes
- Points of interest within current location
- Environmental conditions (weather, atmosphere, gravity, hazards)
- Available NPCs at this location (references NPCModule)
- Available vendors/merchants at this location (references EconomyModule)
- Planet data: name, system, region (Core Worlds, Outer Rim, etc.), allegiance (Republic, Separatist, Neutral)
- Force-sensitive locations (Jedi Temples, Dark Side nexuses, vergences)

**LoreModule [LORE]**
- Star Wars galaxy setting and current political state
- Clone Wars timeline: current date in the war, major events that have occurred
- Factions: Galactic Republic, Separatist Alliance, Jedi Order, Sith, neutral systems, criminal organizations
- Jedi Order structure: Council members, temple locations, current Jedi assignments
- Clone Army structure: battalions, legions, notable units
- Key political figures: Chancellor Palpatine, senators, Separatist leaders
- Story-so-far: running summary of what has happened in this playthrough
- World rules specific to current situation (e.g., "planet under Separatist blockade", "local population hostile to Republic")
- Known lore the player character has been exposed to (they don't know things they haven't learned)

**TimeModule [TIME]**
- Current time of day (hour, minute)
- Current date (Clone Wars calendar / galactic standard)
- Time of day phase: Dawn / Morning / Afternoon / Evening / Night / Midnight
- War timeline position (early war / mid war / late war / fall of Republic)
- Schedule rules: NPC availability, temple routines, military schedules
- Time advancement rules: combat = minutes, travel on planet = hours, hyperspace travel = days, rest/meditation = hours

**TravellingModule [TRAVEL]**
- Available destinations from current location
- Travel methods: on foot, speeder, starfighter, capital ship, hyperspace
- Travel time estimates per destination and method
- Hyperspace routes and travel durations between star systems
- Travel events: space encounters, hyperspace incidents, planetary approach events
- Random encounter possibilities per route (pirate attacks, Separatist patrols, distress signals)
- Currently no resource/provision tracking during travel (ship supplies assumed)

### 3.3 Systems & Mechanics

**CombatModule [COMBAT]**
- Combat state: active / inactive
- Combat type: lightsaber duel / blaster firefight / mixed / space battle (narrative) / large-scale battle
- Initiative/action order
- Combatants list (player, companions, clone troopers, enemies)
- Per combatant: Health, position, available actions, equipped weapons
- Enemy data: type (battle droid, super battle droid, droideka, MagnaGuard, Sith, bounty hunter, etc.), stats, abilities, behavior patterns (simple, no status effects for enemies)
- Combat log (what happened each round)
- Victory / defeat / retreat conditions
- Loot/salvage after combat
- Large-scale battle integration with CommandModule (player gives orders to squads)

**ForceModule [FORCE]**
- Known Force abilities per character (player + Force-sensitive companions)
- Per ability: name, category (Light/Dark/Neutral), Force Energy cost, effect description, stat requirement
- Light Side abilities: Force Push, Force Pull, Force Heal, Force Barrier, Mind Trick, Force Speed, enhanced senses, Force Jump
- Dark Side abilities (unlock based on Dark Side alignment): Force Choke, Force Lightning, Force Rage, Mind Domination, Dark Side enhanced versions of existing powers
- Neutral abilities: telekinesis, Force Sense, enhanced reflexes
- **Dark Side Alignment Tracker:**
  - Scale from 0 (pure Light) to 100 (fully Dark)
  - Increases when: using Dark Side powers, acting on anger/hatred/fear, making selfish choices, harming innocents
  - Decreases when: meditation, selfless acts, resisting temptation, following the Jedi Code
  - **Clone Wars era consequences (22-19 BBY):**
    - Low Dark Side (0-25): no consequences, fully trusted Jedi
    - Moderate Dark Side (26-50): Jedi Masters notice, player gets warnings, assignments may change, companions express concern
    - High Dark Side (51-75): Council intervention, possible probation, some companions may distance themselves, physical signs appear (eyes, skin pallor, voice)
    - Critical Dark Side (76-100): risk of expulsion from the Order, Sith may attempt to recruit, extreme physical corruption, Light Side abilities weakened
  - **Post-Republic era consequences:** no Jedi oversight, Dark Side usage has no institutional consequences but physical/mental corruption continues, companions still react
- Dark Side temptation: described through narration as emotional/physical sensation. Player always decides whether to give in or resist.
- Active Force effects on the scene (barriers, enhanced senses, ongoing Force connections)
- Force-sensitive location modifiers (temples boost Light Side, Dark Side nexuses increase temptation)

**SkillCheckModule [SKILLCHECK]**
- Narrative-mechanical evaluation system (NO dice rolls)
- Check components:
  - Relevant stat + current level
  - Current resource pools (Health, Force Energy, Stamina) -- depleted pools reduce effectiveness
  - Active status effects (bonuses or penalties)
  - Situational modifiers (environment, equipment, allies, enemy strength)
  - Dark Side influence (enhances Force checks if player gives in to emotion, but adds Dark Side points)
- Difficulty scale: Trivial / Easy / Moderate / Hard / Extreme / Nearly Impossible
- Outcome scale: CRITICAL_SUCCESS / SUCCESS / PARTIAL_SUCCESS / FAILURE / CRITICAL_FAILURE
- The AI determines outcomes based on the full picture, not random chance
- Higher skill = more consistent success and more impressive outcomes
- Example: Lightsaber Combat level 2 vs MagnaGuard = Hard difficulty, likely PARTIAL_SUCCESS or FAILURE. Level 7 vs same = Easy difficulty, likely SUCCESS or CRITICAL_SUCCESS.

**InventoryModule [INVENTORY]**
- Player inventory: list of items with quantity
- Per item: name, type, description, properties
- Item types: weapons, armor/clothing, tools, medical supplies, data pads, holocrons, key items
- Equipment: lightsaber (crystal, modifications), blaster (if carried), armor (Jedi robes or clone armor), utility belt, comlink, grappling hook
- Lightsaber details: crystal type and color, hilt modifications, combat bonuses
- Key items: holocrons, mission-critical objects, personal keepsakes
- Companion equipment (simplified)
- No strict carrying capacity (Jedi travel light, handled narratively)

**EconomyModule [ECONOMY]**
- Player credits amount
- Republic credits as primary currency
- Vendor inventories per location: items available, prices
- Black market availability (weapons, restricted items, information)
- Barter/trade possibilities in non-Republic systems
- Transaction log (recent purchases and sales)
- Jedi don't typically handle money -- credits may come from Republic military requisitions, rewards, or less orthodox sources

### 3.4 Characters & Interaction

**NPCModule [NPC]**
- NPC registry: all known NPCs with assigned tier

**NPC Tier System:**

- **Tier 1 -- Companion:** Full relationship tracking (with player AND other NPCs), Dialog Mode, deep personality profile, tagged memory system, personal quests. These are characters who travel with the player (e.g., a fellow Jedi, a trusted clone commander, a non-Jedi ally).
- **Tier 2 -- Key NPC:** Dialog Mode eligible, relationship tracking (with player AND other Tier 1/2 NPCs), tagged memory system, personality profile. Includes Jedi Council members, clone commanders/captains, recurring villains, senators, significant story characters. Pre-defined in game data OR promoted from Tier 3 by the AI when story events make them important.
- **Tier 3 -- Minor NPC:** Standard Mode Roleplay only (single-pass, handled by StoryDriver). No relationship tracking. No stored memories. Includes generic clone troopers, random civilians, one-off contacts, background characters. Generated on the fly or from templates.

**NPC Tier Promotion:**
- AI can promote a Tier 3 NPC to Tier 2 when a significant story event occurs (e.g., a generic clone trooper saves the player's life and earns a name)
- Promotion triggers: repeated meaningful interactions, heroic/dramatic moments, story significance
- Upon promotion: NPC receives a name (if unnamed), relationship scores initialized, memory tracking begins
- Promotion is logged in debug panel for review
- Demotion is not automatic -- once promoted, an NPC stays at their tier

- Per NPC (all tiers): name, species, role, location, appearance, basic personality
- Per NPC (Tier 1 and 2): deep personality profile, speech patterns, values, fears, goals
- NPC schedules (references TimeModule): where they are at what time (Tier 1 and 2)
- Dialogue disposition: friendly / neutral / hostile / afraid / respectful / suspicious
- NPC generation templates for creating new Tier 3 NPCs on the fly
- Companion candidates (Tier 2 NPCs who can be recruited to Tier 1)
- NPC memory: tagged conversation summaries (Tier 1 and 2 only, see Section 9: Memory System)

**RoleplayModule [ROLEPLAY]**
- Personality profiles for Tier 1 and Tier 2 NPCs: speech patterns, quirks, values, fears, goals
- Mood state per NPC: current emotional state, what caused it
- Dialogue style rules per NPC (e.g., Rex speaks with military precision, Ahsoka is more casual and spirited)
- Conversation memory store: tagged summaries of past conversations (see Section 9)
- Companion personal quests (references QuestModule)
- Dialog Mode state: active/inactive, current conversation participants, turn count, pass count

**SexModule [SEX]**
- Scene trigger conditions
- Active participants
- Scene tone / boundaries
- Relationship requirements (minimum RelationshipModule scores needed)
- Integration with StatusEffectModule and LocationModule (privacy, context)
- Note: Jedi Code forbids attachments -- romantic/sexual content carries narrative consequences during Clone Wars era (secrecy, guilt, risk of discovery)

**CommandModule [COMMAND]**
- Player's military rank and authority level
- Assigned unit: battalion/company/platoon identification (e.g., "327th Star Corps")
- **Named Officers (Tier 2 NPCs):**
  - Clone commanders, captains, and other named clones tracked individually via NPCModule
  - Have their own relationship scores, personality, and memory
  - Can give tactical input, express opinions, and develop bonds with the player
- **Generic Squads:**
  - Squad count (e.g., 3 squads of 10 troopers)
  - Per squad: unit count, morale (high/steady/low/broken), overall health (full strength/battered/critical/wiped out)
  - Squads follow orders but morale affects effectiveness and obedience
- **Orders System:**
  - Player can issue orders: advance, hold position, flank, retreat, support, recon
  - Orders are executed through Mechanic based on squad morale, enemy strength, and tactical situation
  - Named officers can relay or modify orders based on their own judgment
- **Battle Integration:**
  - Large-scale battles use CommandModule alongside CombatModule
  - Player handles personal combat while also directing squads
  - Squad outcomes feed into StoryDriver for scene-level results
- **Clone Wars Progression:**
  - Player may receive larger commands as they prove themselves
  - Early war: small squad. Mid war: platoon. Late war: potentially company-level command
  - Named officers develop personal bonds with the player over time
- **Order 66 (hardcoded event):**
  - Clone loyalty is NOT tracked -- Order 66 is programming, not a personality decision
  - When the timeline reaches Order 66, ALL clones execute the order regardless of relationship with the player
  - The player receives Force visions (premonitions) in the days/weeks before Order 66, giving them a chance to prepare or plan an escape
  - Named clone officers (Tier 2) may hesitate briefly (narratively) but ultimately comply -- this is a story beat, not a mechanical check

### 3.5 Story

**QuestModule [QUEST]**
- Active quests list
- Quest types: main campaign (Clone Wars arc), Jedi Order quests, personal companion quests, side missions, hidden quests
- Per quest: title, description, objectives (with completion status), rewards
- Quest stages: each quest can have multiple stages
- Quest givers (references NPCModule): Jedi Council assignments, Republic military orders, distress signals, personal discoveries
- Quest prerequisites and branching conditions
- Completed quests archive
- Failed quests archive
- Hidden quests (triggered by specific actions, Force visions, or discoveries)
- War arc progression: major Clone Wars events that trigger based on timeline position

---

## 4. DATA FLOW

```
PLAYER INPUT
    |
    v
[SANITY CHECK] -- reads: scene context, Location, Player, Status, Lore
    |              writes: VALID (pass intent forward) or INVALID (OOC message to player)
    |              if INVALID: loop back to PLAYER INPUT
    v
[PLANNER] -- reads: validated intent + compact state summary of all modules
    |          writes: activated module list, context notes, mode decision
    |          decides: STANDARD / DIALOG / COMBAT mode
    v
    +------ STANDARD MODE ------+------- DIALOG MODE --------+------ COMBAT MODE ------+
    |                           |                             |                         |
[MECHANIC]                  (see Dialog Mode                [MECHANIC]                 |
    |                        data flow below)                    |                      |
[STORY DRIVER]                                             [STORY DRIVER]              |
    |                                                      (combat-focused)            |
[NARRATOR] (optional)                                           |                      |
    |                                                      [NARRATOR] (first/last      |
[ROLEPLAY] (conditional)                                    round only)                |
    |                                                           |                      |
    +---------------------------+-----------------------------+                         |
    v
PLAYER OUTPUT
    |
    v
STATE COMMIT (autosaved every turn)
```

### Dialog Mode Data Flow (Detail)

```
FIRST DIALOG TURN:
PLAYER INPUT ("Hey Ahsoka, can we talk?")
    |
    v
[SANITY CHECK] -- validates intent in current context
    v
[PLANNER] -- detects DIALOG mode, determines participants, speaking order, memory tags
    v
[MECHANIC] -- any setup ops needed
    v
[NARRATOR] -- describes the scene (where the conversation takes place)
    v
[ROLEPLAY: 1 NPC] -- single pass (1-on-1 conversation)
  or
[ROLEPLAY Pass 1 + Pass 2] -- two passes (multi-NPC conversation)
    v
PLAYER OUTPUT (chat-style messages with delay)
    v
STATE COMMIT

MID-DIALOG TURNS:
PLAYER INPUT (text or empty for silence)
    |
    v
[SANITY CHECK] -- lightweight
    v
[PLANNER] -- speaking order, memory tags
    v
[ROLEPLAY: 1 NPC] -- single pass (1-on-1)
  or
[ROLEPLAY Pass 1 + Pass 2] -- two passes (multi-NPC)
    v
[NARRATOR] -- ONLY if scene changes (optional)
    v
PLAYER OUTPUT (chat-style messages with delay)

LAST DIALOG TURN (conversation ends):
    |
    v
Normal pipeline resumes: Sanity -> Planner -> Mechanic -> StoryDriver -> Narrator -> Roleplay
    |
    v
[MECHANIC] batches all relationship changes from the conversation
    v
STATE COMMIT
    v
[MEMORY PROCESSOR] -- background API call
    |   Reads full conversation transcript
    |   Splits by topic into multiple memory entries
    |   Assigns tags per entry
    |   Assigns active participants + present witnesses per entry
    |   Stores entries with relevant NPCs
    v
Transcript discarded (only split memories remain)
```

---

## 5. MODULE ACTIVATION GUIDE

The Planner uses these rules to decide which modules are relevant per turn:

| Scenario                        | Activated Modules                                                |
|---------------------------------|------------------------------------------------------------------|
| Exploring a Republic cruiser    | LOCATION, TIME, NPC, INVENTORY                                  |
| Talking to a companion          | RELATIONSHIP, ROLEPLAY, PARTY, STATUS (Dialog Mode)              |
| Entering lightsaber combat      | COMBAT, FORCE, SKILLCHECK, INVENTORY, STATUS, PARTY, COMMAND     |
| Using the Force outside combat  | FORCE, SKILLCHECK, PLAYER, STATUS                                |
| Large-scale clone battle        | COMBAT, COMMAND, FORCE, SKILLCHECK, STATUS, PARTY                |
| Visiting a merchant             | ECONOMY, INVENTORY, NPC, LOCATION, TIME                         |
| Hyperspace travel               | TRAVEL, TIME, LOCATION, PARTY, STATUS                            |
| Jedi Council briefing           | QUEST, LORE, NPC, LOCATION (Standard Mode, no Dialog Mode)      |
| Meditation / rest               | TIME, STATUS, PLAYER, FORCE (Force Energy recovery), LOCATION    |
| Multi-companion conversation    | RELATIONSHIP, ROLEPLAY, PARTY, STATUS, NPC (Dialog Mode)         |
| Tier 2 NPC conversation         | RELATIONSHIP, ROLEPLAY, NPC, QUEST (Dialog Mode if appropriate)  |
| Tier 3 NPC interaction          | NPC, LOCATION (Standard Mode only, no Dialog Mode)               |
| Space battle (narrative)        | COMBAT, SKILLCHECK (Piloting), PARTY, COMMAND                    |
| Issuing orders to clones        | COMMAND, COMBAT (if in battle), NPC                              |
| Dark Side temptation moment     | FORCE, SKILLCHECK (Willpower), STATUS, PLAYER                    |
| Adult scene                     | SEX, RELATIONSHIP, LOCATION, STATUS                              |

Note: PLAYER module state (Health, Force Energy, Stamina, stats) is always available as part of the compact summary. It's only "fully activated" when its data needs to be modified.

---

## 6. POV FILTER RULES

These rules apply to ALL stages that produce text the player reads (StoryDriver, Narrator, Roleplay):

1. **Never describe another character's inner thoughts or feelings.**
   - BAD: "Ahsoka felt a pang of doubt as she watched you walk away."
   - GOOD: "Ahsoka's expression shifted as you turned to leave."

2. **Only describe what the player character can perceive with their senses (including the Force).**
   - BAD: "In the hangar below, General Grievous prepared his escape."
   - GOOD: "You feel a disturbance in the Force -- something dangerous, somewhere below."

3. **Force Sense adds a layer, but doesn't replace knowledge.**
   - The player can sense emotions, danger, and disturbances, but not specific thoughts or plans
   - Force Sense level determines how detailed these impressions are
   - BAD: "Through the Force, you know the Senator is lying about the weapons shipment."
   - GOOD: "Something feels wrong. The Senator's words carry an undercurrent of deception you can't quite place."

4. **Status effects alter perception.**
   - If exhausted: descriptions are sluggish, reactions slow
   - If Force Depleted: no Force-based perceptions, the world feels "flat" and "quiet"
   - If Dark Side Influenced: heightened aggression in descriptions, the Force feels raw and powerful

5. **Knowledge filter: the player character only knows what they've learned.**
   - BAD: "Chancellor Palpatine, secretly the Sith Lord Darth Sidious, smiled at you."
   - GOOD: "The Chancellor smiled warmly. 'You've done well, young Jedi.'"

6. **Companion behavior is visible, motivation is not.**
   - BAD: "Rex struggled with his programming as Order 66 echoed in his mind."
   - GOOD: "Rex froze. His hand trembled on his blaster, then slowly lowered it."

7. **Dark Side temptation is sensory, not directive.**
   - Describe what the character FEELS (anger rising, power surging, the Force whispering)
   - Never tell the player what their character DOES in response -- the player decides
   - BAD: "Overcome by rage, you crush the droid with the Force."
   - GOOD: "Rage surges through you. The Force crackles at your fingertips, raw and hungry. The broken droid is right there."

---

## 7. DEBUG PANEL SPECIFICATION

A button labeled "Debug" appears after each completed turn. When clicked, it opens a panel with tabs that adapt to the current mode:

### Standard Mode Tabs (up to 6):

**Tab 1: SANITY CHECK**
- Full prompt sent to API (system prompt + scene context)
- Full API response
- Parsed result: VALID or INVALID + OOC message if rejected
- Token count (prompt tokens + completion tokens)
- If INVALID: shows the player's original input and the OOC response

**Tab 2: PLANNER**
- Full prompt sent to API (system prompt + context)
- Full API response
- Parsed result: activated modules, context notes, mode decision
- Token count (prompt tokens + completion tokens)

**Tab 3: MECHANIC**
- Full prompt sent to API
- Full API response
- Parsed result: all evaluations, skill checks, state deltas, Dark Side tracking
- Token count

**Tab 4: STORY DRIVER**
- Full prompt sent to API
- Full API response
- Parsed result: scene text, NPC dialogue, quest updates
- Token count

**Tab 5: NARRATOR**
- Full prompt sent to API (or "SKIPPED" if Narrator was off)
- Full API response
- Parsed result: final scene description
- Token count

**Tab 6: ROLEPLAY**
- Full prompt sent to API (or "SKIPPED" if no Tier 1/2 NPC interaction)
- Full API response
- Parsed result: NPC dialogue, relationship changes
- Token count

### Dialog Mode Tabs:

**Tab 1: SANITY CHECK** (same as standard)

**Tab 2: PLANNER** (same as standard, also shows speaking order + selected memory tags)

**Tab 3: ROLEPLAY PASS 1**
- Separate sub-tabs per NPC (e.g., "Pass 1: Ahsoka", "Pass 1: Rex")
- Full prompt + response per NPC call
- Token count per call

**Tab 4: ROLEPLAY PASS 2** (only if multi-NPC)
- Separate sub-tabs per NPC
- Full prompt + response per NPC call (shows updated context from Pass 1)
- Token count per call

### Combat Mode Tabs:

**Mid-combat:** Tabs 1-4 only (Sanity Check, Planner, Mechanic, StoryDriver)
**First/Last round:** All 6 tabs (full pipeline)

### Debug Panel Footer:
- Total tokens used this turn (sum of all stages)
- Total API calls this turn
- Turn processing time (milliseconds)
- Current mode: STANDARD / DIALOG / COMBAT
- Sanity check attempts (how many times player had to retry if input was invalid)
- Memory tags loaded this turn (Dialog Mode only)
- Memory Processor output (if conversation ended this turn: shows split memories, tags, assignments)
- NPC tier promotions (if any NPC was promoted from Tier 3 to Tier 2 this turn)
- Dark Side alignment current value and any changes this turn

---

## 8. DIALOG MODE

Dialog Mode transforms the game interface into a visual novel-style chat window for focused character interactions with Tier 1 (Companion) and Tier 2 (Key NPC) characters only.

### Activation
- Planner detects Dialog Mode from context (player addresses a companion, key NPC approaches the player for a conversation, group discussion begins)
- No manual button -- the system transitions naturally based on context and setting
- Context matters: attempting a personal conversation during a formal Council briefing won't trigger Dialog Mode -- the Jedi Master will respond functionally within Standard Mode
- Dialog Mode activates when the setting is appropriate (private moments, downtime, ship quarters, campfire, meditation chambers, etc.)
- Planner also detects when Dialog Mode should end (conversation concludes, combat interrupts, player walks away)
- Tier 3 NPCs never trigger Dialog Mode -- their dialogue is handled by Standard Mode Roleplay

### Interface
- App switches to a chat window layout
- NPC responses appear as individual chat messages, one after another with a slight delay
- Each message is visually attributed to the speaking character (name, portrait if available)
- Player input appears as their character's message
- Empty input = character stays silent, conversation continues

### Pipeline Per Turn Type

**First Dialog Turn** (entering Dialog Mode):
1. Sanity Check
2. Planner (detects Dialog Mode, determines participants and speaking order)
3. Mechanic (if any mechanical setup needed)
4. Narrator (describes the scene -- where the conversation takes place, atmosphere)
5. Roleplay (Pass 1, and Pass 2 if multiple NPCs)

**Mid-Dialog Turns** (conversation ongoing):
1. Sanity Check (lightweight -- checking if intent makes sense in conversation)
2. Planner (speaking order, selects relevant memory tags)
3. Roleplay (Pass 1, and Pass 2 if multiple NPCs)
4. Narrator ONLY IF the scene changes (e.g., someone storms out, explosion outside, location shift)

**Last Dialog Turn** (conversation ending):
1. Normal pipeline resumes (Sanity Check -> Planner -> Mechanic -> StoryDriver -> Narrator -> Roleplay)
2. Mechanic processes batched relationship changes from the entire conversation
3. Background memory processing call fires (see Section 9: Memory System)

### Pass System
- **1 NPC conversation:** 1 Roleplay pass only (player + single NPC, no reactions needed)
- **2-3 NPC conversation:** 2 Roleplay passes (Pass 1: respond, Pass 2: react to each other)
- Max 3 NPCs speaking per turn; Planner picks the most relevant if more are present

### API Call Budget Per Dialog Turn
- 1 NPC, mid-dialog: 3 calls (Sanity + Planner + 1 Roleplay)
- 3 NPCs, mid-dialog: 8 calls (Sanity + Planner + 3 Pass 1 + 3 Pass 2)
- First turn: add Narrator + possibly Mechanic (2 extra calls)
- Last turn: full pipeline + background memory call

### Silent Player Behavior
- When player submits empty input, NPCs continue talking among themselves
- NPCs follow conversation threads, react to each other, develop the discussion
- Soft cap: after 3 consecutive silent turns, NPCs naturally wind down to a conclusion OR directly ask the player's character for input/reaction
- Exceptions: if the situation demands a reaction from the player (direct question, dramatic moment), NPCs may pause and wait earlier

### Relationship Processing in Dialog Mode
- Roleplay model tracks the emotional flow of the conversation naturally (e.g., insult on turn 2, apology on turn 5 -- the NPC reacts realistically to both)
- No per-turn Mechanic calls for relationship math during the conversation
- At conversation end, Mechanic runs once to batch-process the net relationship changes
- This preserves natural reactions while reflecting final consequences

---

## 9. MEMORY SYSTEM

Conversation memory ensures NPCs stay consistent, don't repeat themselves, and feel alive across a long campaign. Only Tier 1 and Tier 2 NPCs have memory.

### Memory Structure

One conversation can produce MULTIPLE memory entries, split by topic. A background API call (Memory Processor) after the conversation ends reads the full transcript, identifies topic shifts, and creates separate memory entries.

Each memory entry has the following structure:

- **Memory ID:** unique identifier
- **Source Conversation ID:** links back to the original conversation
- **Active Participants:** NPCs who actively spoke about this topic
- **Present Witnesses:** NPCs (and the player) who were present but didn't actively discuss this topic -- they still know about it
- **Location:** where it happened
- **Time:** when it happened (in-game time)
- **Tags:** one or more pre-determined tags from the list below (no freeform tags)
- **Summary:** brief description of what was discussed
- **Key Quotes:** word-for-word excerpts if IMPORTANT tag applies (promises, revelations, strong emotional claims like love/hate/betrayal, oaths, life-changing moments)
- **Relationship Changes:** any approval/trust/romance changes relevant to this topic
- **Follow-up Flags:** topics left unresolved or needing follow-up

### Memory Splitting Rules

The background API call (Memory Processor) handles splitting after a conversation ends:
- Reads the full conversation transcript
- Identifies distinct topic segments
- Creates one memory entry per topic segment
- Assigns appropriate tags to each entry
- Assigns active participants and present witnesses per entry
- Each entry is stored with the relevant NPCs only

**Example:** Player, Ahsoka, and Rex have a long conversation aboard a Venator-class cruiser:
- Topic 1: Discuss upcoming assault on a Separatist outpost -> Memory 1: tags [MISSION], active: all three, stored with Ahsoka and Rex
- Topic 2: Rex shares a story about a battle on Christophsis -> Memory 2: tags [COMBAT, HUMOR], active: Rex and player, present: Ahsoka, stored with Rex and Ahsoka
- Topic 3: Ahsoka confides her doubts about the Jedi Council -> Memory 3: tags [PERSONAL, IMPORTANT], active: Ahsoka and player, present: Rex, stored with Ahsoka and Rex
- Key quote stored in Memory 3: "Sometimes I wonder if the Council even sees us as people, or just soldiers with lightsabers."

### Memory Storage Per NPC
- Each Tier 1 and Tier 2 NPC has their own memory store
- An NPC receives a memory entry if they were an active participant OR a present witness
- This means the same memory can exist in multiple NPCs' stores (with the same ID)
- Tier 3 NPCs do not store memories

### Pre-Determined Memory Tags (12 total)

| Tag         | Description                                              | Priority  |
|-------------|----------------------------------------------------------|-----------|
| IMPORTANT   | Triggers word-for-word storage of key moments            | Critical  |
| COMBAT      | Battles, fighting, tactical discussions                  | Standard  |
| TRAINING    | Learning, practice, mentorship, Force training           | Standard  |
| RELATIONSHIP| Personal feelings, bonding, conflict between characters  | Standard  |
| MISSION     | Quest-related discussion, planning, debriefing           | Standard  |
| PERSONAL    | Backstory reveals, fears, dreams, secrets                | Standard  |
| LOCATION    | Conversations tied to a specific meaningful place        | Standard  |
| LORE        | Galaxy info, history, politics, Force knowledge, Jedi Code| Standard |
| HUMOR       | Jokes, funny moments, lighthearted exchanges             | Low       |
| CONFLICT    | Arguments, disagreements, tension between characters     | Standard  |
| DECISION    | Major choices discussed or made                          | Standard  |
| ROUTINE     | Casual small talk, everyday stuff                        | Low       |

### Tag Assignment Rules
- Tags are assigned by the Memory Processor (background API call) when splitting the conversation into memory entries
- AI must choose from the pre-determined list only -- no freeform tags
- Each memory entry can have multiple tags (e.g., TRAINING + PERSONAL + IMPORTANT)
- IMPORTANT tag is applied when the entry contains: promises, revelations, strong emotional claims (love, hate, betrayal), oaths, major decisions, or life-changing moments
- ROUTINE tag marks entries safe to deprioritize or eventually drop from active memory

### Memory Loading Rules
- When Roleplay fires for an NPC, it does NOT load all their memories
- Planner determines which tags are relevant for the current situation
- Only memories matching relevant tags are loaded
- Current active conversation is always loaded in full (not summarized)
- IMPORTANT-tagged key quotes are always loaded regardless of relevance filter

**Example:** Ahsoka wants to follow up on a training conversation at the Jedi Temple.
- Planner activates tags: TRAINING, PERSONAL (in case training touched on personal topics)
- Memory system loads: all TRAINING and PERSONAL tagged entries from Ahsoka's memory store + all IMPORTANT key quotes
- Memory system does NOT load: HUMOR, ROUTINE, COMBAT, MISSION entries (irrelevant to this conversation)

### Memory Lifecycle
1. Conversation happens (Dialog Mode or Standard Mode with Tier 1/2 NPCs)
2. When conversation ends, the Memory Processor background call fires
3. Memory Processor reads full transcript, splits by topic, assigns tags and participants
4. IMPORTANT moments get key quotes stored word-for-word
5. Each memory entry is stored with the relevant NPCs (active participants + present witnesses)
6. Full conversation transcript is discarded (only split summaries + key quotes kept)
7. Over time, ROUTINE memories can be dropped if memory budget gets tight
8. IMPORTANT key quotes are never dropped

---

## 10. COMBAT MODE

Combat uses a hybrid pipeline approach to balance quality with API cost.

### First Round (Full Pipeline)
All 6 stages fire: Sanity Check, Planner, Mechanic, StoryDriver, Narrator, Roleplay.
This sets the scene, describes the threat, and lets companions react to the start of combat.

### Mid-Combat Rounds (Simplified Pipeline)
Only essential stages fire:
1. Sanity Check (validate player's combat action)
2. Planner (activate combat-relevant modules)
3. Mechanic (evaluate outcomes based on stats and context)
4. StoryDriver (describe what happened this round -- functional only)

Narrator and Roleplay are skipped to save API calls and keep combat pacing fast.

### Final Round (Full Pipeline)
When combat ends (victory, defeat, or retreat), all 6 stages fire again.
Narrator describes the aftermath. Roleplay lets companions react to the outcome.

### Large-Scale Battles
When CommandModule is active (player directing clone squads):
- Player's personal combat and squad orders are processed in the same turn
- Mechanic evaluates both personal actions and squad outcomes
- StoryDriver weaves personal combat and battlefield events together
- Squad casualties, morale changes, and tactical results are reported

### API Call Budget
- First round: 4-6 calls (full pipeline)
- Mid-combat rounds: 4 calls each
- Final round: 4-6 calls (full pipeline)
- 10-round fight: approx. 40-44 calls (vs 60 with full pipeline every round)

---

## 11. STATE MANAGEMENT

All module data is stored as structured JSON. After each turn:

1. Mechanic proposes state changes (Health lost, Force Energy spent, Stamina drained, Dark Side points gained, etc.)
2. StoryDriver proposes narrative state changes (NPC moved, quest updated, alarm raised, battle outcome)
3. Roleplay proposes relationship changes (trust +1, mood shifted)
4. ALL changes are committed at once after the full pipeline completes
5. Game state is autosaved after every turn (single save slot, overwritten each turn)

This prevents partial updates if something fails mid-pipeline.

---

## 12. ARCHITECTURE PRINCIPLES

1. **Modularity:** Every module is independent. Removing TravellingModule should not break CombatModule.
2. **Stage isolation:** Each pipeline stage has a single job. Mechanic never narrates. Narrator never calculates.
3. **Data over prose:** Sanity Check, Planner, and Mechanic output structured data (JSON). Only StoryDriver, Narrator, and Roleplay output text.
4. **Minimal context:** Each API call only receives the data it needs, not the full game state. This saves tokens and keeps responses focused.
5. **POV always:** Every piece of text the player reads goes through the POV filter rules. No exceptions.
6. **Fail gracefully:** If Narrator fails or times out, fall back to StoryDriver's output. If Roleplay fails, the NPC just stays quiet this turn.
7. **Debug everything:** Every API call is logged with full prompt and response for the debug panel.
8. **Smart model routing:** Gemini 2.5 Pro for narrative stages (StoryDriver, Narrator, Roleplay). Gemini 2.5 Flash for data stages (Sanity Check, Planner, Mechanic, Memory Processor). Request pacing between calls to respect free tier rate limits.
9. **Tagged memory over raw history:** Never load full conversation history into API calls. Use tagged summaries with IMPORTANT key quotes for efficient, relevant recall.
10. **Narrative-mechanical outcomes:** No dice rolls. The AI evaluates outcomes based on character stats, conditions, and context for cinematic, Star Wars-authentic results.
11. **Dark Side is temptation, not punishment:** The Dark Side offers real mechanical benefits (stronger powers) balanced by escalating consequences. The player always chooses.

---

## 13. CHARACTER CREATION

A short guided sequence at game start:

### Step 1: Species Selection
- Player chooses from 8 species well-represented in Clone Wars era:
  1. **Human** -- most common species in the Jedi Order
  2. **Togruta** -- Ahsoka's species, known for spatial awareness and pack instincts
  3. **Twi'lek** -- Aayla Secura's species, known for grace and agility
  4. **Zabrak** -- Eeth Koth's species, known for resilience and willpower
  5. **Mirialan** -- Luminara Unduli's species, known for spiritual discipline
  6. **Nautolan** -- Kit Fisto's species, known for empathy and reading emotions
  7. **Kel Dor** -- Plo Koon's species, known for strong Force sensitivity
  8. **Cerean** -- Ki-Adi-Mundi's species, known for intellect and binary brain processing
- Each species has narrative flavor (appearance, cultural notes) but NO mechanical stat bonuses -- stats are purely player-allocated

### Step 2: Gender and Age
- Player selects gender
- Age defaults to 17 (young Padawan about to become a Knight)
- Player can choose 17 and above

### Step 3: Stat Allocation
- 40 points to distribute across 8 stats
- Each stat starts at 0, cap at 10
- Average of 5 per stat if distributed evenly
- Player can specialize (e.g., 8 Lightsaber Combat, 8 Force Attunement, 3 Piloting, 3 Diplomacy) or generalize
- The system should display what each stat level roughly means:
  - 1-2: Novice (struggles with basic tasks)
  - 3-4: Trained (competent but not remarkable)
  - 5-6: Skilled (above average, reliable)
  - 7-8: Expert (impressive, stands out among Jedi)
  - 9-10: Mastery (exceptional, among the best in the Order)

### Step 4: Background (Fixed)
- All players share the same starting background: a Padawan whose Master was killed at the Battle of Geonosis
- Promoted to Jedi Knight early due to wartime emergency
- This provides a universal starting point and motivation

### Step 5: Former Master (Killed at Geonosis)
- The AI selects the player's former Master from the list of confirmed Jedi casualties at the Battle of Geonosis
- Selection is influenced by the player's chosen species (a Togruta Padawan might have a non-Togruta Master for diversity, or the AI might find a lore-appropriate match)
- Only Jedi with minimal established canon lore are eligible, to avoid contradicting existing stories
- The AI fleshes out the Master's personality, teaching style, and relationship with the player based on the selected character
- The Master's death at Geonosis serves as the player's emotional starting point and motivation
- Memories of the Master can surface throughout the game (flashbacks, lessons recalled in moments of crisis, NPCs who knew them)
- Confirmed Geonosis casualties available for selection include (but are not limited to): Nicanas Tassu, Que-Mars Redath-Gom, Sephjet Josall, Khaat Qiyn, Sar Labooda, Joclad Danva, Lumas Etima, Stam Reath, and others from the ~183 Jedi killed

### Starting Conditions
- Dark Side alignment: 0 (pure Light)
- Health, Force Energy, Stamina: full
- Equipment: lightsaber (player can choose crystal color), Jedi robes, comlink, utility belt
- Credits: minimal (Jedi don't carry wealth)
- Former Master: killed at Geonosis (selected by AI, acts as emotional backstory)
- New mentor: a surviving Jedi Knight or Master assigned by the Council to oversee the player's transition to Knighthood (Tier 2 NPC, original character to avoid canon conflicts)
- First assignment: a relatively simple mission to establish the player in their new role

---

## 14. PROGRESSION SYSTEMS

### Stat Progression
- **1 stat point per level-up**
- Level-ups are earned through: successfully completed missions, significant story milestones, major training breakthroughs
- Progression is slow and meaningful -- over a 3-year campaign, the player might gain 15-25 stat points total
- No stat can exceed 10 (mastery cap)
- The player chooses which stat to increase at each level-up

### Force Ability Progression
- **Basic abilities** (Force Push, Force Pull, telekinesis, enhanced reflexes, Force Jump): available from the start based on Force Control and Force Attunement levels. Effectiveness scales with stats.
- **Intermediate abilities** (Force Heal, Force Barrier, Mind Trick, Force Speed): can be self-trained during downtime. Player chooses to spend time training, and the ability unlocks after sufficient practice. Stat requirements apply.
- **Advanced abilities** (complex Force techniques, powerful combat applications): require a Master or experienced Jedi to teach. Player must seek out the right teacher and spend time training with them. This creates quest opportunities (e.g., "travel to the Jedi Temple to learn Force Heal from Master Luminara").
- **Dark Side abilities** (Force Choke, Force Lightning, Force Rage): unlock based on Dark Side alignment threshold. No teacher needed -- the Dark Side offers these powers when the player gives in to emotion. Each use increases Dark Side alignment further.

### Mission Difficulty Progression
- **Early war (Year 1):** Simple missions -- scouting, escorting supplies, defending outposts. Small squad command.
- **Mid war (Year 2):** Moderate missions -- frontline battles, Separatist base assaults, diplomatic missions. Platoon-level command.
- **Late war (Year 3):** Complex missions -- large-scale battles, Sith encounters, political intrigue. Company-level command possible.
- **Fall of Republic:** Order 66, survival, escape. Everything changes.

---

## 15. CLONE WARS TIMELINE SYSTEM

### How It Works
- Gemini has built-in knowledge of Star Wars Clone Wars events and timeline
- The system tracks the current in-game date (starting 22 BBY)
- Time advances naturally: missions take days/weeks, deployments take weeks/months, hyperspace travel takes days
- Gemini uses its knowledge to determine what's happening in the wider galaxy at the current date

### Canon Event Handling
- **Major canon events happen in the background.** The player doesn't participate in the Battle of Coruscant or the Siege of Mandalore directly.
- **Canon events are communicated through:** hologram briefings, overheard conversations, news broadcasts, NPC dialogue, Jedi Council updates
- **The player's missions take place on lesser-known planets and fronts** -- this avoids canon contradictions while keeping the war feeling real
- **Canon characters can appear as Tier 2 NPCs** (Obi-Wan gives a briefing, Mace Windu assigns a mission) but the player doesn't drive their storylines

### Order 66 Implementation
- Occurs at the canonical date (19 BBY)
- In the weeks before, the player receives Force visions -- disturbing premonitions of betrayal, darkness, clones turning
- Visions become more specific as Order 66 approaches, giving the player time to prepare (hide supplies, identify escape routes, confide in trusted companions)
- When Order 66 fires: ALL clone troopers execute the order. Named clone officers (Tier 2) may hesitate in narration but comply.
- The player's survival depends on their preparation, stats, and choices in that moment
- Post-Order 66: the game continues into a survival/escape phase

---

## 16. ERROR HANDLING

### Philosophy
For now, the focus is on **detailed error visibility**, not automatic recovery. The player (developer) needs to see exactly what failed and why, so the system can be debugged and improved.

### Error Display
When any pipeline stage fails:
- The pipeline halts at the failed stage
- The debug panel highlights the failed tab in red
- The error tab shows:
  - Full prompt that was sent
  - Raw error response from the API
  - Error type classification: API_ERROR (model returned error), PARSE_ERROR (response wasn't valid JSON/format), TIMEOUT (no response in time), CONTEXT_ERROR (module data was malformed or missing)
  - Timestamp and stage name
- The player sees an OOC message: "[OOC: System error at [stage name]. Check the debug panel for details.]"

### Retry Options (Future)
- To be implemented after the system is stable
- Will include: retry the failed stage, retry from Planner, retry the full turn
- For now, the player can simply submit a new input to start a fresh turn

---

## 17. RESOLVED DECISIONS

| # | Question | Decision |
|---|----------|----------|
| 1 | Relationship change timing | Batched at conversation end (Dialog Mode) or next turn (Standard Mode) |
| 2 | Multiple NPCs speaking | Separate call per NPC, max 3 per turn, Planner picks who speaks |
| 3 | Combat flow | Hybrid: full pipeline for first/last round, simplified for mid-combat |
| 4 | Save/Load system | Autosave every turn, single save slot |
| 5 | Stat system | 8 Jedi-focused stats (see PlayerModule) |
| 6 | AI model selection | Gemini 2.5 Pro for narrative stages, Gemini 2.5 Flash for data stages |
| 7 | Dice system | No dice -- narrative-mechanical evaluation based on stats and context |
| 8 | Lightsaber forms | General Lightsaber Combat stat, forms as narrative flavor only |
| 9 | Dark Side tracking | Light/Dark alignment scale (0-100) with escalating consequences |
| 10 | Dark Side powers | Unlock at higher Dark Side levels, enhanced Force abilities, physical corruption |
| 11 | Space combat | Narrative only, Piloting stat for outcomes, no detailed ship mechanics |
| 12 | Clone command | CommandModule: named officers (Tier 2), generic squads (unit-level tracking) |
| 13 | NPC tiers | 3 tiers: Companion, Key NPC, Minor NPC. AI can promote Tier 3 to Tier 2 |
| 14 | NPC-to-NPC relations | Full relationship tracking between all Tier 1 and Tier 2 NPCs |
| 15 | Dialog Mode activation | Planner decides based on context and setting, no manual button |
| 16 | Dialog Mode passes | 1 pass for single NPC, 2 passes for multi-NPC conversations |
| 17 | Memory system | Topic-split entries, 12 tags, per-NPC storage, background Memory Processor |
| 18 | Resource pools | Health + Force Energy + Stamina (3 pools) |
| 19 | Token budgets | Unlimited during development. Optimize after app is complete. |
| 20 | Error recovery | Detailed error messages first. Retry logic added later. |
| 21 | Clone Wars timeline | Gemini's built-in knowledge + in-game date tracking. Canon events in background. |
| 22 | Character creation | Guided sequence: species, gender, age, 40 stat points, fixed Padawan background |
| 23 | Stat progression | 1 point per level-up, earned through missions and milestones |
| 24 | Order 66 | Hardcoded event at canonical date. Force visions warn player. No clone loyalty mechanic. |
| 25 | Force ability learning | Self-training for basics, seek Masters for advanced abilities, Dark Side powers unlock via alignment |
| 26 | Playable species | 8 species: Human, Togruta, Twi'lek, Zabrak, Mirialan, Nautolan, Kel Dor, Cerean |
| 27 | Former Master | AI selects from confirmed Geonosis casualties based on player species, minimal-lore characters only |
| 28 | Stamina system | General exhaustion pool; when depleted, AI narrates tiredness; if ignored, character falls unconscious |
| 29 | UI theme | Republic datapad-style interface (blue/teal holographic aesthetic) |
| 30 | Tech stack | React + TypeScript frontend, organized backend with separated data/frontend/backend folders |

---

## 18. OPEN QUESTIONS

All major architectural decisions have been resolved. Remaining items are implementation-level details to be addressed during development:

1. **Specific Gemini model versions:** Confirm exact model strings for API calls (gemini-2.5-pro, gemini-2.5-flash)
2. **Force ability catalog:** Complete list of Force abilities with stat requirements and costs (next deliverable)
3. **Datapad UI design:** Detailed visual design for the Republic datapad interface
4. **Backend structure:** Detailed folder structure and API routing setup
5. **Gemini rate limit pacing:** Exact delay timing between pipeline calls to stay under RPM limits
